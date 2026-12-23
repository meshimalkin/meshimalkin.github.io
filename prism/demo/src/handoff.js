import { advanceCase, severityLevels, statusOf } from './data.js';
import { catalog, copy } from './workspace.js';
import { compareObservations, laterPaymentObservation, observationRecords, ownerEvidenceOptions, runConflictCheck, sentObservation } from './handoff-observations.js';

export const handoffFileLimit = 768 * 1024;
const kind = 'prism-investigation-handoff';
export const ownerRequestKind = 'prism-owner-clarification';
export const clarificationStorageKey = 'prism-clarification-v1';
const ownerReplyKind = 'prism-owner-clarification-reply';
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const fixtureRef = data => `${data.organization.id}:${data.schemaVersion}:${data.seed}:${data.asOf}`;
const record = value => value && typeof value === 'object' && !Array.isArray(value);

function requireShape(valid, message = 'This PRISM handoff has an invalid saved view.') {
  if (!valid) throw new Error(message);
}

function text(value, limit, required = false) {
  requireShape(typeof value === 'string' && value.length <= limit && (!required || value.trim().length > 0));
  return value;
}

function date(value) {
  requireShape(typeof value === 'string' && value.length <= 40 && Number.isFinite(Date.parse(value)));
  return value;
}

export function createHandoff(data, { findingId, workspace, revision, checkpoints, nextStep }) {
  const finding = data.findingById.get(findingId);
  requireShape(finding, 'Select a finding before exporting a handoff.');
  const next = nextStep.trim();
  requireShape(next && next.length <= 1000, 'Enter the next step for the receiving investigator.');
  return copy({
    kind, version: 1, synthetic: true, fixture: fixtureRef(data), exportedAt: new Date().toISOString(),
    finding, evidence: data.evidenceByFinding.get(finding.id) ?? [], nextStep: next,
    workspace: { ...workspace, windows: workspace.windows.filter(w => !w.hidden) }, revision,
    trail: checkpoints.filter(c => c.workspace.context.findingId === finding.id).slice(-30)
      .map(({ label, note, createdAt }) => ({ label, note, createdAt }))
  });
}

function clarificationEvidence(handoff, scenario) {
  const sent = sentObservation(handoff);
  const result = sent && runConflictCheck(sent, scenario);
  requireShape(result?.agrees === false, 'Run a conflicting simulated check before requesting clarification.');
  return {
    evidence: compareObservations(sent, observationRecords(sent, 'conflict')).observations,
    check: { scenario, result }
  };
}

export function createOwnerRequest(data, handoff, workspace, scenario, requestId = crypto.randomUUID()) {
  const request = clarificationEvidence(handoff, scenario);
  const { ownerRequest, ...captured } = handoff;
  return copy({ kind: ownerRequestKind, version: 1, synthetic: true, requestId, owner: handoff.finding.owner, ...request,
    handoff: { ...captured, kind, version: 1, synthetic: true, fixture: fixtureRef(data), workspace } });
}

export function readOwnerRequest(bundle, data) {
  requireShape(record(bundle) && bundle.kind === ownerRequestKind && bundle.version === 1 && bundle.synthetic === true,
    'Choose a PRISM synthetic clarification request (version 1).');
  const handoff = readHandoff(JSON.stringify(bundle.handoff), data);
  const request = clarificationEvidence(handoff, bundle.check?.scenario);
  const matchesRecords = (actual, expected) => Array.isArray(actual) && actual.length === expected.length &&
    expected.every((reading, i) => record(actual[i]) && Object.entries(reading).every(([key, value]) => actual[i][key] === value));
  requireShape(bundle.owner === handoff.finding.owner && bundle.check?.result?.agrees === false &&
    matchesRecords(bundle.evidence, request.evidence) &&
    matchesRecords(bundle.check.result.observations, request.check.result.observations),
  'The clarification request does not match the synthetic evidence or resource owner.');
  requireShape(bundle.requestId === undefined || (typeof bundle.requestId === 'string' && uuid.test(bundle.requestId)),
    'The clarification request has an invalid request ID.');
  return { ...handoff, ownerRequest: { ...request, requestId: bundle.requestId } };
}

function replyEvidence(evidence) {
  const fields = { clarification: [1000, 'a clarification'], evidence: [2000, 'a description of the evidence'], source: [200, 'the evidence source'] };
  const result = {};
  for (const [field, [limit, label]] of Object.entries(fields)) {
    const value = evidence?.[field];
    requireShape(typeof value === 'string' && value.trim() && value.length <= limit, `Enter ${label} (up to ${limit} characters).`);
    result[field] = value.trim();
  }
  const observedAt = evidence?.observedAt;
  requireShape(typeof observedAt === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(observedAt) &&
    Number.isFinite(Date.parse(observedAt)) && new Date(observedAt).toISOString() === observedAt, 'Enter a valid evidence observation time in UTC.');
  return { ...result, observedAt };
}

export function createOwnerReply(data, finding, requestId, evidence, replyId = crypto.randomUUID()) {
  requireShape(requestId, 'Ask for a new copy of this simulated request before replying.');
  return { kind: ownerReplyKind, version: 1, synthetic: true, fixture: fixtureRef(data),
    requestId, replyId, findingId: finding.id, assetId: finding.assetId, owner: finding.owner,
    ...replyEvidence(evidence) };
}

export function readOwnerReply(json, data, finding, requestId) {
  let reply;
  try { reply = JSON.parse(json); } catch { throw new Error('Choose a valid PRISM owner reply JSON file.'); }
  requireShape(record(reply) && reply.kind === ownerReplyKind && reply.version === 1 && reply.synthetic === true,
    'Choose a PRISM simulated owner reply (version 1).');
  requireShape(reply.requestId === requestId && reply.findingId === finding.id && reply.assetId === finding.assetId &&
    reply.owner === finding.owner && reply.fixture === fixtureRef(data), 'This reply belongs to a different clarification request.');
  requireShape(typeof reply.replyId === 'string' && uuid.test(reply.replyId), 'This file has an invalid reply ID.');
  return { replyId: reply.replyId, ...replyEvidence(reply) };
}

export function availableLaterObservation(investigation) {
  if (!investigation?.outgoingRequest || !investigation.ownerReply || investigation.lateObservation) return;
  const { handoff, ownerReply, revision } = investigation;
  if (handoff.finding.id !== laterPaymentObservation.findingId || statusOf(handoff.finding, revision) !== 'open') return;
  if (ownerEvidenceOptions(handoff).some(item => ['source', 'evidence', 'observedAt'].every(key => item[key] === ownerReply[key]))) {
    return laterPaymentObservation;
  }
}

export function recordLaterObservation(investigation) {
  const observation = availableLaterObservation(investigation);
  if (!observation) return false;
  investigation.lateObservation = observation;
  investigation.clarification = { missing: 'Explain why the later effective evaluation reports anonymous access allowed on payments-logs.' };
  return true;
}

export function needsLaterEvidence(investigation) {
  return Boolean(investigation.lateObservation && Date.parse(investigation.ownerReply?.observedAt) <=
    Date.parse(investigation.lateObservation.observedAt));
}

export const laterEvidenceNextStep = 'Ask the asset owner for a newer observation that explains the conflicting effective policy result.';

export function investigationQueueSummary({ finding, ownerReply, lateObservation, next, revision }, plan) {
  const pendingConflict = needsLaterEvidence({ lateObservation, ownerReply });
  const verification = revision.cases[finding.id]?.verification;
  if (next === 'resolved') return {
    priority: 4, label: 'Demo verification passed', verification: plan?.verification.passedSummary
  };
  if (next === 'investigator' && pendingConflict) return {
    priority: 0, label: 'Conflicting evidence · Needs clarification', evidence: lateObservation,
    earlierEvidence: ownerReply, actor: 'Investigator', nextStep: laterEvidenceNextStep
  };
  if (next === 'investigator') return {
    priority: 1, label: 'Owner reply received', actor: 'Investigator',
    nextStep: 'Review the owner evidence and decide whether the clarification can proceed.'
  };
  if (next === 'verification') return {
    priority: 2, label: verification === 'failed' ? 'Demo verification failed' : 'Awaiting demo verification',
    actor: 'Investigator', nextStep: 'Review the treatment steps and run simulated verification.'
  };
  if (next === 'owner') return {
    priority: 3, label: 'Awaiting owner evidence', actor: finding.owner,
    nextStep: 'Provide evidence with its source and observation time.'
  };
  return { priority: 4, label: 'Clarification complete · Finding open' };
}

export function recordClarificationReview(investigation, decision, note) {
  if (!investigation?.outgoingRequest || !investigation.ownerReply || investigation.clarification?.completed ||
      statusOf(investigation.handoff.finding, investigation.revision) !== 'open') return false;
  if (decision === 'open') {
    const missing = note?.trim();
    requireShape(missing && missing.length <= 1000, 'Describe what is missing in up to 1,000 characters.');
    investigation.clarification = { missing };
  } else if (decision === 'complete') {
    requireShape(!needsLaterEvidence(investigation), 'Review a newer owner observation that explains the conflict before completing clarification.');
    investigation.clarification = { completed: true };
  }
  else return false;
  return true;
}

export function saveClarificationSession(storage, data, preview, active) {
  const { handoff, workspace, outgoingRequest, ownerReply, clarification, revision, liveRequest, lateObservation } = preview;
  try {
    const requestId = outgoingRequest.requestId;
    const request = createOwnerRequest(data, handoff, outgoingRequest.handoff?.workspace ?? handoff.workspace, outgoingRequest.check.scenario, requestId);
    const reply = createOwnerReply(data, handoff.finding, requestId, ownerReply, ownerReply.replyId);
    const events = revision.events.slice(handoff.revision.events.length).map(event => event.outcome ? { kind: event.kind, outcome: event.outcome } : event.kind);
    storage.setItem(clarificationStorageKey, JSON.stringify({ version: 1, active, request, reply, workspace, clarification, events, liveRequest, lateObservationId: lateObservation?.id }));
    return true;
  } catch {
    return false;
  }
}

export function loadClarificationSession(storage, data) {
  try {
    const raw = storage.getItem(clarificationStorageKey);
    if (!raw) return {};
    const saved = JSON.parse(raw);
    requireShape(saved?.version === 1 && typeof saved.active === 'boolean' && record(saved.request) && record(saved.clarification) &&
      Array.isArray(saved.events) && saved.events.length <= 1000);
    const handoff = readOwnerRequest(saved.request, data);
    const { finding, ownerRequest: outgoingRequest } = handoff;
    requireShape(outgoingRequest.requestId);
    const ownerReply = readOwnerReply(JSON.stringify(saved.reply), data, finding, outgoingRequest.requestId);
    const completed = saved.clarification.completed === true;
    const clarification = completed ? { completed } : { missing: text(saved.clarification.missing, 1000, true) };
    const lateObservation = saved.lateObservationId === laterPaymentObservation.id && finding.id === laterPaymentObservation.findingId
      ? laterPaymentObservation : undefined;
    requireShape(!saved.lateObservationId || lateObservation);
    requireShape(completed || lateObservation || saved.events.length === 0);
    requireShape(!completed || !needsLaterEvidence({ lateObservation, ownerReply }));
    let revision = handoff.revision;
    for (const event of saved.events) {
      const kind = typeof event === 'string' ? event : event?.kind;
      requireShape(completed || kind !== 'finding_resolved');
      const outcome = event?.outcome ?? (
        kind === 'finding_resolved' ? 'expected' : kind === 'demo_verification_failed' ? 'unexpected' : undefined
      );
      const next = advanceCase(data, revision, finding.id, outcome ? 'verify' : 'step', outcome);
      requireShape(next !== revision && next.events.at(-1)?.kind === kind);
      revision = next;
    }
    const workspace = readWorkspace(saved.workspace, data);
    return { active: saved.active, updatedAt: typeof saved.updatedAt === 'string' ? saved.updatedAt : undefined, preview: { handoff, workspace, revision, outgoingRequest, ownerReply, clarification, lateObservation,
      label: finding.id, scroll: new Map() } };
  } catch {
    return { error: 'Saved clarification could not be restored. Open the original request and reply to start again.' };
  }
}

function readContext(value, data) {
  requireShape(record(value) && value.environment === 'Production' && Array.isArray(value.serviceIds) &&
    value.serviceIds.length <= data.services.length && value.serviceIds.every(id => data.serviceById.has(id)) &&
    (value.findingId === undefined || data.findingById.has(value.findingId)) &&
    (value.assetId === undefined || data.assetById.has(value.assetId)));
  return { serviceIds: value.serviceIds, environment: value.environment, findingId: value.findingId, assetId: value.assetId };
}

function readRevision(value, data) {
  requireShape(record(value) && /^(fixture-v1|simulation-\d+)$/.test(value.id) && record(value.cases) &&
    Array.isArray(value.events) && value.events.length <= 1000);
  const cases = {};
  for (const [key, entry] of Object.entries(value.cases)) {
    const plan = data.treatmentByFinding.get(key);
    requireShape(plan && record(entry) && Number.isInteger(entry.completed) && entry.completed >= 0 &&
      entry.completed <= plan.steps.length && ['pending', 'passed', 'failed'].includes(entry.verification));
    const decision = text(entry.decision ?? '', 1000);
    let snapshot;
    if (entry.snapshot !== undefined) {
      requireShape(record(entry.snapshot) && Object.keys(entry.snapshot).length <= 16 &&
        Object.keys(entry.snapshot).every(key => /^[a-zA-Z][a-zA-Z0-9]{0,39}$/.test(key)) &&
        Object.values(entry.snapshot).every(v => typeof v === 'boolean' || (typeof v === 'string' && v.length <= 100)));
      snapshot = entry.snapshot;
    }
    cases[key] = { completed: entry.completed, verification: entry.verification, decision, snapshot };
  }
  const events = value.events.map(event => {
    requireShape(record(event));
    const finding = data.findingById.get(event.findingId);
    requireShape(finding && event.assetId === finding.assetId && event.serviceId === finding.serviceId &&
      /^demo-\d+$/.test(event.id) && /^(step-[1-4]|decision_recorded|finding_resolved|demo_verification_failed)$/.test(event.kind) &&
      event.synthetic === true);
    return { id: event.id, findingId: finding.id, assetId: finding.assetId, serviceId: finding.serviceId,
      kind: event.kind, at: date(event.at), synthetic: true,
      ...(['expected', 'unexpected', 'exposed'].includes(event.outcome) ? { outcome: event.outcome } : {}) };
  });
  return { id: value.id, cases, events };
}

function readFilters(value, data) {
  requireShape(record(value));
  const filters = {};
  for (const key of ['gap', 'descending', 'list', 'expanded', 'breakdown', 'allEvents', 'differencesOnly']) {
    if (typeof value[key] === 'boolean') filters[key] = value[key];
  }
  if (typeof value.query === 'string') filters.query = text(value.query, 1024);
  if (data.assetById.has(value.assetEvents)) filters.assetEvents = value.assetEvents;
  const choices = {
    sort: ['fixture', 'name', 'severity', 'type', 'serviceId', 'owner', 'region', 'provider'],
    extra: ['', 'serviceId', 'owner', 'region', 'provider', 'observedAt'],
    severity: ['', ...severityLevels], range: [7, 30, 90, '7', '30', '90'],
    tab: ['Overview', 'Findings', 'Details']
  };
  for (const [key, allowed] of Object.entries(choices)) {
    if (allowed.includes(value[key])) filters[key] = value[key];
  }
  return filters;
}

function readWorkspace(value, data) {
  requireShape(record(value) && uuid.test(value.id) && record(value.camera) &&
    [value.camera.x, value.camera.y, value.camera.scale].every(Number.isFinite) &&
    value.camera.scale >= .2 && value.camera.scale <= 1.8 &&
    Array.isArray(value.windows) && value.windows.length <= 120 &&
    record(value.groups) && Object.keys(value.groups).length <= 120 && record(value.zoneIds));
  const groups = Object.fromEntries(Object.entries(value.groups).map(([id, group]) => {
    requireShape(uuid.test(id) && record(group));
    return [id, { name: text(group.name, 48, true), context: readContext(group.context, data) }];
  }));
  const windows = value.windows.map(w => {
    requireShape(record(w) && uuid.test(w.id) && Object.hasOwn(catalog, w.type) &&
      [w.x, w.y, w.w, w.h, w.z].every(Number.isFinite) && w.w >= 260 && w.h >= 150 &&
      ['shared', 'pinned', 'group'].includes(w.contextMode) && ['compact', 'standard', 'comfortable'].includes(w.density) &&
      (w.contextMode !== 'group' || Object.hasOwn(groups, w.groupId)));
    const snapshot = w.dataMode === 'snapshot' ? {
      revision: readRevision(w.snapshot?.revision, data), capturedAt: date(w.snapshot?.capturedAt)
    } : undefined;
    return { id: w.id, type: w.type, x: w.x, y: w.y, w: w.w, h: w.h, z: w.z, hidden: false,
      contextMode: w.contextMode, density: w.density, localFilters: readFilters(w.localFilters, data),
      groupId: w.groupId, pinned: w.contextMode === 'pinned' ? readContext(w.pinned, data) : undefined,
      dataMode: snapshot ? 'snapshot' : 'live', snapshot, comparisonFor: w.comparisonFor };
  });
  const ids = new Set(windows.map(w => w.id));
  requireShape(ids.size === windows.length);
  for (const w of windows) if (!ids.has(w.comparisonFor)) delete w.comparisonFor;
  const zones = new Set(['Free canvas', ...Object.values(catalog).map(item => item.zone)]);
  const zoneIds = Object.fromEntries(Object.entries(value.zoneIds).filter(([id, zone]) => ids.has(id) && zones.has(zone)));
  let lens;
  if (value.lens !== undefined) {
    requireShape(record(value.lens) && data.findingById.has(value.lens.findingId));
    lens = { findingId: value.lens.findingId, previousContext: readContext(value.lens.previousContext, data) };
  }
  return { id: value.id, name: text(value.name, 48, true),
    camera: { x: value.camera.x, y: value.camera.y, scale: value.camera.scale }, context: readContext(value.context, data),
    windows, groups, zoneIds, zones: value.zones === true, lens, activeWindowId: ids.has(value.activeWindowId) ? value.activeWindowId : undefined };
}

export function readHandoff(json, data) {
  let bundle;
  try { bundle = JSON.parse(json); } catch { throw new Error('Choose a valid PRISM handoff JSON file.'); }
  requireShape(record(bundle) && bundle.kind === kind && bundle.version === 1 && bundle.synthetic === true,
    'Choose a PRISM synthetic handoff file (version 1).');
  requireShape(bundle.fixture === fixtureRef(data), 'This handoff requires a different synthetic fixture.');
  const finding = data.findingById.get(bundle.finding?.id);
  const evidence = finding && (data.evidenceByFinding.get(finding.id) ?? []);
  const sameRecord = (actual, expected) => record(actual) && Object.keys(expected).every(key =>
    Array.isArray(expected[key]) ? Array.isArray(actual[key]) && actual[key].length === expected[key].length &&
      expected[key].every((value, index) => actual[key][index] === value) : actual[key] === expected[key]);
  requireShape(finding && sameRecord(bundle.finding, finding) && Array.isArray(bundle.evidence) &&
    bundle.evidence.length === evidence.length && evidence.every((e, index) => sameRecord(bundle.evidence[index], e)),
  'The finding or evidence does not match the synthetic fixture.');
  requireShape(Array.isArray(bundle.trail) && bundle.trail.length <= 30);
  return { finding, evidence, nextStep: text(bundle.nextStep, 1000, true), exportedAt: date(bundle.exportedAt),
    workspace: readWorkspace(bundle.workspace, data), revision: readRevision(bundle.revision, data),
    trail: bundle.trail.map(entry => {
      requireShape(record(entry));
      return { label: text(entry.label, 64, true), note: text(entry.note ?? '', 1500), createdAt: date(entry.createdAt) };
    }) };
}
