const day = 86_400_000;
export const severityLevels = ['Critical', 'High', 'Other'];
export const assetTypes = ['Compute', 'Storage', 'Database', 'Other'];
export const emptyRevision = { id: 'fixture-v1', cases: {}, events: [] };
export const number = n => n.toLocaleString('en-US');
export const time = value => value ? new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC'
}).format(new Date(value)) + ' UTC' : 'Unknown';

const index = rows => new Map(rows.map(row => [row.id, row]));
function group(rows, key) {
  const result = new Map();
  for (const row of rows) {
    const id = row[key];
    if (!result.has(id)) result.set(id, []);
    result.get(id).push(row);
  }
  return result;
}

export function normalize(fixture) {
  if (fixture.schemaVersion !== 1) throw new Error('Unsupported synthetic fixture revision.');
  const { assets, findings, relationships, evidence, treatments, services } = fixture;
  return {
    ...fixture, assetById: index(assets), findingById: index(findings), serviceById: index(services),
    findingsByAsset: group(findings, 'assetId'), outgoing: group(relationships, 'sourceId'),
    incoming: group(relationships, 'targetId'), evidenceByFinding: group(evidence, 'findingId'),
    treatmentByFinding: new Map(treatments.map(plan => [plan.findingId, plan])),
    assetSearch: assets.map(a => [a, [a.id, a.name, a.type, a.provider, a.owner, a.region, a.serviceId].join(' ').toLowerCase()]),
    findingSearch: findings.map(f => [f, [f.id, f.title, f.severity, f.serviceId].join(' ').toLowerCase()])
  };
}

export function matchesScope(row, context) {
  return (!context.serviceIds.length || context.serviceIds.includes(row.serviceId)) &&
    (!row.environment || row.environment === context.environment);
}
export const visibleAssets = (data, context) => data.assets.filter(a => matchesScope(a, context));
export const statusOf = (finding, revision) => revision.cases[finding.id]?.verification === 'passed' ? 'demo-resolved' : finding.status;
export const openFindings = (data, context, revision) => data.findings.filter(f => matchesScope(f, context) && statusOf(f, revision) === 'open');
export function severityOf(data, assetId, revision) {
  const open = (data.findingsByAsset.get(assetId) || []).filter(f => statusOf(f, revision) === 'open');
  return severityLevels.find(level => open.some(f => f.severity === level));
}
export function assetConfiguration(data, asset, revision) {
  const verified = Object.entries(revision.cases).find(([id, entry]) => entry.verification === 'passed' &&
    entry.snapshot && data.findingById.get(id)?.assetId === asset.id);
  if (!verified) return { values: asset.configuration ?? {}, source: 'Synthetic configuration fixture', at: asset.observedAt };
  const [findingId, entry] = verified;
  const verification = revision.events.findLast(e => e.findingId === findingId && e.kind === 'finding_resolved');
  return { values: entry.snapshot, source: 'Verified demo snapshot', at: verification?.at ?? null };
}
export function configurationDifferences(first, second) {
  return [...new Set([...Object.keys(first), ...Object.keys(second)])].filter(key =>
    Object.hasOwn(first, key) !== Object.hasOwn(second, key) || first[key] !== second[key]).sort();
}
export function distribution(rows, key, values) {
  const result = Object.fromEntries(values.map(value => [value, 0]));
  for (const row of rows) result[row[key]] = (result[row[key]] || 0) + 1;
  return result;
}
export function coverage(assets) {
  const assessed = assets.filter(a => a.assessment === 'assessed').length;
  return { assessed, unknown: assets.length - assessed, ratio: assets.length ? assessed / assets.length : null };
}
export function riskHistory(data, context, revision, days) {
  const end = +new Date(data.asOf);
  const start = end - days * day;
  const findings = data.findings.filter(f => matchesScope(f, context));
  const resolved = new Map(revision.events.filter(e => e.kind === 'finding_resolved').map(e => [e.findingId, e.at]));
  const intervals = findings.map(f => [+new Date(f.openedAt), f.resolvedAt || resolved.get(f.id)]);
  const points = Array.from({ length: days + 1 }, (_, index) => {
    const at = start + index * day;
    return { at, count: intervals.filter(([opened, closed]) => opened <= at && (!closed || +new Date(closed) > at)).length };
  });
  const events = [...data.events, ...revision.events].filter(e => matchesScope(e, context) && +new Date(e.at) >= start && +new Date(e.at) <= end);
  return {
    points, opened: events.filter(e => e.kind === 'finding_opened').length,
    resolved: events.filter(e => e.kind === 'finding_resolved').length
  };
}
export function lensRelation(asset, finding) {
  if (!finding) return '';
  if (finding.assetId === asset.id) return 'Flagged asset';
  if (finding.relatedAssetIds.includes(asset.id)) return 'Modeled dependency';
  return finding.serviceId === asset.serviceId ? 'Same service context' : 'Other / unknown';
}
export function searchRecords(records, query) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return records.filter(([, text]) => words.every(word => text.includes(word))).map(([record]) => record);
}

export function advanceCase(data, revision, findingId, action, value) {
  const plan = data.treatmentByFinding.get(findingId);
  if (!plan) return revision;
  const current = revision.cases[findingId] ?? { completed: 0, verification: 'pending', decision: '' };
  const finding = data.findingById.get(findingId);
  const next = { ...current };
  let kind;
  if (action === 'decision') {
    next.decision = value.trim();
    if (next.decision === current.decision) return revision;
    kind = 'decision_recorded';
  } else if (action === 'step' && current.completed < plan.steps.length) {
    next.completed++;
    kind = plan.steps[current.completed].id;
  } else if (action === 'verify' && current.completed === plan.steps.length && current.verification !== 'passed') {
    if (!['expected', 'unexpected', 'exposed'].includes(value)) return revision;
    const before = data.assetById.get(finding.assetId).configuration;
    const exposureKey = plan.verification.exposureKey;
    next.snapshot = { ...before, [exposureKey]: value === 'exposed', expectedAccessPreserved: value !== 'unexpected' };
    next.verification = !next.snapshot[exposureKey] && next.snapshot.expectedAccessPreserved ? 'passed' : 'failed';
    kind = next.verification === 'passed' ? 'finding_resolved' : 'demo_verification_failed';
  } else return revision;

  return {
    id: 'simulation-' + (revision.events.length + 1), cases: { ...revision.cases, [findingId]: next },
    events: [...revision.events, {
      id: 'demo-' + (revision.events.length + 1), kind, findingId, assetId: finding.assetId,
      serviceId: finding.serviceId, at: data.asOf, synthetic: true,
      ...(action === 'verify' ? { outcome: value } : {})
    }]
  };
}
