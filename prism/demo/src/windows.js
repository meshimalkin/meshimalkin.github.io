import {
  assetConfiguration, assetTypes, configurationDifferences, coverage, distribution, lensRelation, matchesScope, number, openFindings,
  riskHistory, searchRecords, severityLevels, severityOf, statusOf, time, visibleAssets
} from './data.js';
import { action, attr, badge, bar, counted, dot, empty, escape, icon, metric, pair, selectOption } from './ui.js';

const typeColors = ['periwinkle', 'sky', 'mint', 'amber'];
const serviceColors = ['periwinkle', 'lavender', 'sky', 'mint', 'amber'];
const severityColors = ['critical', 'amber', 'lavender'];
const labels = { publicAccess: 'Public access', broadAdministration: 'Administrative permissions', encryption: 'Encryption',
  logging: 'Access logging', expectedAccessPreserved: 'Expected access preserved' };
const auditLabels = {
  finding_opened: 'Finding opened', finding_resolved: 'Finding resolved',
  'step-1': 'Evidence reviewed', 'step-2': 'Treatment approved', 'step-3': 'Simulated policy update recorded',
  'step-4': 'Simulated implementation confirmed', decision_recorded: 'Local decision recorded',
  demo_verification_failed: 'Demo verification failed'
};
const titleCase = name => name.charAt(0).toUpperCase() + name.slice(1);
const serviceName = (data, key) => data.serviceById.get(key)?.name ?? key;
const selectedAsset = ({ data, context }) => data.assetById.get(context.assetId);
const selectedFinding = ({ data, context }) => data.findingById.get(context.findingId);
const filter = (name, value, label, options) => `<select data-filter="${name}" aria-label="${label}">${options.map(([key, name]) => selectOption(key, name, value)).join('')}</select>`;
const entity = (type, record, label = escape(record.name ?? record.id)) => action(type, label, record.id, 'class="link"');
const options = list => list.map(value => [value, value]);
function criticalHex(finding) {
  const name = `Open ${finding.id} · ${finding.title}`;
  return action('open-finding-details', '<i class="critical" aria-hidden="true"></i>', finding.id,
    `class="critical-hex" aria-label="${attr(name)}" title="${attr(name)}"`);
}
const grid = (items, label, interactive) => `<div class="hex-grid" role="${interactive ? 'group' : 'img'}" aria-label="${attr(label)}">
  ${items.map(f => interactive && f.severity === 'Critical' ? criticalHex(f) : `<i class="${f.severity.toLowerCase()}" aria-hidden="true"></i>`).join('')}</div>`;
const section = label => `<h4>${label}</h4>`;
function configuration(values = {}, keys = Object.keys(values)) {
  return keys.map(key => {
    const value = Object.hasOwn(values, key) ? values[key] : undefined;
    if (value == null) return pair(escape(labels[key] ?? key), '<small>Not recorded</small>');
    const display = key === 'broadAdministration' ? (value ? 'Broad' : 'Restricted') :
      typeof value === 'boolean' ? (key === 'publicAccess' ? (value ? 'Enabled' : 'Disabled') : (value ? 'Yes' : 'No')) : titleCase(String(value));
    return pair(escape(labels[key] ?? key), escape(display));
  }).join('');
}
const findingButton = f => entity('select-finding', f, `${escape(f.id)} <span>${escape(f.title)}</span>`);
const assetButton = a => entity('select-asset', a);

export function windowView(env) {
  const { w, data, context, revision, level } = env;
  const assets = ['overview', 'inventory', 'coverage'].includes(w.type) ? visibleAssets(data, context) : [];
  const findings = w.type === 'exposure' ? openFindings(data, context, revision) : [];
  const view = { ...env, assets, findings };
  if (level < 2) return summary(view);
  return views[w.type](view);
}

function summary(env) {
  const { w, assets, findings, context, data, revision } = env;
  let body;
  switch (w.type) {
    case 'overview': body = metric(number(assets.length), 'Discovered assets'); break;
    case 'inventory': {
      const criticalIds = new Set(openFindings(data, context, revision).filter(f => f.severity === 'Critical').map(f => f.assetId));
      const criticalAssets = inventoryRows(w, data, assets).filter(a => criticalIds.has(a.id));
      body = metric(number(assets.length), 'Assets in scope') + `<p class="inventory-critical-count">${number(criticalAssets.length)} critical assets</p>`;
      if (criticalAssets.length) {
        body += `<ul class="inventory-critical-list" aria-label="Critical assets" tabindex="0">${criticalAssets.map(a =>
          `<li>${pair(escape(a.name), badge('Critical'))}</li>`).join('')}</ul>`;
      }
      break;
    }
    case 'exposure': {
      const critical = findings.filter(f => f.severity === 'Critical');
      const label = `${number(critical.length)} critical`;
      body = `<div class="exposure-score">${metric(number(findings.length), 'Open findings')}
        ${critical.length ? `<span class="badge critical">${label}</span>` : `<span class="muted">${label}</span>`}</div>
        ${critical.length ? `<div class="summary-critical" role="group" aria-label="${label} open findings">
          ${critical.map(criticalHex).join('')}</div>` : ''}`;
      break;
    }
    case 'coverage': {
      const { ratio, unknown } = coverage(assets);
      body = metric(ratio == null ? '—' : (ratio * 100).toFixed(1) + '%', 'Assets assessed') + pair('Unknown', number(unknown)); break;
    }
    case 'riskHistory': body = metric(number(openFindings(data, context, revision).length), 'Open findings'); break;
    case 'changesVerification': body = metric(number([...data.events, ...revision.events].filter(e => matchesScope(e, context)).length), 'Synthetic events'); break;
    default: {
      const record = w.type === 'assetInspector' || w.type === 'dependencies' || w.type === 'ownership' ? selectedAsset(env) : selectedFinding(env);
      body = record ? `<h3>${escape(record.name ?? record.id)}</h3><p>${escape(record.title ?? record.type)}</p>` : empty('Select a record to investigate.');
    }
  }
  return `<div class="summary-body">${body}${action('focus-window', 'Focus window', w.id)}</div>`;
}
function overview({ assets }) {
  const counts = distribution(assets, 'type', assetTypes);
  return metric(number(assets.length), 'Discovered assets') + bar(counts, typeColors) +
    assetTypes.map((type, i) => counted(type, counts[type], typeColors[i])).join('');
}
function exposure({ w, data, context, findings, revision, baseline }) {
  const counts = distribution(findings, 'severity', severityLevels);
  const byService = distribution(openFindings(data, { ...context, serviceIds: [] }, revision), 'serviceId', data.services.map(s => s.id));
  const severity = w.localFilters.severity ?? '';
  const openList = Boolean(w.localFilters.list);
  const sorted = severityLevels.flatMap(level => findings.filter(f => f.severity === level));
  return `<div class="exposure-score">${metric(number(findings.length), 'Open findings')}${counts.Critical ?
    action('exposure-critical', `${number(counts.Critical)} critical`, '', 'class="badge critical"') : ''}</div>
    ${openList ? `<div class="inline controls">${filter('severity', severity, 'Finding severity', [['', 'All severities'], ...options(severityLevels)])}
      ${action('exposure-toggle', 'Distribution', '', 'class="link"')}</div>
      <div class="record-list">${sorted.filter(f => !severity || f.severity === severity)
        .map(f => pair(findingButton(f), badge(f.severity))).join('') || empty('No open findings match this filter.')}</div>` :
    `${grid(sorted, severityLevels.map(s => `${counts[s]} ${s}`).join(', '), !baseline)}
      <div class="legend">${severityLevels.map((s, i) => `<span>${dot(severityColors[i])}${s} <b>${number(counts[s])}</b></span>`).join('')}</div>
      <div class="section-head">${section('Findings by service')}${action('exposure-toggle', 'View findings', '', 'class="link"')}</div>
      ${data.services.map((s, i) => `<div class="service-row">${action('service', dot(serviceColors[i]) + escape(s.name), s.id,
        `class="link" aria-pressed="${context.serviceIds.includes(s.id)}"`)}<span>${number(byService[s.id])}</span></div>`).join('')}`}
  `;
}
function inventoryRows(w, data, assets) {
  const { query, gap } = w.localFilters;
  let rows = assets;
  if (query) {
    const assetIds = new Set(assets.map(a => a.id));
    rows = searchRecords(data.assetSearch, query).filter(a => assetIds.has(a.id));
  }
  return gap ? rows.filter(a => a.assessment === 'unknown') : rows;
}
function inventory({ w, data, assets, context, revision, level, lens }) {
  const { query = '', sort = 'fixture', descending, gap, extra = '' } = w.localFilters;
  let rows = inventoryRows(w, data, assets);
  const value = a => sort === 'severity' ? (severityLevels.indexOf(severityOf(data, a.id, revision)) + 4) % 4 : a[sort];
  if (sort !== 'fixture') {
    rows = [...rows].sort((a, b) => {
      const first = value(a), second = value(b);
      const order = typeof first === 'string' ? first.localeCompare(second) : first - second;
      return descending ? -order : order;
    });
  }
  const columns = [['name', 'Asset'], ['severity', 'Finding']];
  if (lens) columns.push(['relation', 'Lens relation']);
  if (!lens || w.w >= 500) columns.push(['type', 'Type']);
  if (w.w >= 500 || level === 3) columns.push(['serviceId', 'Service']);
  if (w.w >= 640) columns.push(['owner', 'Owner']);
  if (extra && !columns.some(([key]) => key === extra)) columns.push([extra, {
    owner: 'Owner', region: 'Region', provider: 'Provider', observedAt: 'Observed', serviceId: 'Service'
  }[extra]]);
  const rowHeight = { compact: 28, standard: 36, comfortable: 44 }[w.density];
  const header = columns.map(([key, label]) => `<th scope="col" ${sort === key ? `aria-sort="${descending ? 'descending' : 'ascending'}"` : ''}>
    ${['relation', 'observedAt'].includes(key) ? label : action('sort', label + (sort === key ? (descending ? ' ↓' : ' ↑') : ''), key, 'class="link"')}</th>`).join('');
  return {
    html: `<div class="inventory-view"><div class="inline inventory-controls">
      <input type="search" data-filter="query" aria-label="Search scoped assets" placeholder="Search assets" value="${attr(query)}">
      ${action('table-options', icon('more'), '', 'class="icon-button" aria-label="Inventory options" title="Inventory options"')}
    </div><div class="inventory-info"><span class="muted">${number(rows.length)} of ${number(assets.length)} assets${gap ? ' · Unknown coverage' : ''}</span>
      ${gap ? action('clear-gap', 'Clear', '', 'class="link"') : ''}${context.assetId && rows.some(a => a.id === context.assetId) ? action('asset-menu', 'Asset actions', context.assetId, 'class="link"') : ''}</div>
      ${context.assetId && !rows.some(a => a.id === context.assetId) ? '<div class="scope-note">Selected asset is outside this scope or filter.</div>' : ''}
      <div class="virtual" data-virtual aria-label="Asset inventory records" tabindex="0"><table aria-rowcount="${rows.length + 1}">
        <thead><tr aria-rowindex="1">${header}</tr></thead><tbody></tbody></table>
        ${rows.length ? '' : empty('No assets match these filters.')}</div></div>`,
    virtual: { rows, rowHeight, columns, selected: context.assetId, revision, lens, data }
  };
}
export function virtualRows(view, scroll, height) {
  const { rows, rowHeight, columns, selected, revision, lens, data } = view;
  const start = Math.max(0, Math.floor(scroll / rowHeight) - 4);
  const end = Math.min(rows.length, start + Math.ceil(height / rowHeight) + 10);
  const spacer = size => size ? `<tr aria-hidden="true"><td colspan="${columns.length}" style="height:${size}px;padding:0;border:0"></td></tr>` : '';
  return spacer(start * rowHeight) + rows.slice(start, end).map((a, index) => {
    const relation = lensRelation(a, lens);
    const severity = severityOf(data, a.id, revision);
    const cells = {
      name: assetButton(a), severity: severity ? badge(severity) : '<span class="muted">—</span>',
      serviceId: escape(serviceName(data, a.serviceId)),
      relation: `<span class="${relation === 'Flagged asset' && lens?.severity === 'Critical' ? 'critical-text' : ''}">${escape(relation)}</span>`,
      observedAt: escape(time(a.observedAt))
    };
    return `<tr data-asset="${attr(a.id)}" aria-rowindex="${start + index + 2}" style="height:${rowHeight}px"
      class="${selected === a.id ? 'chosen' : ''} ${relation === 'Other / unknown' ? 'receded' : ''} ${relation === 'Modeled dependency' ? 'dependency' : ''}"
      ${selected === a.id ? 'aria-selected="true"' : ''}>
      ${columns.map(([key]) => `<td>${cells[key] ?? escape(a[key])}</td>`).join('')}</tr>`;
  }).join('') + spacer((rows.length - end) * rowHeight);
}
function inspector(env) {
  const a = selectedAsset(env);
  const { w, data, context, revision, lens, comparing, chooseComparisonAsset, comparison, readOnly } = env;
  const picker = chooseComparisonAsset ? `<div class="comparison-search">
    <input type="search" data-comparison-query aria-label="Search second asset" placeholder="Search second asset" maxlength="128">
    <div data-comparison-results class="comparison-results" hidden></div></div>` : '';
  if (!a) return picker + empty('Select an asset in Inventory or Search.');
  if (!matchesScope(a, context)) return picker + empty('Selected asset is not in current scope.');
  const tab = w.localFilters.tab ?? 'Overview';
  const all = data.findingsByAsset.get(a.id) ?? [];
  const current = assetConfiguration(data, a, revision);
  const other = data.assetById.get(comparison?.context.assetId);
  const canCompare = other && other.id !== a.id && matchesScope(other, comparison.context);
  const differences = canCompare && comparison.differencesOnly;
  const fields = differences ? configurationDifferences(current.values, assetConfiguration(data, other, comparison.revision).values) : undefined;
  return `${picker}<div class="entity-title"><span class="entity-icon">${icon('box')}</span><div><h3>${escape(a.name)}</h3>
    <p class="muted">${escape([a.type, a.provider, a.region].join(' · '))}</p></div></div>
    <div class="inline">${badge(severityOf(data, a.id, revision))}${lens ? `<span class="context-tag">${lensRelation(a, lens)}</span>` : ''}</div>
    <div class="tabs" aria-label="Inspector views">${['Overview', 'Findings', 'Details'].map(t => action('inspector-tab', t, t,
      `aria-pressed="${tab === t}"${t === 'Details' && comparing ? ' title="Show details for both compared assets"' : ''}`)).join('')}</div>
    ${tab === 'Overview' ? pair('Environment', escape(a.environment)) + pair('Owner', escape(a.owner)) +
      pair('Service', escape(serviceName(data, a.serviceId))) + pair('Assessment', a.assessment === 'assessed' ? 'Assessed · synthetic' : 'Unknown') :
    tab === 'Findings' ? all.map(f => pair(findingButton(f), escape(statusOf(f, revision)))).join('') || empty('No modeled findings for this asset.') :
      (canCompare ? action('comparison-differences', 'Differences only', '',
        `class="link" aria-pressed="${Boolean(differences)}" ${readOnly ? 'disabled' : ''}`) : '') +
      (configuration(current.values, fields) || empty(differences ? 'No differences in recorded configuration.' : 'No configuration recorded.')) +
      pair('Source', escape(current.source)) + pair('Observation time', time(current.at)) +
      (a.coverageReason ? pair('Coverage gap', escape(a.coverageReason)) : '')}
    <div class="inline controls">${action('asset-context-open', 'Dependencies', 'dependencies', 'class="link"')}
      ${action('asset-context-open', 'Ownership', 'ownership', 'class="link"')}${action('compare', 'Compare', a.id, 'class="link"')}</div>`;
}
function findingDetails(env) {
  const { data, context, revision } = env;
  const f = selectedFinding(env);
  if (!f) return empty('Choose a finding from Exposure or Search.');
  if (!matchesScope(f, context)) return empty('Selected finding is not in current scope.');
  const asset = data.assetById.get(f.assetId);
  const status = statusOf(f, revision);
  return `<div class="section-head"><span class="muted">${escape(f.id)} · ${escape(serviceName(data, f.serviceId))}</span>${badge(f.severity)}</div>
    <h3>${escape(f.title)}</h3><p class="muted">${escape(titleCase(status))} · Synthetic finding</p>
    ${pair('Flagged asset', assetButton(asset))}
    ${pair('Modeled dependencies', number(f.relatedAssetIds.length))}
    ${section('Synthetic evidence')}
    ${(data.evidenceByFinding.get(f.id) ?? []).map(e => `<div class="evidence"><p>${escape(e.summary)}</p>
      <small>${escape(titleCase(e.confidence))} · ${escape(e.source)} · ${escape(time(e.observedAt))}</small></div>`).join('') || empty('Evidence unknown.')}
    <div class="inline controls">${action('lens-finding', env.baseline ? 'View modeled impact' : 'Apply Impact Lens', f.id, 'class="primary"')}
      ${action('open-context', 'Potential paths', 'attackPaths')}
      ${action('open-context', 'Ownership', 'ownership')}
      ${action('open-context', 'Treatment plan', 'remediation')}
      ${action('open-context', 'Changes & verification', 'changesVerification')}</div>`;
}
function history({ w, data, context, revision }) {
  const days = Number(w.localFilters.range ?? 30);
  const { points, opened, resolved } = riskHistory(data, context, revision, days);
  const current = points.at(-1).count;
  const values = points.map(p => p.count);
  const top = Math.max(...values);
  const bottom = Math.min(...values);
  const range = Math.max(top - bottom, 1);
  const ticks = [top, bottom].filter((n, i, a) => a.indexOf(n) === i);
  const path = points.map((p, i) => `${(38 + i / days * 261).toFixed(2)},${(15 + (top - p.count) / range * 62).toFixed(2)}`).join(' ');
  const date = date => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(date);
  return `<div class="section-head">${metric(number(current), 'Open findings')}
    ${filter('range', String(days), 'Risk history range', [['7', '7 days'], ['30', '30 days'], ['90', '90 days']])}</div>
    <svg class="history-chart" viewBox="0 0 306 105" role="img" aria-label="Open findings from ${number(points[0].count)} to ${number(current)} over ${days} days">
      ${ticks.map((n, i) => `<text x="0" y="${20 + i * 62}">${n}</text><path d="M38 ${15 + i * 62}h261" stroke="var(--border)"/>`).join('')}
      <polygon points="38,77 ${path} 299,77" fill="#f0eefb"/><polyline points="${path}" fill="none" stroke="#8174bd" stroke-width="1.8"/>
      <text x="38" y="99">${date(points[0].at)}</text><text x="299" y="99" text-anchor="end">${date(points.at(-1).at)}</text>
    </svg><div class="history-stats"><span><b>${number(opened)}</b> opened</span><span><b>${number(resolved)}</b> resolved</span></div>`;
}
function securityCoverage({ assets, data, w }) {
  const { assessed, unknown, ratio } = coverage(assets);
  const groups = distribution(assets.filter(a => a.assessment === 'unknown'), 'serviceId', data.services.map(s => s.id));
  return `<div class="coverage-score">
    <svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="34" fill="none" stroke="#efeff3" stroke-width="8"/>
      <circle cx="44" cy="44" r="34" fill="none" stroke="var(--mint)" stroke-width="8" pathLength="100" stroke-dasharray="${(ratio ?? 0) * 100} 100" transform="rotate(-90 44 44)"/>
    </svg>${metric(ratio == null ? '—' : (100 * ratio).toFixed(1) + '%', 'Assets assessed')}</div>
    <div class="coverage-stats"><span><b>${number(assessed)}</b> assessed</span><span><b>${number(unknown)}</b> unknown</span></div>
    <p class="muted">Assessment recorded in the synthetic fixture.</p>
    <div class="inline">${action('gap-list', 'View gaps', '', 'class="link"')}${action('coverage-breakdown', w.localFilters.breakdown ? 'Hide service gaps' : 'Gaps by service', '', 'class="link"')}</div>
    ${w.localFilters.breakdown ? data.services.filter(s => groups[s.id]).map(s => pair(escape(s.name), number(groups[s.id]))).join('') || empty('No coverage gaps in this scope.') : ''}`;
}
function paths(env) {
  const { data, context } = env;
  const f = selectedFinding(env);
  if (!f) return empty('Choose a finding to inspect its modeled relationships.');
  if (!matchesScope(f, context)) return empty('Selected finding is not in current scope.');
  const source = data.assetById.get(f.assetId);
  const links = (data.outgoing.get(source.id) ?? []).filter(r => f.relatedAssetIds.includes(r.targetId));
  if (!links.length) return empty('No potential path is modeled for this finding.');
  return `<p class="muted">${escape(f.id)} · Potential modeled path · Synthetic</p>
    ${links.map(link => {
      const target = data.assetById.get(link.targetId);
      return `<div class="path-nodes"><div class="node ${f.severity === 'Critical' ? 'flagged' : ''}">${assetButton(source)}</div>
        <span class="path-edge" aria-hidden="true">⇢</span><div class="node">${assetButton(target)}</div></div>
        <p class="muted">${escape(source.name)} → ${escape(target.name)} · ${escape(link.type.replaceAll('_', ' '))} · ${escape(titleCase(link.confidence))}</p>`;
    }).join('')}<p class="evidence">This relationship is modeled. Exploitation is unverified.</p>`;
}
function dependencies(env) {
  const { data, context, w } = env;
  const a = selectedAsset(env);
  if (!a) return empty('Choose an asset to see its direct dependencies.');
  if (!matchesScope(a, context)) return empty('Selected asset is not in current scope.');
  const all = [...(data.outgoing.get(a.id) ?? []), ...(data.incoming.get(a.id) ?? [])];
  return `<h3>${escape(a.name)}</h3><p class="muted">${number(all.length)} direct modeled relationships · Synthetic</p>
    ${(w.localFilters.expanded ? all : all.slice(0, 5)).map(r => {
      const outgoing = r.sourceId === a.id;
      const other = data.assetById.get(outgoing ? r.targetId : r.sourceId);
      return pair(assetButton(other), `<small>${outgoing ? 'Outgoing' : 'Incoming'} · ${escape(r.type.replaceAll('_', ' '))} · ${escape(r.confidence)}</small>`);
    }).join('') || empty('No direct relationship is modeled for this asset.')}
    ${all.length > 5 ? action('expand-dependencies', w.localFilters.expanded ? 'Show fewer' : 'Show all relationships') : ''}`;
}
function ownership(env) {
  const { data, context } = env;
  const a = selectedAsset(env);
  if (!a) return empty('Select an asset to see fictional ownership.');
  if (!matchesScope(a, context)) return empty('Selected asset is not in current scope.');
  const f = selectedFinding(env);
  const plan = f?.assetId === a.id ? data.treatmentByFinding.get(f.id) : undefined;
  return `<h3>${escape(a.name)}</h3><p class="muted">Synthetic ownership · ${escape(serviceName(data, a.serviceId))}</p>
    ${[['Resource owner', a.owner], ['Investigator', 'Local workspace user'], ['Assignee', plan?.assignee ?? 'Unassigned'], ['Approver', plan?.approver ?? 'Unassigned']]
      .map(([role, name]) => pair(role, escape(name))).join('')}`;
}
function remediation(env) {
  const { data, revision, context, readOnly } = env;
  const f = selectedFinding(env);
  const plan = f && data.treatmentByFinding.get(f.id);
  if (!plan) return empty('No simulated treatment plan is recorded for this finding.');
  if (!matchesScope(f, context)) return empty('Selected finding is not in current scope.');
  const entry = revision.cases[f.id] ?? { completed: 0, verification: 'pending' };
  const total = plan.steps.length;
  const stage = entry.verification === 'passed' ? 'Demo verified' : entry.completed === total ? 'Implemented · Awaiting demo verification' : 'Simulated treatment';
  return `<div class="section-head"><span class="context-tag ${entry.verification === 'passed' ? 'verified' : ''}">${stage}</span><small>${entry.completed} / ${total}</small></div>
    ${pair('Assignee', escape(plan.assignee))}${pair('Approver', escape(plan.approver))}
    <ol class="steps">${plan.steps.map((step, i) => `<li><span class="step-mark ${i < entry.completed ? 'done' : ''}">${i < entry.completed ? icon('check') : i + 1}</span>
      <span>${escape(step.title)}</span>${i === entry.completed && !readOnly ? action('case-step', 'Record · demo', f.id, 'class="primary"') : ''}</li>`).join('')}</ol>
    <p class="muted">${escape(plan.verification.criteria)}</p>
    ${readOnly ? '' : `<form data-form="decision" data-id="${attr(f.id)}"><label>Local decision<textarea name="decision" maxlength="1000" rows="2">${escape(entry.decision ?? '')}</textarea></label><button>Save decision</button></form>`}
    ${action('open-context', 'Changes & verification', 'changesVerification', 'class="link"')}`;
}
export function demoVerificationResult(entry, plan) {
  if (entry?.verification === 'passed') return `<p class="result verified">Demo verified · ${escape(plan.verification.passedSummary)}</p>`;
  if (entry?.verification === 'failed') return `<p class="result warning">Demo check failed · ${entry.snapshot?.[plan.verification.exposureKey] ?
    'the exposure is still present.' : 'expected access was lost.'} Finding remains open.</p>`;
  return '<p class="muted">Finding stays open until demo verification passes.</p>';
}

export function demoVerificationForm(findingId, formType = 'verify', selected = 'expected') {
  return `<form data-form="${attr(formType)}" data-id="${attr(findingId)}">
    <label>Fictional updated snapshot<select name="outcome" aria-label="Fictional updated snapshot">
      ${selectOption('expected', 'Expected access preserved', selected)}
      ${selectOption('unexpected', 'Expected access lost', selected)}
      ${selectOption('exposed', 'Exposure persists · Expected access preserved', selected)}</select></label>
    <button class="primary">Run demo verification</button></form>`;
}

function changes(env) {
  const { data, context, revision, readOnly, w } = env;
  const assetId = w.localFilters.assetEvents;
  const f = assetId ? undefined : selectedFinding(env);
  const plan = f && data.treatmentByFinding.get(f.id);
  const entry = f && revision.cases[f.id];
  if (f && !matchesScope(f, context)) return empty('Selected finding is not in current scope.');
  const events = [...data.events, ...revision.events].filter(e => matchesScope(e, context) &&
    (!f || e.findingId === f.id) && (!assetId || e.assetId === assetId))
    .sort((a, b) => b.at.localeCompare(a.at) || Number(b.id.startsWith('demo-')) - Number(a.id.startsWith('demo-')) ||
      b.id.localeCompare(a.id, 'en', { numeric: true }));
  const visible = w.localFilters.allEvents ? events : events.slice(0, 6);
  return `<div class="verification-content">${plan ? `<p class="muted">${escape(f.id)} · Fictional configuration snapshots</p>
    <div class="snapshot-pair"><div><h4>Before</h4>${configuration(data.assetById.get(f.assetId).configuration)}</div>
      <div><h4>${entry?.verification === 'failed' ? 'Candidate · failed check' : 'Current'}</h4>${entry?.snapshot ?
        configuration(entry.snapshot) : empty('Updated snapshot pending demo verification.')}</div></div>
    ${demoVerificationResult(entry, plan)}
    ${!readOnly && entry?.completed === plan.steps.length && entry.verification !== 'passed' ? demoVerificationForm(f.id) : ''}` : ''}
    ${section(assetId ? 'Synthetic events · ' + escape(data.assetById.get(assetId)?.name) : 'Synthetic event history')}${assetId ?
      action('clear-asset-events', 'Show workspace events', '', 'class="link"') : ''}${visible.map(e => pair(escape(e.id.startsWith('demo-') && e.kind === 'finding_resolved' ? 'Demo verification passed' : auditLabels[e.kind] ?? e.kind) + ` <small>${escape(e.findingId)}</small>`, `<small>${time(e.at)}</small>`)).join('') || empty('No synthetic events in this scope.')}
    ${events.length > 6 ? action('all-events', w.localFilters.allEvents ? 'Show recent' : 'Show all events', '', 'class="link"') : ''}</div>`;
}
const views = { overview, exposure, inventory, assetInspector: inspector, findingDetails, riskHistory: history,
  coverage: securityCoverage, attackPaths: paths, dependencies, ownership, remediation, changesVerification: changes };
