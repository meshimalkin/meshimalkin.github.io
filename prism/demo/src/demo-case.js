import { advanceCase, statusOf } from './data.js';
import { ownerEvidenceOptions } from './handoff-observations.js';
import { createOwnerReply, investigationQueueSummary, readOwnerReply, recordClarificationReview, recordLaterObservation } from './handoff.js';

export function exchangeState(entry) {
  const { version, next, history, reply, clarification, revision, lateObservation } = entry;
  return { version, next, history, reply, clarification, revision, lateObservation };
}

export function requestDetails(entry) {
  return { request: entry.request, case: exchangeState(entry), views: entry.views };
}

export function recordReply(entry, data, handoff, message) {
  const id = entry.request.requestId;
  const validated = readOwnerReply(JSON.stringify(message), data, handoff.finding, id);
  if (entry.history.some(event => event.reply?.replyId === validated.replyId)) return undefined;
  if (entry.next !== 'owner') throw new Error('The investigator must request more evidence before another reply.');
  const observation = message.observationId && ownerEvidenceOptions(handoff).find(item => item.id === message.observationId);
  if (message.observationId && (!observation || ['source', 'evidence', 'observedAt'].some(key => observation[key] !== validated[key]))) {
    throw new Error('The attached observation does not match the synthetic evidence.');
  }
  const reply = createOwnerReply(data, handoff.finding, id, validated, validated.replyId);
  if (observation) reply.observationId = observation.id;
  return { changes: { reply, next: 'investigator', clarification: undefined }, event: { kind: 'reply', reply } };
}

export function recordInvestigatorAction(entry, data, handoff, message) {
  const { action, note } = message;
  const finding = handoff.finding;
  const review = { handoff, outgoingRequest: entry.request, ownerReply: entry.reply, revision: entry.revision,
    clarification: entry.clarification, lateObservation: entry.lateObservation };
  if (action === 'later-evidence') {
    if (!['investigator', 'verification'].includes(entry.next) || !recordLaterObservation(review)) {
      throw new Error('No newer observation is available for this request.');
    }
    return { changes: { next: 'investigator', clarification: review.clarification, lateObservation: review.lateObservation },
      event: { kind: action, note: review.lateObservation.summary } };
  }
  if (['follow-up', 'open', 'complete'].includes(action)) {
    if (entry.next !== 'investigator' || !recordClarificationReview(review, action === 'complete' ? 'complete' : 'open', note)) {
      throw new Error('Wait for the owner to reply before reviewing this clarification.');
    }
    const next = action === 'follow-up' ? 'owner' : action === 'complete'
      ? (data.treatmentByFinding.has(finding.id) ? 'verification' : 'clarified') : 'investigator';
    return { changes: { next, clarification: review.clarification }, event: { kind: action, note: review.clarification.missing } };
  }
  if (entry.next !== 'verification' || !['step', 'verify'].includes(action)) {
    throw new Error('Complete clarification before running simulated verification.');
  }
  const revision = advanceCase(data, entry.revision, finding.id, action, message.outcome);
  if (revision === entry.revision) throw new Error('Finish the remaining treatment steps before running verification.');
  const next = statusOf(finding, revision) === 'demo-resolved' ? 'resolved' : 'verification';
  return { changes: { revision, next }, event: { kind: action, result: revision.events.at(-1).kind } };
}

export function requestList(requests, data, queue = false) {
  const items = [...requests.values()].map(item => {
      const finding = item.request.handoff.finding;
      const summary = investigationQueueSummary({ ...item, finding, ownerReply: item.reply }, data.treatmentByFinding.get(finding.id));
      return { id: item.request.requestId, findingId: finding.id, title: finding.title, owner: item.request.owner,
        next: item.next, sentAt: item.sentAt, updatedAt: item.history.at(-1)?.at ?? item.sentAt,
        zoom: (item.views.investigator?.camera ?? item.request.handoff.workspace.camera).scale, summary };
  });
  if (!queue) return items.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  items.sort((a, b) => a.summary.priority - b.summary.priority ||
    b.updatedAt.localeCompare(a.updatedAt) || b.sentAt.localeCompare(a.sentAt));
  const first = requests.get(items[0]?.id);
  return { items, firstCase: first && requestDetails(first) };
}
