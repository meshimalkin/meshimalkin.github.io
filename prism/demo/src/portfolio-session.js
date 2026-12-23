import { advanceCase, emptyRevision } from './data.js';
import { exchangeState, recordInvestigatorAction, recordReply, requestDetails, requestList } from './demo-case.js';
import { createHandoff, createOwnerReply, createOwnerRequest, readOwnerRequest, recordLaterObservation } from './handoff.js';
import { ownerEvidenceOptions } from './handoff-observations.js';
import { copy, makeWindow, newWorkspace } from './workspace.js';

export const portfolioDemo = /\/prism\/demo(?:\/index\.html|\/)?$/.test(location.pathname);
export const portfolioStateKey = 'prism-portfolio-v1:';
const casesKey = portfolioStateKey + 'cases';
const eventTime = '2026-12-17T12:35:00.000Z';

export function portfolioWorkspace(data, findingId) {
  const workspace = newWorkspace('Portfolio demo', 'empty');
  const layout = [['exposure', 0, 0], ['inventory', 460, 0], ['overview', 920, 0],
    ['coverage', 920, 330], ['changesVerification', 920, 610]];
  workspace.windows = layout.map(([type, x, y], index) => {
    const window = makeWindow(type, x, y, index);
    window.w = 430;
    return window;
  });
  workspace.camera = { x: innerWidth > 800 ? 190 : 62, y: 88, scale: .55 };
  if (!findingId) return workspace;
  const finding = data.findingById.get(findingId);
  Object.assign(workspace.context, { serviceIds: [finding.serviceId], findingId, assetId: finding.assetId });
  const details = makeWindow('findingDetails', 0, 475, 5);
  const inspector = makeWindow('assetInspector', 460, 475, 6);
  Object.assign(inspector, { contextMode: 'pinned', pinned: copy(workspace.context) });
  workspace.windows.push(details, inspector);
  workspace.activeWindowId = details.id;
  if (findingId === 'PR-1038') workspace.camera = { x: 110, y: 56, scale: .89 };
  return workspace;
}

function seedCase(data, findingId) {
  const finding = data.findingById.get(findingId);
  const workspace = portfolioWorkspace(data, findingId);
  const handoff = createHandoff(data, { findingId, workspace, revision: emptyRevision, checkpoints: [],
    nextStep: 'Compare the observations and check what is required before verification.' });
  const request = createOwnerRequest(data, handoff, workspace, 'disagreement');
  const rawEvidence = ownerEvidenceOptions(handoff)[0];
  const reply = createOwnerReply(data, finding, request.requestId, { ...rawEvidence, clarification: rawEvidence.evidence });
  const review = { handoff, outgoingRequest: request, revision: emptyRevision, ownerReply: reply };
  const entry = { request, reply, next: 'investigator', revision: emptyRevision, views: {}, sentAt: handoff.exportedAt,
    version: 1, history: [{ kind: 'reply', reply, at: rawEvidence.observedAt }] };
  if (recordLaterObservation(review)) {
    entry.clarification = review.clarification;
    entry.lateObservation = review.lateObservation;
    entry.history.push({ kind: 'later-evidence', note: review.lateObservation.summary, at: eventTime });
  } else {
    entry.clarification = { completed: true };
    entry.history.push({ kind: 'complete', at: rawEvidence.observedAt });
    for (const step of data.treatmentByFinding.get(findingId).steps) {
      entry.revision = advanceCase(data, entry.revision, findingId, 'step');
      entry.history.push({ kind: 'step', result: step.id, at: rawEvidence.observedAt });
    }
    entry.revision = advanceCase(data, entry.revision, findingId, 'verify', 'expected');
    entry.next = 'resolved';
    entry.history.push({ kind: 'verify', result: 'finding_resolved', at: rawEvidence.observedAt });
  }
  entry.version = entry.history.length;
  return [request.requestId, entry];
}

export function createPortfolioExchange(data, storage = sessionStorage) {
  const initial = storage.getItem(casesKey);
  const entries = new Map(initial ? JSON.parse(initial) : ['PR-1042', 'PR-1038'].map(id => seedCase(data, id)));
  const events = new EventTarget();
  const save = (id, entry, notify = false) => {
    const updated = new Map(entries).set(id, entry);
    storage.setItem(casesKey, JSON.stringify([...updated]));
    entries.set(id, entry);
    if (notify) queueMicrotask(() => events.dispatchEvent(new CustomEvent(id, { detail: exchangeState(entry) })));
  };
  if (!initial) storage.setItem(casesKey, JSON.stringify([...entries]));
  return {
    async listDemoRequests() { return requestList(entries, data); },
    async loadInvestigationQueue() { return requestList(entries, data, true); },
    async openDemoRequest(id) {
      const entry = entries.get(id);
      if (!entry) throw new Error('This case is unavailable in this demo session.');
      return copy(requestDetails(entry));
    },
    async sendDemoRequest(message) {
      const handoff = readOwnerRequest(message, data);
      const id = handoff.ownerRequest.requestId;
      const request = createOwnerRequest(data, handoff, handoff.workspace, handoff.ownerRequest.check.scenario, id);
      const existing = entries.get(id);
      if (existing && JSON.stringify(existing.request) !== JSON.stringify(request)) throw new Error('This request ID is in use.');
      if (existing) return { requestId: id, case: exchangeState(existing) };
      if (entries.size >= 16) throw new Error('This demo session holds up to 16 requests. Reset the demo to start again.');
      const entry = { request, sentAt: new Date().toISOString(), next: 'owner', views: {}, history: [],
        version: 0, revision: handoff.revision };
      save(id, entry);
      return { requestId: id, case: exchangeState(entry) };
    },
    async sendDemoReply(id, message) { return update(id, message, recordReply); },
    async actOnDemoRequest(id, message) { return update(id, message, recordInvestigatorAction); },
    async saveDemoView(id, view) {
      const entry = entries.get(id);
      if (entry) save(id, { ...entry, views: { ...entry.views, [view.role]: copy(view) } });
    },
    watchDemoCase(id, receive, status) {
      const listener = event => receive(copy(event.detail));
      events.addEventListener(id, listener);
      status('');
      return () => events.removeEventListener(id, listener);
    }
  };

  function update(id, message, transition) {
    const entry = entries.get(id);
    if (!entry || entry.version !== message.caseVersion) throw new Error('The case has changed. Open the latest case before continuing.');
    const result = transition(entry, data, readOwnerRequest(entry.request, data), message);
    if (!result) return { requestId: id, case: exchangeState(entry) };
    if (entry.history.length >= 100) throw new Error('This simulated request has reached its history limit.');
    const next = { ...entry, ...result.changes, version: entry.version + 1,
      history: [...entry.history, { ...result.event, at: new Date().toISOString() }] };
    save(id, next, true);
    return { requestId: id, case: exchangeState(next) };
  }
}
