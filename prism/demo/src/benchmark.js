import { advanceCase, emptyRevision, openFindings, searchRecords, statusOf } from './data.js';
import { action, attr, escape, prism, selectOption } from './ui.js';
import { catalog, copy, initialContext, makeWindow, newWorkspace } from './workspace.js';
import { virtualRows, windowView } from './windows.js';
import { clarificationStorageKey, createHandoff, createOwnerRequest, createOwnerReply, handoffFileLimit, loadClarificationSession, readOwnerReply,
  recordClarificationReview, recordLaterObservation, saveClarificationSession } from './handoff.js';
import { conflictCheckResultMarkup, downloadHandoff, handoffForms, handoffSummaryMarkup, observationComparisonMarkup,
  openHandoffFile, ownerReplyMarkup, ownerReturnMarkup } from './handoff-view.js';
import { observationScenarios, runConflictCheck, sentObservation } from './handoff-observations.js';
import { mountHandoffStudy } from './handoff-study.js';

const tasks = [
  ['T1', 'Locate PR-1042 and identify its flagged asset, modeled dependency, evidence source and owner.'],
  ['T2', 'Compare payments-logs and payments-db and record the differences in configuration.'],
  ['T3', 'Start investigations for PR-1042 and PR-1038, then return to the original checkpoint.'],
  ['T5', 'Record the simulated plan for PR-1042 and confirm the separate demo verification result.']
];

export function mountBenchmark(mode) {
  if (new URLSearchParams(location.search).get('study') === 'handoff') {
    mountHandoffStudy(mode);
    return;
  }
  const store = 'prism-benchmark-v1';
  const records = [];
  try {
    const saved = JSON.parse(localStorage.getItem(store) ?? '[]');
    if (Array.isArray(saved)) records.push(...saved);
  } catch { /* In-memory logging remains available. */ }
  let running, previousView;
  const details = document.createElement('details');
  details.className = 'benchmark';
  details.innerHTML = `<summary>Benchmark</summary><div class="benchmark-panel"><h2>Local prototype benchmark</h2>
    <p>Action and time logging starts when you choose Start task. Results stay in this browser.</p>
    <a href="${mode === 'workspace' ? '/baseline' : '/demo'}">${mode === 'workspace' ? 'Open conventional baseline' : 'Open spatial workspace'}</a>
    <label>Task<select aria-label="Benchmark task">${tasks.map(([key, text]) => selectOption(key, key + ' · ' + text)).join('')}</select></label>
    <p class="benchmark-task"></p>
    <div class="inline"><button type="button" data-bench="start">Start task</button><button type="button" data-bench="reset-view">Reset scenario</button>
    <button type="button" data-bench="export">Export JSON</button>
    ${mode === 'workspace' ? '<button type="button" data-bench="return" hidden>Return to saved workspace</button>' : ''}</div>
    <div class="benchmark-session" hidden><p><output>0</output> actions recorded</p>
    <button type="button" data-bench="error">Record error</button>
    <label>Effort (1–7)<input aria-label="Perceived effort" type="number" min="1" max="7"></label>
    <label>Confidence (1–7)<input aria-label="Confidence" type="number" min="1" max="7"></label>
    <div class="inline"><button type="button" data-bench="success">Mark success</button><button type="button" data-bench="failed">Mark failed</button>
    <button type="button" data-bench="abandoned">Abandon</button></div></div><p role="status" class="benchmark-status"></p></div>`;
  document.body.append(details);
  const selection = details.querySelector('select');
  const question = details.querySelector('.benchmark-task');
  const session = details.querySelector('.benchmark-session');
  const outcome = details.querySelector('.benchmark-status');
  const updateTask = () => { question.textContent = tasks.find(([key]) => selection.value === key)[1]; };
  selection.onchange = updateTask;
  updateTask();
  function finish(status) {
    if (!running) return;
    const rating = label => {
      const value = details.querySelector(`input[aria-label="${label}"]`).valueAsNumber;
      return Number.isInteger(value) && value >= 1 && value <= 7 ? value : null;
    };
    records.push({ ...running, durationMs: Math.round(performance.now() - running.start),
      status, success: status === 'success', effort: rating('Perceived effort'), confidence: rating('Confidence') });
    try { localStorage.setItem(store, JSON.stringify(records)); } catch { /* Export still works. */ }
    previousView = undefined;
    running = undefined;
    session.hidden = true;
    selection.disabled = false;
    details.querySelector('[data-bench="start"]').disabled = false;
    details.querySelector('[data-bench="reset-view"]').disabled = false;
    const returnButton = details.querySelector('[data-bench="return"]');
    if (returnButton) returnButton.disabled = false;
    outcome.textContent = 'Trial recorded. Export the results for analysis.';
  }
  details.onclick = event => {
    const key = event.target.closest('button')?.dataset.bench;
    if (key === 'start' && !running) {
      resetScenario();
      running = { mode, task: selection.value, start: performance.now(), actions: 0, contextSwitches: 0, errors: 0, repeatedOperations: 0, operations: [] };
      selection.disabled = true;
      event.target.disabled = true;
      details.querySelector('[data-bench="reset-view"]').disabled = true;
      const returnButton = details.querySelector('[data-bench="return"]');
      if (returnButton) returnButton.disabled = true;
      session.hidden = false;
      session.querySelector('output').value = 0;
      outcome.textContent = 'Task logging active.';
    } else if (key === 'error' && running) {
      running.errors++;
      outcome.textContent = `${running.errors} ${running.errors === 1 ? 'error' : 'errors'} recorded.`;
    } else if (['success', 'failed', 'abandoned'].includes(key)) finish(key);
    else if (key === 'reset-view') {
      resetScenario();
      outcome.textContent = 'Fresh synthetic scenario opened.';
    } else if (key === 'return') {
      document.dispatchEvent(new Event('prism-benchmark-return'));
      event.target.hidden = true;
      outcome.textContent = 'Returned to your saved workspace.';
    } else if (key === 'export') {
      const blob = new Blob([JSON.stringify({ study: 'Prototype trials', records }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url;
      link.download = 'prism-benchmark.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
  };
  function resetScenario() {
    document.dispatchEvent(new Event('prism-benchmark-reset'));
    const returnButton = details.querySelector('[data-bench="return"]');
    if (returnButton) returnButton.hidden = false;
  }
  function count(event) {
    if (!running || details.contains(event.target)) return;
    const shortcut = event.type === 'keydown' && (event.ctrlKey || event.metaKey) && ['k', 'z', 'y'].includes(event.key.toLowerCase());
    const target = event.target.closest('button,select,input,textarea,a,tr[data-asset]');
    if (!target && !shortcut) return;
    if (event.type === 'click' && !target.matches('button,a,tr')) return;
    if (event.type === 'change' && !target.matches('select,input,textarea')) return;
    if (event.type === 'keydown' && !shortcut) return;
    const command = shortcut ? 'keyboard-' + event.key.toLowerCase() : target.dataset.action || target.dataset.filter || target.id || target.tagName;
    const signature = [command, target?.dataset.value, target?.closest('[data-type]')?.dataset.type].filter(Boolean).join(':');
    if (running.operations.some(op => op.command === signature)) running.repeatedOperations++;
    const view = signature.match(/(?:select|search|switch|service|compare)[^:]*(?::.*)?/)?.[0];
    if (view && view !== previousView) {
      running.contextSwitches++;
      previousView = view;
    }
    running.actions++;
    running.operations.push({ command: signature, elapsedMs: Math.round(performance.now() - running.start) });
    session.querySelector('output').value = running.actions;
  }
  document.addEventListener('click', count, true);
  document.addEventListener('change', count, true);
  document.addEventListener('keydown', count, true);
  document.addEventListener('prism-layout-gesture', () => {
    if (!running) return;
    running.actions++;
    running.operations.push({ command: 'layout gesture', elapsedMs: Math.round(performance.now() - running.start) });
    session.querySelector('output').value = running.actions;
  });
  window.addEventListener('pagehide', () => finish('abandoned'));
}

export function mountBaseline(app, data) {
  let type, context, revision, windows, checkpoint, comparison, preview, recordQuery, gapScope, notice;
  let filters = {};
  const roles = Object.keys(catalog);
  const role = (key, label, value) => action(key, escape(label), value);
  const reset = () => {
    type = 'exposure'; context = initialContext(); revision = copy(emptyRevision); windows = new Map();
    checkpoint = comparison = preview = gapScope = undefined;
    recordQuery = ''; notice = ''; filters = {};
  };
  reset();
  app.innerHTML = `<header class="topbar"><span class="brand">${prism}PRISM</span><span class="context-tag">Synthetic data</span>
    <span class="muted">Conventional benchmark baseline</span><div class="spacer"></div>
    <button id="baseline-handoff" type="button">Investigation handoff</button><a href="/demo">Open spatial workspace</a></header>
    <div class="baseline"><aside id="baseline-nav"></aside><section id="baseline-detail"></section></div>`;
  const nav = document.querySelector('#baseline-nav'), detail = document.querySelector('#baseline-detail');
  const update = () => {
    const w = windows.get(type) ?? makeWindow(type, 0, 0);
    windows.set(type, w);
    w.w = 760;
    w.localFilters = { ...w.localFilters, ...filters[type] };
    nav.innerHTML = `<label>Service context<select id="baseline-service" ${preview ? 'disabled' : ''}>${selectOption('', 'All services', context.serviceIds[0] ?? '')}
      ${data.services.map(service => selectOption(service.id, service.name, context.serviceIds[0])).join('')}</select></label>
      <label>Go to view<select id="baseline-view">${roles.map(key => selectOption(key, catalog[key].title, type)).join('')}</select></label>
      <label>Search assets and findings<input id="baseline-query" type="search" value="${attr(recordQuery)}"></label><div id="baseline-records"></div>
      <div class="inline controls">${role('save-checkpoint', 'Save checkpoint')}${checkpoint ? role('read-checkpoint', 'Preview checkpoint') : ''}</div>`;
    records();
    const view = windowView({ w, data, context: gapScope ?? context, revision, level: 3, baseline: true, readOnly: Boolean(preview) });
    detail.innerHTML = `<h1>${catalog[type].title}</h1>${notice ? `<p class="result warning">${escape(notice)}</p>` : ''}
      ${preview ? '<p>Read-only checkpoint</p>' + role('return-checkpoint', 'Return to current') + role('restore-checkpoint', 'Restore view') : ''}${view.html ?? view}
      ${type === 'assetInspector' && comparison ? '<h2>Independent comparison</h2>' +
        (windowView({ w, data, context: comparison, revision, level: 3, readOnly: true }).html ?? windowView({ w, data, context: comparison, revision, level: 3, readOnly: true })) : ''}`;
    if (preview) for (const control of detail.querySelectorAll('button,select,input,textarea')) {
      if (!['return-checkpoint', 'restore-checkpoint'].includes(control.dataset.action)) control.disabled = true;
    }
    const container = detail.querySelector('.virtual');
    if (container) {
      const render = () => { container.querySelector('tbody').innerHTML = virtualRows(view.virtual, container.scrollTop, container.clientHeight); };
      container.addEventListener('scroll', render);
      render();
    }
  };
  function records() {
    const target = document.querySelector('#baseline-records');
    const findings = recordQuery ? searchRecords(data.findingSearch, recordQuery) : openFindings(data, context, revision);
    const assets = recordQuery ? searchRecords(data.assetSearch, recordQuery) : [];
    target.innerHTML = `<h3>Findings <small>${findings.length}</small></h3>${findings.slice(0, 24).map(f => role('select-finding', f.id + ' · ' + f.title, f.id)).join('')}
      ${assets.length ? `<h3>Assets <small>${assets.length}</small></h3>` + assets.slice(0, 24).map(a => role('select-asset', a.name, a.id)).join('') : ''}
      ${findings.length > 24 || assets.length > 24 ? '<p class="muted">Refine the query for more specific results.</p>' : ''}`;
  }
  function go(key) { if (catalog[key]) { gapScope = undefined; type = key; } }
  function chooseAsset(key) {
    const asset = data.assetById.get(key);
    if (!asset) return;
    context.assetId = key;
    context.serviceIds = [asset.serviceId];
    go('assetInspector');
  }
  function changeFilter(key, value) { filters[type] = { ...filters[type], [key]: value }; }
  app.oninput = event => {
    if (event.target.id === 'baseline-query') {
      recordQuery = event.target.value;
      records();
    }
    if (event.target.dataset.filter === 'query' && !preview) {
      const input = event.target, cursor = input.selectionStart;
      changeFilter('query', input.value);
      update();
      const next = app.querySelector('[data-filter="query"]');
      next?.focus();
      if (cursor != null) next?.setSelectionRange(cursor, cursor);
    }
  };
  app.onchange = event => {
    const { id, value, dataset } = event.target;
    if (id === 'baseline-service' && !preview) context.serviceIds = value ? [value] : [];
    if (id === 'baseline-view') go(value);
    if (dataset.filter && !preview) changeFilter(dataset.filter, value);
    if (id !== 'baseline-query') update();
  };
  app.onclick = event => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action: key, value } = button.dataset;
    notice = '';
    if (preview && !['return-checkpoint', 'restore-checkpoint'].includes(key)) return;
    switch (key) {
      case 'select-finding': {
        const finding = data.findingById.get(value);
        if (!finding) return;
        context = { ...context, findingId: value, assetId: finding.assetId, serviceIds: [finding.serviceId] };
        go('findingDetails'); break;
      }
      case 'open-asset':
      case 'select-asset': chooseAsset(value); break;
      case 'service': context.serviceIds = [value]; break;
      case 'open-context':
      case 'asset-context-open': go(value); break;
      case 'asset-menu': chooseAsset(value); break;
      case 'compare':
        comparison = { ...copy(context), assetId: value, serviceIds: [data.assetById.get(value).serviceId] };
        notice = 'Asset saved for independent comparison. Choose the second asset from the list.';
        break;
      case 'lens-finding': go('attackPaths'); break;
      case 'inspector-tab': changeFilter('tab', value); break;
      case 'exposure-toggle': changeFilter('list', !filters[type]?.list); break;
      case 'exposure-critical': changeFilter('list', true); changeFilter('severity', 'Critical'); break;
      case 'sort': {
        const descending = filters[type]?.sort === value && !filters[type]?.descending;
        changeFilter('sort', value); changeFilter('descending', descending); break;
      }
      case 'gap-list': go('inventory'); gapScope = copy(context); changeFilter('gap', true); break;
      case 'clear-gap': changeFilter('gap', false); break;
      case 'coverage-breakdown': changeFilter('breakdown', !filters[type]?.breakdown); break;
      case 'expand-dependencies': changeFilter('expanded', !filters[type]?.expanded); break;
      case 'all-events': changeFilter('allEvents', !filters[type]?.allEvents); break;
      case 'case-step': revision = advanceCase(data, revision, value, 'step'); break;
      case 'table-options': {
        const column = document.createElement('select');
        column.ariaLabel = 'Additional inventory column';
        column.innerHTML = [['', 'Automatic'], ['region', 'Region'], ['provider', 'Provider'], ['observedAt', 'Observed time']]
          .map(([key, label]) => selectOption(key, label, filters[type]?.extra ?? '')).join('');
        column.onchange = () => { changeFilter('extra', column.value); update(); };
        button.replaceWith(column);
        column.focus();
        return;
      }
      case 'save-checkpoint':
        checkpoint = { type, context: copy(context), revision: copy(revision), filters: copy(filters), createdAt: new Date().toISOString() };
        notice = 'Current baseline view saved.'; break;
      case 'read-checkpoint':
        preview = { type, context: copy(context), revision, filters };
        ({ type, context, revision, filters } = copy(checkpoint));
        break;
      case 'return-checkpoint': ({ type, context, revision, filters } = preview); preview = undefined; break;
      case 'restore-checkpoint': revision = preview.revision; preview = undefined; break;
      default: return;
    }
    update();
  };
  app.onsubmit = event => {
    event.preventDefault();
    if (preview) return;
    const form = new FormData(event.target);
    const { form: key, id } = event.target.dataset;
    if (key === 'decision') revision = advanceCase(data, revision, id, 'decision', form.get('decision'));
    if (key === 'verify') revision = advanceCase(data, revision, id, 'verify', form.get('outcome'));
    update();
  };
  document.addEventListener('prism-benchmark-reset', () => { reset(); update(); });
  mountBaselineHandoff(data, () => {
    const workspace = newWorkspace('Conventional investigation', 'empty');
    Object.assign(workspace, { context, camera: { x: 0, y: 0, scale: 1 } });
    const active = makeWindow(type, 0, 0);
    active.localFilters = windows.get(type)?.localFilters ?? {};
    workspace.windows.push(active);
    workspace.activeWindowId = active.id;
    if (comparison) {
      const pin = makeWindow('assetInspector', active.w + 24, 0, 1);
      Object.assign(pin, { contextMode: 'pinned', pinned: comparison, localFilters: filters.assetInspector ?? {} });
      workspace.windows.push(pin);
    }
    const checkpoints = checkpoint ? [{ label: 'Saved checkpoint', note: '', createdAt: checkpoint.createdAt,
      workspace: { context: checkpoint.context } }] : [];
    return { findingId: context.findingId, workspace, revision, checkpoints };
  });
  update();
  mountBenchmark('baseline');
}

function mountBaselineHandoff(data, capture) {
  const dialog = document.querySelector('#dialog');
  const trigger = document.querySelector('#baseline-handoff');
  const inStudy = new URLSearchParams(location.search).get('study') === 'handoff';
  const activeKey = 'baseline-active-clarification';
  const baselineKey = `baseline-${clarificationStorageKey}`;
  const storage = {
    getItem(key) {
      const requestId = sessionStorage.getItem(activeKey) ?? localStorage.getItem(activeKey);
      return localStorage.getItem(requestId ? `baseline-${key}-${requestId}` : `baseline-${key}`);
    },
    setItem(key, value) {
      const record = JSON.parse(value);
      const requestId = record.request.requestId;
      const recordKey = `baseline-${key}-${requestId}`;
      const previous = JSON.parse(localStorage.getItem(recordKey));
      const sameDecision = previous && ['reply', 'clarification', 'events', 'lateObservationId']
        .every(field => JSON.stringify(record[field]) === JSON.stringify(previous[field]));
      record.updatedAt = (sameDecision && previous.updatedAt) || new Date().toISOString();
      localStorage.setItem(recordKey, JSON.stringify(record));
      sessionStorage.setItem(activeKey, requestId);
      localStorage.setItem(activeKey, requestId);
    }
  };
  const saved = inStudy ? {} : loadClarificationSession(storage, data);
  let sent, investigation = saved.active ? { ...saved.preview, spatial: false } : undefined;
  function savedInvestigations() {
    if (inStudy) return [];
    try {
      const keys = Object.keys(localStorage).filter(key => key === baselineKey || key.startsWith(baselineKey + '-'));
      const records = keys.map(key => ({ key, ...loadClarificationSession({ getItem: () => localStorage.getItem(key) }, data) }))
        .filter(record => record.preview);
      return [...new Map(records.map(record => [record.preview.outgoingRequest.requestId, record])).values()]
        .sort((a, b) => (b.updatedAt ?? b.preview.handoff.exportedAt).localeCompare(a.updatedAt ?? a.preview.handoff.exportedAt));
    } catch { return []; }
  }
  function show(title, content) {
    dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${escape(title)}</h2></div><div class="dialog-body">${content}<p role="status" data-baseline-handoff-status></p></div>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[autofocus]')?.focus({ preventScroll: true });
  }
  function summary() {
    const { handoff, observationScenario, conflictCheck } = investigation;
    const title = handoff.ownerRequest ? 'Owner clarification request · Simulation' : 'Read-only investigation handoff';
    show(title, handoffSummaryMarkup(data, handoff, false, inStudy ? undefined : observationScenario ?? 'none', conflictCheck, investigation));
  }
  function save(active = true) {
    if (inStudy || !investigation?.clarification) return;
    if (!saveClarificationSession(storage, data, investigation, active)) {
      dialog.querySelector('[data-baseline-handoff-status]').textContent = 'Clarification could not be saved. Changes are in memory.';
    }
  }
  function renderReply(focus) {
    dialog.querySelector('[data-owner-reply]').innerHTML = ownerReplyMarkup(data, investigation.handoff, investigation);
    dialog.querySelector('[data-handoff-finding-status]').textContent = statusOf(investigation.handoff.finding, investigation.revision);
    dialog.querySelector(focus)?.focus();
  }
  trigger.onclick = () => {
    sent = capture();
    const records = savedInvestigations();
    const list = records.length ? `<section class="saved-investigations" aria-label="Saved investigations"><h3>Saved investigations</h3>
      <ul>${records.map(({ key, preview: { handoff, label, outgoingRequest } }) =>
        `<li>${action('open-saved-investigation', 'Resume saved ' + escape(label), key)}
        <small>${escape(handoff.finding.title)} · Request ${escape(outgoingRequest.requestId.slice(0, 8))}</small></li>`).join('')}</ul></section>` : '';
    show('Investigation handoff', list + handoffForms(data.findingById.get(sent.findingId), !inStudy) +
      action('return-current', 'Close handoff'));
  };
  dialog.addEventListener('close', () => { save(false); sent = investigation = undefined; trigger.focus(); });
  dialog.addEventListener('change', event => {
    if (event.target.matches('[data-observation-scenario]')) {
      const scenario = event.target.value;
      if (!Object.hasOwn(observationScenarios, scenario)) return;
      investigation.observationScenario = scenario;
      dialog.querySelector('[data-observation-comparison]').innerHTML =
        observationComparisonMarkup(sentObservation(investigation.handoff), scenario, investigation.conflictCheck);
    } else if (event.target.matches('[data-conflict-check-scenario]')) {
      investigation.conflictCheck = { scenario: event.target.value };
      dialog.querySelector('[data-conflict-check-result]').replaceChildren();
    }
  });
  dialog.onsubmit = async event => {
    const form = event.target;
    const type = form.dataset.form;
    if (!type) return;
    event.preventDefault();
    const fields = new FormData(form);
    const message = form.querySelector('[data-handoff-error],[data-reply-error],[data-reply-message],[data-clarification-error]') ??
      dialog.querySelector('[data-baseline-handoff-status]');
    if (message) message.textContent = '';
    try {
      if (type === 'export-handoff') {
        downloadHandoff(createHandoff(data, { ...sent, nextStep: fields.get('nextStep') }));
        dialog.close();
      } else if (type === 'import-handoff') {
        const handoff = await openHandoffFile(fields.get('file'), data, !inStudy);
        const asInvestigator = event.submitter?.value === 'investigator';
        if (asInvestigator && !handoff.ownerRequest?.requestId) throw new Error('Choose the exported owner request for this clarification.');
        if (!dialog.open || !form.isConnected) return;
        investigation = { handoff, workspace: handoff.workspace, revision: handoff.revision, spatial: false,
          outgoingRequest: asInvestigator ? handoff.ownerRequest : undefined };
        summary();
      } else if (type === 'conflict-check' && investigation.observationScenario === 'conflict') {
        const scenario = fields.get('scenario');
        const result = runConflictCheck(sentObservation(investigation.handoff), scenario);
        investigation.conflictCheck = { scenario, result };
        dialog.querySelector('[data-conflict-check-result]').innerHTML = conflictCheckResultMarkup(result, true);
      } else if (type === 'export-owner-reply' && investigation.handoff.ownerRequest && !investigation.outgoingRequest) {
        const { handoff } = investigation;
        const reply = createOwnerReply(data, handoff.finding, handoff.ownerRequest.requestId,
          { ...Object.fromEntries(fields), observedAt: `${fields.get('observedAt')}:00.000Z` });
        downloadHandoff(reply, `PRISM-${handoff.finding.id}-owner-reply.json`);
      } else if (type === 'import-owner-reply' && investigation.outgoingRequest) {
        const current = investigation;
        const file = fields.get('file');
        if (!file?.size || file.size > handoffFileLimit) throw new Error('Choose a nonempty PRISM owner reply JSON file under 768 KB.');
        const reply = readOwnerReply(await file.text(), data, current.handoff.finding, current.outgoingRequest.requestId);
        if (investigation !== current || !form.isConnected) return;
        if (current.ownerReply) {
          message.textContent = current.ownerReply.replyId === reply.replyId ? 'This reply is already attached.' : 'This request already has an attached reply.';
          return;
        }
        current.ownerReply = reply;
        dialog.querySelector('[data-owner-reply-import]').open = false;
        renderReply('[data-owner-reply-heading]');
        dialog.scrollTop = 0;
      } else if (type === 'record-later-evidence') {
        if (!recordLaterObservation(investigation)) return;
        save();
        renderReply('[data-clarification-focus]');
      } else if (type === 'review-clarification') {
        if (!recordClarificationReview(investigation, event.submitter?.value, fields.get('missing'))) return;
        save();
        renderReply('[data-clarification-focus]');
      } else if (['clarification-treatment', 'clarification-verify'].includes(type) && investigation.clarification?.completed) {
        const next = advanceCase(data, investigation.revision, investigation.handoff.finding.id,
          type === 'clarification-treatment' ? 'step' : 'verify', fields.get('outcome'));
        if (next === investigation.revision) return;
        investigation.revision = next;
        save();
        renderReply('[data-clarification-focus]');
      }
    } catch (failure) { if (message) message.textContent = failure.message; }
  };
  dialog.onclick = event => {
    const control = event.target.closest('button[data-action]');
    const command = control?.dataset.action;
    if (command === 'return-current') {
      save(false);
      sent = investigation = undefined;
      dialog.close();
      return;
    }
    if (command === 'handoff-summary') return summary();
    if (command === 'open-saved-investigation') {
      const record = savedInvestigations().find(item => item.key === control.dataset.value);
      if (!record) return;
      investigation = { ...record.preview, spatial: false };
      summary();
      save();
      return;
    }
    if (command === 'export-owner-request' && investigation?.conflictCheck?.result?.agrees === false) {
      try {
        const { handoff, workspace, conflictCheck, outgoingRequest } = investigation;
        const request = outgoingRequest ?? createOwnerRequest(data, handoff, workspace, conflictCheck.scenario);
        downloadHandoff(request, `PRISM-${handoff.finding.id}-owner-request.json`);
        if (!outgoingRequest) {
          investigation.outgoingRequest = request;
          dialog.querySelector('[data-owner-return]').innerHTML = ownerReturnMarkup(data, handoff, investigation);
        }
      } catch (error) { dialog.querySelector('[data-baseline-handoff-status]').textContent = error.message; }
      return;
    }
    if (command !== 'handoff-saved-view' || !investigation) return;
    const { workspace, revision, handoff: { finding } } = investigation;
    const items = [makeWindow('findingDetails', 0, 0), ...workspace.windows.filter(w => w.contextMode === 'pinned')];
    const context = { ...workspace.context, findingId: finding.id, assetId: finding.assetId, serviceIds: [finding.serviceId] };
    const records = items.map(w => {
      const view = windowView({ w, data, context: w.pinned ?? context, revision: w.snapshot?.revision ?? revision,
        level: 3, baseline: true, readOnly: true });
      return `<section class="evidence"><h3>${escape(catalog[w.type].title)}</h3>${view.html ?? view}</section>`;
    }).join('');
    show('Read-only saved investigation', `<div data-read-only-records>${records}</div>
      <div class="inline controls">${action('handoff-summary', 'Handoff summary')}${action('return-current', 'Close handoff')}</div>`);
    for (const control of dialog.querySelectorAll('[data-read-only-records] :is(button,select,input,textarea)')) control.disabled = true;
  };
  if (investigation) summary();
}
