const subject = { findingId: 'PR-1042', assetId: 'asset-payments-0002', field: 'publicAccess' };
const identitySubject = { findingId: 'PR-1038', assetId: 'asset-identity-0002', field: 'broadAdministration' };
const observation = (source, observedAt, value) => ({ ...subject, source, observedAt, value });
const stale = observation('Synthetic storage configuration read', '2026-12-17T11:43:00Z', true);
const blocked = {
  ...observation('Synthetic storage configuration read', '2026-12-17T12:06:00Z', false),
  summary: 'The storage configuration snapshot records the public-access setting as disabled.'
};
const open = {
  ...observation('Synthetic policy audit snapshot', '2026-12-17T12:08:00Z', true),
  summary: 'The policy audit snapshot reports public access enabled.'
};

export const observationScenarios = {
  none: { label: 'No newer observation', records: [stale] },
  updated: { label: 'Newer observation', records: [stale, blocked] },
  conflict: { label: 'Conflicting observations', records: [stale, blocked, open] }
};

const checkTime = '2026-12-17T12:15:00Z';
const freshStorageRead = observation('Synthetic storage configuration read', checkTime, false);
const policyEvaluation = value => observation('Synthetic effective policy evaluation', checkTime, value);
export const conflictCheckScenarios = {
  agreement: { label: 'Matching readings', records: [freshStorageRead, policyEvaluation(false)] },
  disagreement: { label: 'Conflicting readings', records: [freshStorageRead, policyEvaluation(true)] }
};

export const laterPaymentObservation = {
  ...observation('Synthetic effective public-access evaluation', '2026-12-17T12:34:00.000Z', true),
  id: 'payments-effective-access-1234',
  summary: 'The later effective policy evaluation reports anonymous access allowed on payments-logs.'
};

const ownerEvidence = [
  { id: 'organization-policy-trace', label: 'Organization policy trace', source: 'Synthetic Payments organization policy trace',
    observedAt: '2026-12-17T12:22:00.000Z',
    evidence: 'The organization policy denies anonymous access to payments-logs. The earlier audit included only the resource policy.' },
  { id: 'expected-access-trace', label: 'Expected access trace', source: 'Synthetic Payments policy evaluation',
    observedAt: '2026-12-17T12:24:00.000Z',
    evidence: 'The policy trace shows anonymous access denied and expected access for the Payments service role preserved.' }
];

const identityReading = (source, observedAt, value, summary) => ({ ...identitySubject, source, observedAt, value, summary });
const boundaryRead = identityReading('Synthetic IAM permission-boundary read', '2026-12-17T12:07:00Z', false,
  'The role boundary snapshot reports administrative permissions restricted to the approved scope.');
const roleAudit = identityReading('Synthetic IAM role policy audit', '2026-12-17T12:10:00Z', true,
  'The attached policy snapshot still reports broad administrative permissions.');
const identityCheckTime = '2026-12-17T12:16:00Z';
const identityCheck = value => [
  identityReading('Synthetic IAM permission-boundary read', identityCheckTime, false, boundaryRead.summary),
  identityReading('Synthetic effective administrator policy evaluation', identityCheckTime, value,
    value ? 'The effective policy reading reports broad administration.' : 'The effective policy reading reports restricted administration.')
];
const identityEvidence = [
  { id: 'identity-boundary-trace', label: 'Effective administrator boundary trace', source: 'Synthetic Identity policy evaluation',
    observedAt: '2026-12-17T12:26:00.000Z',
    evidence: 'The effective trace for iam-admin limits administration to the approved scope. The role policy audit omitted the permission boundary.' }
];

const subjects = { [subject.findingId]: subject, [identitySubject.findingId]: identitySubject };
export const supportsClarification = finding => Boolean(finding && subjects[finding.id]?.assetId === finding.assetId);

export function ownerEvidenceOptions(handoff) {
  if (!supportsClarification(handoff.finding)) return [];
  return handoff.finding.id === identitySubject.findingId ? identityEvidence : ownerEvidence;
}

export function observationRecords(sent, scenario) {
  if (sent.field !== identitySubject.field) return observationScenarios[scenario].records;
  return { none: [], updated: [boundaryRead], conflict: [boundaryRead, roleAudit] }[scenario];
}

export function observationField(field) {
  if (field === identitySubject.field) return {
    label: 'Administrative permissions', on: 'Broad', off: 'Restricted',
    compare: 'Compare a fresh permission-boundary read with an effective administrator policy evaluation for the flagged role at the same snapshot time.',
    unavailable: 'The records were captured at different times. An effective administrator policy evaluation at a shared snapshot time is still needed.',
    ownerQuestion: asset => `Confirm the effective administrative scope for ${asset} and explain why the role audit and permission boundary disagree.`
  };
  return { label: 'Public access', on: 'Enabled', off: 'Disabled',
    compare: 'Compare a fresh storage configuration read with an effective policy evaluation for anonymous access on the flagged asset at the same snapshot time.',
    unavailable: 'The records were captured at different times. None records an effective policy decision for anonymous access at a shared snapshot time.',
    ownerQuestion: asset => `Confirm which policy governs anonymous access to ${asset} and explain why the configuration and policy readings disagree.`
  };
}

export function runConflictCheck(sent, scenario) {
  if (!Object.hasOwn(conflictCheckScenarios, scenario)) return undefined;
  const readings = sent.field === identitySubject.field ? identityCheck(scenario === 'disagreement') : conflictCheckScenarios[scenario].records;
  const { observations } = compareObservations(sent, readings);
  if (observations.length !== 2) return undefined;
  const agrees = observations[0].value === observations[1].value;
  return { agrees, observations };
}

export function sentObservation(handoff) {
  if (!supportsClarification(handoff.finding)) return undefined;
  const matched = subjects[handoff.finding.id];
  // Both canonical evidence records document the initial exposure. Imported evidence is fixture-validated.
  const evidence = handoff.evidence.find(item => item.id === `e-${matched.findingId}` &&
    item.findingId === matched.findingId && item.assetId === matched.assetId);
  return evidence ? {
    ...matched, source: evidence.source, observedAt: evidence.observedAt, value: true, summary: evidence.summary
  } : undefined;
}

export function compareObservations(sent, readings) {
  const sentAt = Date.parse(sent.observedAt);
  const latest = new Map();
  for (const reading of readings) {
    const at = Date.parse(reading.observedAt);
    if (reading.findingId !== sent.findingId || reading.assetId !== sent.assetId || reading.field !== sent.field ||
      typeof reading.value !== 'boolean' || !(at > sentAt)) continue;

    // Older readings from the same source are superseded. Keep ties so contradictory reports
    // with the same source and timestamp can still surface as a conflict.
    const previous = latest.get(reading.source);
    if (!previous || at > previous.at) latest.set(reading.source, { at, records: [reading] });
    else if (at === previous.at && !previous.records.some(r => r.value === reading.value)) previous.records.push(reading);
  }
  const observations = [...latest.values()].flatMap(item => item.records)
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt) || a.source.localeCompare(b.source));
  if (!observations.length) return { state: 'unknown', observations };
  const values = new Set(observations.map(reading => reading.value));
  if (values.size > 1) return { state: 'conflicting', observations };
  return { state: observations[0].value === sent.value ? 'unchanged' : 'changed', observations };
}
