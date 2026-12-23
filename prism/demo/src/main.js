import { advanceCase, coverage, emptyRevision, matchesScope, normalize, number, openFindings, searchRecords, statusOf, time, visibleAssets } from './data.js';
import { action, attr, badge, empty, escape, icon, mini, pair, prism, selectOption } from './ui.js';
import { applyLayout, baseContext, bounds, catalog, compatible, copy, effectiveContext,
  frameCamera, id, layoutState, loadState, makeWindow, nearby, newWorkspace, saveState } from './workspace.js';
import { virtualRows, windowView } from './windows.js';
import { connectCanvas } from './canvas.js';
import { mountBaseline, mountBenchmark } from './benchmark.js';
import { createHandoff, createOwnerReply, createOwnerRequest, handoffFileLimit, investigationQueueSummary, loadClarificationSession,
  readOwnerReply, readOwnerRequest, recordClarificationReview, recordLaterObservation, saveClarificationSession } from './handoff.js';
import * as serverExchange from './demo-exchange.js';
import { createPortfolioExchange, portfolioDemo, portfolioStateKey, portfolioWorkspace } from './portfolio-session.js';
import { conflictCheckResultMarkup, demoInboxMarkup, demoNextLabel, downloadHandoff, handoffForms, handoffSummaryMarkup, investigationQueueMarkup, investigationUpdateMarkup,
  liveOwnerThreadMarkup, observationComparisonMarkup, openHandoffFile, ownerReplyMarkup, ownerReturnMarkup } from './handoff-view.js';
import { conflictCheckScenarios, observationScenarios, ownerEvidenceOptions, runConflictCheck, sentObservation,
  supportsClarification } from './handoff-observations.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const menu = document.querySelector('#menu');
const notice = document.querySelector('#notice');

try {
  const response = await fetch(new URL('../data/fixture.json', import.meta.url));
  if (!response.ok) throw new Error('Fixture unavailable');
  const data = normalize(await response.json());
  if (location.pathname === '/baseline') mountBaseline(app, data);
  else run(data);
} catch (error) {
  console.error(error);
  app.innerHTML = '<p class="loading" role="alert">The local synthetic fixture could not be loaded. <button type="button" id="retry">Retry</button></p>';
  app.querySelector('#retry').onclick = () => location.reload();
}

function run(data) {
  document.body.classList.toggle('portfolio-demo', portfolioDemo);
  const store = portfolioDemo ? sessionStorage : localStorage;
  const prefix = portfolioDemo ? portfolioStateKey : '';
  const storage = { getItem: key => store.getItem(prefix + key), setItem: (key, value) => store.setItem(prefix + key, value) };
  const { state, error } = loadState(storage, portfolioDemo ? () => portfolioWorkspace(data) : undefined);
  const { actOnDemoRequest, listDemoRequests, loadInvestigationQueue, openDemoRequest, saveDemoView, sendDemoReply,
    sendDemoRequest, watchDemoCase } = portfolioDemo ? createPortfolioExchange(data) : serverExchange;
  const inHandoffStudy = !portfolioDemo && new URLSearchParams(location.search).get('study') === 'handoff';
  const demoSessionKey = 'prism-active-demo-request';
  let savedClarification = inHandoffStudy ? {} : loadClarificationSession(storage, data);
  let clarificationStorageError = '';
  let storageError = error ?? '';
  let preview = savedClarification.active ? savedClarification.preview : undefined;
  let trialState, pan = false, menuOrigin, dialogOrigin, promptMode, contextPoint;
  let watchedRequest, stopReplyWatch, preparedQueueCase;
  const history = new Map();
  const scrollMemory = new Map();
  let mountedScrollMemory = scrollMemory;
  const virtual = new Map();
  const currentState = () => trialState ?? state;
  const active = () => currentState().workspaces.find(w => w.id === currentState().active);
  const workspace = () => preview?.workspace ?? active();
  const revision = () => preview?.revision ?? currentState().revision;
  const trail = () => currentState().checkpoints.filter(item => item.workspace.id === currentState().active);
  const lens = () => data.findingById.get(workspace().lens?.findingId);
  const historyFor = () => {
    if (!history.has(currentState().active)) history.set(currentState().active, { undo: [], redo: [] });
    return history.get(currentState().active);
  };
  const serviceLabel = context => context.serviceIds.map(id => data.serviceById.get(id)?.name ?? id).join(', ') || 'All services';
  const comparisonPeer = w => w.type === 'assetInspector' ? workspace().windows.findLast(peer =>
    !peer.hidden && peer.id !== w.id && ((w.contextMode === 'pinned' && peer.id === w.comparisonFor) ||
      (peer.contextMode === 'pinned' && peer.comparisonFor === w.id))) : undefined;
  const comparisonPin = (w, peer) => peer && comparisonPeer(peer)?.id === w.id ?
    (peer.comparisonFor === w.id ? peer : w) : undefined;

  app.innerHTML = `<header class="topbar">
    <span class="brand">${prism}PRISM</span><span class="divider"></span>
    ${action('workspaces', '<span class="muted workspace-kicker">Workspace</span><span id="workspace-name"></span>' + icon('chevron'), '', 'class="workspace-switch" aria-label="My workspaces"')}
    <span class="context-tag synthetic">Synthetic data</span>
    <div id="top-context"></div><div class="spacer"></div>
    <div class="top-actions">
      ${portfolioDemo ? action('investigation-queue', 'Investigation queue') + action('reset-portfolio', 'Reset demo', '', 'class="ghost"') : ''}
      ${action('lens', icon('lens') + '<span>Impact Lens</span>', '', 'id="lens-button" class="ghost" aria-pressed="false"')}
      ${action('search', icon('search') + '<span>Search</span><kbd>⌘ K</kbd>', '', 'class="ghost search-trigger"')}
      ${action('catalog', icon('plus') + '<span>Add window</span>', '', 'class="primary add-trigger"')}
    </div></header>
    <div id="canvas" class="canvas" tabindex="0" aria-label="PRISM floating workspace">
      <div id="world" class="world"></div>
      <aside class="rail" aria-label="Workspace tools">
        ${mini('pointer', 'cursor', 'Select windows', '', 'id="pointer-button" aria-pressed="true"')}
        ${mini('pan', 'hand', 'Pan canvas', '', 'id="pan-button" aria-pressed="false"')}
        ${mini('investigate', 'search', 'Open investigation')}
        <hr>
        ${mini('groups', 'layers', 'Context groups')}
        ${mini('quick-checkpoint', 'bookmark', 'Save checkpoint')}
        ${mini('restore-latest-checkpoint', 'undo', 'Restore latest checkpoint', '', 'disabled')}
        ${mini('trail', 'history', 'Investigation Trail')}
        ${mini('handoff', 'file', 'Investigation handoff')}
        ${inHandoffStudy || portfolioDemo ? '' : mini('investigation-queue', 'list', 'Investigation queue')}
      </aside>
      <div id="lens-bar" class="lens-bar" hidden></div><div id="preview-bar" class="preview-bar" hidden></div>
      <aside id="investigation-update" class="investigation-update" aria-label="Investigation update" hidden></aside>
      <div class="canvas-caption"><span>As of ${escape(time(data.asOf))}</span><span id="storage-status"></span></div>
      <nav class="dock" aria-label="Camera and layout">
        ${mini('undo', 'undo', 'Undo layout', '', 'id="undo"')}
        ${mini('redo', 'redo', 'Redo layout', '', 'id="redo"')}
        <i class="divider"></i>
        ${mini('zoom-out', 'minus', 'Zoom out')}
        ${action('zoom-reset', '100%', '', 'id="zoom" class="ghost" aria-label="Reset zoom to 100%"')}
        ${mini('zoom-in', 'plus', 'Zoom in')}
        <i class="divider"></i>
        ${action('fit', icon('expand') + '<span>Fit</span>', '', 'class="ghost" aria-label="Fit all windows"')}
        ${action('zones', '<span>Zones</span>', '', 'id="zones" class="ghost" aria-pressed="false"')}
        ${mini('focus-active', 'box', 'Focus selected window', '', 'id="focus-active"')}
      </nav>
      <button id="minimap" class="minimap" aria-label="Workspace map. Activate to fit all windows." type="button"></button>
    </div>`;
  const viewport = document.querySelector('#canvas');
  const world = document.querySelector('#world');
  const map = document.querySelector('#minimap');
  const toast = message => {
    notice.textContent = message;
    notice.classList.add('visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => notice.classList.remove('visible'), 2800);
  };
  function persistClarification(resumeOnOpen) {
    if (preview?.liveRequest && preview.outgoingDemoId) {
      if (!resumeOnOpen) rememberDemoRequest();
      persistDemoView(preview);
      return;
    }
    if (inHandoffStudy || trialState || !preview?.clarification) return;
    const ok = saveClarificationSession(storage, data, preview, resumeOnOpen);
    clarificationStorageError = ok ? '' : 'Clarification could not be saved. Changes are in memory.';
    const status = document.querySelector('#storage-status');
    status.textContent = clarificationStorageError || 'Clarification saved locally';
    status.classList.toggle('warning-text', !ok);
    if (!resumeOnOpen && ok) savedClarification = loadClarificationSession(storage, data);
  }
  const persist = () => {
    if (trialState) return;
    if (preview) return persistClarification(true);
    const ok = saveState(storage, state);
    if (!ok) storageError = 'Local storage unavailable. Changes are in memory.';
    else if (!error || storageError.startsWith('Local storage')) storageError = '';
    const status = document.querySelector('#storage-status');
    status.textContent = storageError || 'Saved locally';
    status.classList.toggle('warning-text', Boolean(storageError));
  };
  const embeddedPortfolio = portfolioDemo && window.parent !== window && document.referrer &&
    new URL(document.referrer).origin === location.origin;
  const engine = connectCanvas({ viewport, world, map, workspace, render: renderWindows, refreshMap: renderMap, persist,
    layout, canEdit: () => !preview, isPan: () => pan, activate,
    scrollPage: embeddedPortfolio ? distance => window.parent.scrollBy(0, distance) : undefined });
  const refresh = () => {
    renderChrome();
    engine.refresh(true);
    syncReplyWatch();
  };

  function layout(change) {
    if (preview) return;
    const ws = workspace();
    const log = historyFor();
    const before = layoutState(ws);
    change();
    const after = layoutState(ws);
    if (JSON.stringify(before) !== JSON.stringify(after)) {
      log.undo.push(before);
      if (log.undo.length > 100) log.undo.shift();
      log.redo = [];
    }
    refresh();
    persist();
  }
  function undo(direction) {
    if (preview) return;
    const ws = workspace(), log = historyFor();
    const prior = log[direction].pop();
    if (!prior) return;
    log[direction === 'undo' ? 'redo' : 'undo'].push(layoutState(ws));
    applyLayout(ws, prior);
    refresh();
    persist();
  }
  function setCameraIfNeeded() {
    const ws = workspace();
    ws.camera ??= frameCamera(bounds(ws.windows), viewport.clientWidth, viewport.clientHeight);
  }
  function zoneGroups() {
    const ws = workspace();
    if (!ws.zones && engine.level() > 0) return [];
    const groups = Map.groupBy(ws.windows.filter(w => !w.hidden), w => ws.zoneIds[w.id] ?? (ws.zones ? 'Free canvas' : catalog[w.type].zone));
    return [...groups].map(([name, members]) => ({ name, members, box: bounds(members) }));
  }
  function renderMap() {
    const ws = workspace();
    const camera = ws.camera;
    if (!camera) return;
    const full = bounds(ws.windows);
    const view = { x: -camera.x / camera.scale, y: -camera.y / camera.scale,
      w: viewport.clientWidth / camera.scale, h: viewport.clientHeight / camera.scale };
    const frame = bounds([{ ...full }, { ...view }]);
    const edge = Math.max(frame.w, frame.h) * .03;
    map.innerHTML = `<span>Workspace map</span><svg viewBox="${frame.x - edge} ${frame.y - edge} ${frame.w + edge * 2} ${frame.h + edge * 2}" aria-hidden="true" preserveAspectRatio="none">
      ${ws.windows.filter(w => !w.hidden).map(w => `<rect class="${w.id === ws.activeWindowId ? 'map-active' : 'map-window'}" x="${w.x}" y="${w.y}" width="${w.w}" height="${w.h}" rx="7" />`).join('')}
      <rect class="map-viewport" x="${view.x}" y="${view.y}" width="${view.w}" height="${view.h}" vector-effect="non-scaling-stroke"/>
    </svg>`;
  }
  function renderChrome() {
    const ws = workspace();
    document.querySelector('#workspace-name').textContent = ws.name;
    document.querySelector('#top-context').innerHTML = `<label class="shared-picker"><span class="muted">Shared context</span>
      <select aria-label="Shared service context" id="shared-service" ${ws.lens || preview ? 'disabled' : ''}>
      ${selectOption('', 'All services', ws.context.serviceIds[0] ?? '')}
      ${data.services.map(s => selectOption(s.id, s.name, ws.context.serviceIds[0])).join('')}</select></label>`;
    const finding = lens();
    const lensBar = document.querySelector('#lens-bar');
    const previewBar = document.querySelector('#preview-bar');
    lensBar.hidden = !finding || Boolean(preview);
    if (finding) lensBar.innerHTML = `<div class="inline">${icon('lens')}<strong>Impact Lens</strong>
      <select id="lens-select" aria-label="Impact Lens finding">${data.findings.filter(f => statusOf(f, revision()) === 'open' || f.id === finding.id)
        .map(f => selectOption(f.id, f.id + ' · ' + f.title, finding.id)).join('')}</select>
      ${action('inspect-lens', 'Inspect')}${mini('lens', 'close', 'Exit Impact Lens')}</div>
      <div class="lens-legend"><span class="${finding.severity === 'Critical' ? 'critical-text' : ''}">Flagged asset</span><span>Modeled dependency</span>
      <span>Same service context</span><span>Other / unknown</span><small>Saved scope · ${escape(serviceLabel(ws.lens.previousContext))}</small></div>`;
    previewBar.hidden = !preview;
    if (preview) previewBar.innerHTML = preview.handoff ?
      `<span><strong>${preview.handoff.ownerRequest ? 'Owner request · Simulation' : 'Read-only handoff'}</strong> · ${escape(preview.label)}</span>
      <span role="status" class="context-tag" data-canvas-reply-status>${escape(canvasReplyStatus(preview))}</span>
      ${preview.liveRequest ? action('demo-inbox', 'Owner requests') : ''}
      ${action('handoff-summary', preview.handoff.ownerRequest ? 'Owner request' : 'Handoff summary')}${action('handoff-saved-view', 'Reset to saved view')}${action('return-current', 'Close handoff')}` :
      `<span><strong>Read-only checkpoint</strong> · ${escape(preview.label)} · ${escape(preview.revision.id)}</span>
      ${action('return-current', 'Return to current')}${action('restore-checkpoint', 'Restore view', '', 'class="primary"')}`;
    document.querySelector('#lens-button').setAttribute('aria-pressed', String(Boolean(finding)));
    document.querySelector('#lens-button').disabled = Boolean(preview);
    for (const button of app.querySelectorAll('.add-trigger,.search-trigger,[data-action="investigate"],[data-action="groups"],[data-action="quick-checkpoint"]')) {
      button.disabled = Boolean(preview);
    }
    document.querySelector('[data-action="handoff"]').disabled = Boolean(preview && !preview.handoff);
    renderInvestigationUpdate();
    updateCheckpointButton();
    document.querySelector('#zones').setAttribute('aria-pressed', String(ws.zones));
    document.querySelector('#zones').disabled = Boolean(preview);
    document.querySelector('#undo').disabled = Boolean(preview) || !historyFor().undo.length;
    document.querySelector('#redo').disabled = Boolean(preview) || !historyFor().redo.length;
    document.querySelector('#focus-active').disabled = !ws.windows.some(w => !w.hidden && w.id === ws.activeWindowId);
    const storageStatus = document.querySelector('#storage-status');
    storageStatus.textContent = preview?.liveRequest ? 'Local investigation · Simulation' :
      preview?.clarification ? clarificationStorageError || 'Clarification saved locally' :
      preview?.handoff ? 'Imported copy · read only' :
      trialState ? 'Temporary benchmark scenario' : storageError || 'Saved locally';
    storageStatus.classList.toggle('warning-text', Boolean(preview?.clarification && clarificationStorageError));
    viewport.classList.toggle('pan-mode', pan);
    document.querySelector('#pan-button').setAttribute('aria-pressed', String(pan));
    document.querySelector('#pointer-button').setAttribute('aria-pressed', String(!pan));
  }

  function renderWindows() {
    const ws = workspace(), finding = lens(), level = engine.level();
    const remembered = document.activeElement?.closest('.window') ? {
      id: document.activeElement.closest('.window').dataset.window,
      action: document.activeElement.dataset.action, value: document.activeElement.dataset.value,
      filter: document.activeElement.dataset.filter, cursor: document.activeElement.selectionStart
    } : null;
    for (const el of world.querySelectorAll('.window')) {
      mountedScrollMemory.set(el.dataset.window, [el.querySelector('.window-content').scrollTop, el.querySelector('.virtual')?.scrollTop ?? 0]);
    }
    mountedScrollMemory = preview?.handoff ? preview.scroll : scrollMemory;
    virtual.clear();
    world.dataset.level = level;
    world.classList.toggle('lens-active', Boolean(finding));
    const groups = zoneGroups();
    const zoneCards = [];
    const zones = groups.map(({ name, box, members }) => {
      if (level > 0 && name === 'Free canvas') return '';
      const title = `<div class="zone-title"><span>${escape(name)}</span>${mini('focus-zone', 'expand', 'Focus ' + name, name)}</div>`;
      if (level > 0) return `<section class="zone" data-zone="${attr(name)}" style="left:${box.x - 12}px;top:${box.y - 24}px;width:${box.w + 24}px;height:${box.h + 36}px">${title}</section>`;

      const groupWindow = members.find(w => w.contextMode === 'group');
      const context = effectiveContext(groupWindow ?? {}, ws);
      const findings = openFindings(data, context, revision());
      const critical = findings.filter(f => f.severity === 'Critical').length;
      let total = `${number(findings.length)} open · ${number(critical)} critical`;
      if (name === 'Verify') {
        const { ratio, unknown } = coverage(visibleAssets(data, context));
        total = ratio == null ? 'No assets in scope' : `${(ratio * 100).toFixed(1)}% assessed · ${number(unknown)} unknown`;
      }
      const shape = { w: 190 / ws.camera.scale, h: 91 / ws.camera.scale };
      const { x, y } = nearby(zoneCards, shape, members[0]);
      zoneCards.push({ ...shape, x, y });
      return `<section class="zone zone-card" data-zone="${attr(name)}" style="left:${x}px;top:${y}px">
        <div class="zone-card-body">${title}<div class="zone-summary"><div>${total}</div>
          <small>${escape(members.map(w => catalog[w.type].title).join(' · '))}</small></div></div></section>`;
    }).join('');
    const html = level === 0 ? '' : ws.windows.filter(w => !w.hidden).map(w => {
      const context = effectiveContext(w, ws);
      const base = baseContext(w, ws);
      const mismatch = finding && w.contextMode === 'pinned' &&
        ((base.serviceIds.length && !base.serviceIds.includes(finding.serviceId)) ||
          (base.findingId && base.findingId !== finding.id) ||
          (base.assetId && base.assetId !== finding.assetId && !finding.relatedAssetIds.includes(base.assetId)));
      const scoped = context.findingId ? data.findingById.get(context.findingId) : data.assetById.get(context.assetId);
      const receded = finding && (mismatch || (scoped && scoped.serviceId !== finding.serviceId &&
        ['assetInspector', 'findingDetails', 'attackPaths', 'dependencies', 'ownership', 'remediation'].includes(w.type)));
      const { title, icon: glyph } = catalog[w.type];
      const snapshot = w.dataMode === 'snapshot' ? w.snapshot : undefined;
      const peer = comparisonPeer(w);
      const pin = comparisonPin(w, peer);
      const view = windowView({ w, data, context, revision: snapshot?.revision ?? revision(), level, lens: finding,
        comparing: Boolean(peer), chooseComparisonAsset: !preview && peer?.comparisonFor === w.id,
        comparison: pin ? { context: effectiveContext(peer, ws), differencesOnly: Boolean(pin.localFilters.differencesOnly),
          revision: (peer.dataMode === 'snapshot' ? peer.snapshot?.revision : undefined) ?? revision() } : undefined,
        readOnly: Boolean(preview || snapshot) });
      if (view.virtual) virtual.set(w.id, view.virtual);
      return `<section class="window ${ws.activeWindowId === w.id ? 'active-window' : ''} ${receded ? 'lens-receded' : ''}"
        id="window-${w.id}" data-window="${w.id}" data-type="${w.type}" aria-label="${attr(title)}"
        style="left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;z-index:${w.z + 2}">
        <div class="window-title"><h2>${icon(glyph)}${title}</h2><div class="window-tools">
          ${preview ? '' : mini('pin', 'pin', w.contextMode === 'pinned' ? 'Unpin context' : 'Pin context', w.id, `aria-pressed="${w.contextMode === 'pinned'}"`)}
          ${mini('focus-window', 'expand', 'Focus ' + title, w.id)}
          ${preview ? '' : mini('window-menu', 'more', 'Window actions', w.id) + mini('hide', 'close', 'Hide ' + title, w.id)}
        </div></div>
        <div class="window-context"><span>${w.contextMode === 'pinned' ? 'Pinned' : w.contextMode === 'group' ? escape(ws.groups[w.groupId]?.name ?? 'Group') : 'Linked'}
          · ${escape(serviceLabel(context))}</span>
          ${snapshot ? `<span title="${attr(time(snapshot.capturedAt))}">Snapshot · ${escape(snapshot.revision.id)}${snapshot.revision.id !== revision().id ? ' · Updates pending' : ''}</span>` : ''}${mismatch ? '<span class="mismatch">Outside Lens scope</span>' : ''}</div>
        <div class="window-content ${w.type === 'inventory' && level >= 2 ? 'inventory-content' : ''}">${view.html ?? view}</div>
        ${preview ? '' : action('resize-menu', '', w.id, 'class="resize" aria-label="Resize window" title="Resize window"')}</section>`;
    }).join('');
    world.innerHTML = zones + html;
    if (preview) {
      for (const control of world.querySelectorAll('.window-content :is(button,input,select,textarea)')) {
        if (control.dataset.action !== 'focus-window') control.disabled = true;
      }
    }
    if (!ws.windows.some(w => !w.hidden)) world.innerHTML += '<div class="empty-workspace"><p>This workspace has no open windows.</p>' + (preview ? '' : action('catalog', 'Add window', '', 'class="primary"')) + '</div>';
    for (const el of world.querySelectorAll('.window')) {
      const [top, tableTop] = mountedScrollMemory.get(el.dataset.window) ?? [0, 0];
      if (top) el.querySelector('.window-content').scrollTop = top;
      const scroller = el.querySelector('.virtual');
      if (scroller) {
        updateVirtual(el, scroller, tableTop);
        if (tableTop) scroller.scrollTop = tableTop;
        scroller.addEventListener('scroll', () => updateVirtual(el, scroller));
      }
    }
    if (remembered && !dialog.open) {
      const el = document.getElementById('window-' + remembered.id);
      const target = [...(el?.querySelectorAll('button,input,select') ?? [])].find(item => remembered.filter ?
        item.dataset.filter === remembered.filter : remembered.action && item.dataset.action === remembered.action && item.dataset.value === remembered.value);
      target?.focus({ preventScroll: true });
      if (remembered.cursor != null && target?.setSelectionRange) target.setSelectionRange(remembered.cursor, remembered.cursor);
    }
  }
  function updateVirtual(element, scroller, scroll = scroller.scrollTop) {
    const view = virtual.get(element.dataset.window);
    const body = scroller.querySelector('tbody');
    const active = body.contains(document.activeElement) ? document.activeElement.closest('tr[data-asset]')?.dataset.asset : null;
    const html = virtualRows(view, scroll, scroller.clientHeight);
    if (body._rows === html) return;
    body._rows = html;
    body.innerHTML = html;
    if (preview) for (const button of body.querySelectorAll('button')) button.disabled = true;
    if (active && document.activeElement === document.body) {
      (body.querySelector(`[data-asset="${active}"] button`) ?? scroller).focus({ preventScroll: true });
    }
  }
  function activate(windowId, redraw = false) {
    const ws = workspace();
    const w = ws.windows.find(w => w.id === windowId);
    if (!w || (ws.activeWindowId === windowId && !redraw)) return;
    if (ws.activeWindowId !== windowId) {
      ws.activeWindowId = windowId;
      const top = Math.max(0, ...ws.windows.map(w => w.z));
      if (w.z < top) w.z = top + 1;
    }
    if (redraw) refresh();
    else {
      for (const node of world.querySelectorAll('.window')) {
        node.classList.toggle('active-window', node.dataset.window === windowId);
        if (node.dataset.window === windowId) node.style.zIndex = w.z + 2;
      }
      document.querySelector('#focus-active').disabled = false;
      renderMap();
    }
    persist();
  }
  function updateContext(origin, changes) {
    if (preview) return false;
    const ws = workspace();
    const target = baseContext(origin ?? {}, ws);
    if (changes.serviceIds && ws.lens && origin?.contextMode !== 'pinned') {
      toast('Exit Impact Lens to change linked service scope.');
      return false;
    }
    Object.assign(target, changes);
    return true;
  }
  function setContext(origin, changes) {
    if (!updateContext(origin, changes)) return;
    refresh();
    persist();
  }
  function selectRecord(origin, kind, recordId, shouldOpen = true) {
    if (preview) return;
    const finding = kind === 'finding' ? data.findingById.get(recordId) : undefined;
    const asset = data.assetById.get(finding?.assetId ?? recordId);
    if (!asset) return;
    const base = baseContext(origin ?? {}, workspace());
    const changes = { assetId: asset.id, findingId: finding?.id ?? base.findingId };
    if (finding && !workspace().lens) changes.serviceIds = [finding.serviceId];
    setContext(origin, changes);
    if (shouldOpen) openWindow(finding ? 'findingDetails' : 'assetInspector', origin);
  }
  function openWindow(type, origin, opts = {}) {
    if (preview || !Object.hasOwn(catalog, type)) return null;
    if (opts.selection && !updateContext(origin, opts.selection)) return null;
    const ws = workspace();
    const target = { ...copy(baseContext(origin ?? {}, ws)), ...opts.context };
    const independent = opts.pin || origin?.contextMode === 'pinned';
    const existing = opts.duplicate || opts.pin ? undefined : ws.windows.find(w => {
      if (independent) return w.type === type && w.contextMode === 'pinned' &&
        w.pinned.serviceIds.join() === target.serviceIds.join() && w.pinned.assetId === target.assetId && w.pinned.findingId === target.findingId;
      return compatible(w, type, origin, target, ws, Boolean(opts.context));
    });
    if (existing && !existing.hidden && !opts.filters) {
      if (opts.focus || opts.focusExisting) engine.center(existing, true);
      activate(existing.id, Boolean(opts.selection));
      if (!opts.focus && !opts.focusExisting) toast(catalog[type].title + ' selected. Use Focus to center it.');
      return existing;
    }
    const point = opts.point ?? (origin ? { x: origin.x + origin.w + 24, y: origin.y } :
      engine.project({ x: viewport.clientWidth / 2 - 100, y: viewport.clientHeight / 3 }));
    let created;
    const create = () => {
      const z = Math.max(0, ...ws.windows.map(w => w.z)) + 1;
      const location = nearby(ws.windows, existing ?? catalog[type], point);
      created = existing ?? makeWindow(type, location.x, location.y, z);
      if (!existing || existing.hidden) {
        Object.assign(created, location, { hidden: false, z });
        if (independent) Object.assign(created, { contextMode: 'pinned', pinned: target });
        else if (origin?.contextMode === 'group') Object.assign(created, { contextMode: 'group', groupId: origin.groupId });
        if (!existing) ws.windows.push(created);
        if (ws.zones) ws.zoneIds[created.id] = origin && ws.zoneIds[origin.id] || catalog[type].zone;
      }
      if (opts.filters) Object.assign(created.localFilters, opts.filters);
      if (opts.comparisonFor) created.comparisonFor = opts.comparisonFor;
      ws.activeWindowId = created.id;
      if (opts.focus) engine.center(created, true);
    };
    if (opts.batch) create();
    else layout(create);
    if (!opts.focus && !opts.batch) toast(catalog[type].title + ' opened. Use Focus to center it.');
    return created;
  }
  function selectLens(findingId) {
    if (preview || !data.findingById.has(findingId)) return;
    const ws = workspace();
    ws.lens = { findingId, previousContext: ws.lens?.previousContext ?? copy(ws.context) };
    refresh();
    persist();
  }

  function showMenu(buttons, anchor, point) {
    menuOrigin = anchor ?? document.activeElement;
    menu.innerHTML = buttons;
    menu.hidden = false;
    const r = anchor?.getBoundingClientRect();
    const left = point?.x ?? r?.left ?? 16, top = point?.y ?? r?.bottom ?? 64;
    menu.style.left = Math.max(8, Math.min(left, innerWidth - menu.offsetWidth - 8)) + 'px';
    menu.style.top = Math.max(8, Math.min(top, innerHeight - menu.offsetHeight - 8)) + 'px';
    menu.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  }
  function hideMenu(restore = false) {
    if (menu.hidden) return;
    menu.hidden = true;
    contextPoint = undefined;
    if (restore) menuOrigin?.focus({ preventScroll: true });
  }
  function showDialog(title, body, anchor) {
    if (!dialog.open) dialogOrigin = anchor ?? (menu.hidden ? document.activeElement : menuOrigin);
    hideMenu();
    dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${escape(title)}</h2>${mini('close-dialog', 'close', 'Close dialog')}</div><div class="dialog-body">${body}</div>`;
    if (!dialog.open) dialog.showModal();
    (dialog.querySelector('[autofocus]') ?? dialog.querySelector('.dialog-body button') ?? dialog.querySelector('button')).focus();
  }
  dialog.addEventListener('close', () => {
    preparedQueueCase = undefined;
    if (preview?.showQueueUpdate && !dialogOrigin) document.querySelector('#investigation-update h3')?.focus({ preventScroll: true });
    else if (dialogOrigin?.isConnected) dialogOrigin.focus({ preventScroll: true });
    else viewport.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  function showCatalog(anchor) {
    const domains = Map.groupBy(Object.entries(catalog), ([, item]) => item.domain);
    showDialog('Add window', [...domains].map(([domain, items]) => `<section class="catalog-group"><h3>${escape(domain)}</h3>
      ${items.map(([key, item]) => action('add-window', icon(item.icon) + escape(item.title), key)).join('')}</section>`).join(''), anchor);
  }
  function showSearch(anchor) {
    showDialog('Search PRISM', `<label class="search-field">${icon('search')}<input id="command-query" autofocus type="search" placeholder="Assets, findings, windows or actions" aria-label="Search assets, findings, windows or actions"></label>
      <div id="search-results"></div>`, anchor);
    search('');
  }
  function search(query) {
    const list = document.querySelector('#search-results');
    if (!list) return;
    const terms = query.trim().toLowerCase();
    const findings = terms ? searchRecords(data.findingSearch, terms) : data.findings.filter(f => f.severity === 'Critical' && statusOf(f, revision()) === 'open');
    const assets = terms ? searchRecords(data.assetSearch, terms) : [];
    const modules = Object.entries(catalog).filter(([, item]) => item.title.toLowerCase().includes(terms));
    const commands = [['fit', 'Fit all windows'], ['trail', 'Investigation Trail'], ['groups', 'Context groups'], ['lens', 'Impact Lens']]
      .filter(([, label]) => label.toLowerCase().includes(terms));
    const show = (title, records, format) => records.length ? `<section class="search-group"><h3>${title} <small>${number(records.length)}</small></h3>${records.slice(0, 24).map(format).join('')}${records.length > 24 ? '<p class="muted">Refine the query for more specific results.</p>' : ''}</section>` : '';
    list.innerHTML = show('Findings', findings, f => action('search-finding', `<span>${escape(f.id)} · ${escape(f.title)} <small>${escape(data.serviceById.get(f.serviceId)?.name)}</small></span>${badge(f.severity)}`, f.id)) +
      show('Assets', assets, a => action('search-asset', `<span>${escape(a.name)}</span><small>${escape(data.serviceById.get(a.serviceId)?.name)} · ${escape(a.type)}</small>`, a.id)) +
      show('Windows', modules, ([key, item]) => action('search-window', icon(item.icon) + escape(item.title), key)) +
      show('Actions', commands, ([key, label]) => action('search-command', escape(label), key)) || empty('No matching records or actions.');
  }
  function showWorkspaces(anchor) {
    showDialog('My workspaces', `<p class="muted">Browser-local layouts and investigation context</p><div class="workspace-list">
      ${currentState().workspaces.map(w => {
        const box = bounds(w.windows);
        const thumbnail = `<svg class="thumbnail" viewBox="${box.x - 20} ${box.y - 20} ${box.w + 40} ${box.h + 40}" aria-hidden="true">
          ${w.windows.filter(x => !x.hidden).map(x => `<rect x="${x.x}" y="${x.y}" width="${x.w}" height="${x.h}" rx="10"/>`).join('')}</svg>`;
        return action('switch-workspace', thumbnail + `<span>${escape(w.name)}<small>${w.windows.filter(x => !x.hidden).length} windows · ${escape(serviceLabel(w.context))}</small></span>`, w.id, `aria-pressed="${w.id === currentState().active}"`);
      }).join('')}</div><div class="inline controls">
      ${action('workspace-form', 'New workspace', 'new', 'class="primary"')}${action('workspace-form', 'Duplicate', 'duplicate')}
      ${action('workspace-form', 'Rename', 'rename')}${currentState().workspaces.length > 1 ? action('workspace-form', 'Remove', 'remove') : ''}
      ${action('workspace-form', 'Reset layout', 'reset')}</div>`, anchor);
  }
  function workspaceForm(mode) {
    promptMode = mode;
    const ws = active();
    if (mode === 'remove' || mode === 'reset') {
      showDialog(mode === 'remove' ? 'Remove local workspace?' : 'Reset workspace layout?', `<p>${escape(ws.name)} · ${mode === 'reset' ?
        'Restore the Monitoring layout. You can undo the layout change.' : 'Remove this layout and its checkpoints from this browser.'}</p>
        <form data-form="workspace"><button class="primary">${mode === 'reset' ? 'Reset layout' : 'Remove workspace'}</button></form>`);
      return;
    }
    const name = mode === 'new' ? '' : ws.name + (mode === 'duplicate' ? ' copy' : '');
    showDialog({ new: 'New workspace', rename: 'Rename workspace', duplicate: 'Duplicate workspace' }[mode], `<form data-form="workspace">
      <label>Name<input autofocus name="name" maxlength="48" required value="${attr(name.slice(0, 48))}"></label>
      ${mode === 'new' ? '<label>Preset<select name="preset" aria-label="Preset"><option value="monitor">Monitoring</option><option value="investigate">Investigation</option><option value="remediate">Remediation</option><option value="empty">Empty</option></select></label>' : ''}
      <button class="primary">${mode === 'new' ? 'Create workspace' : mode === 'rename' ? 'Save name' : 'Duplicate workspace'}</button></form>`);
  }
  function switchWorkspace(key) {
    engine.cancel();
    persistClarification(false);
    currentState().active = key;
    preview = undefined;
    setCameraIfNeeded();
    dialog.close();
    refresh();
    persist();
  }
  function groups(anchor) {
    const ws = workspace();
    showDialog('Context groups', `<p class="muted">Groups share a service and record selection independently of the workspace.</p>
      ${Object.entries(ws.groups).map(([key, group]) => `<div class="group-row">${action('select-group', escape(group.name), key, 'class="link"')}
        <label><span class="sr-only">Service for ${escape(group.name)}</span><select data-group-service="${key}" ${preview ? 'disabled' : ''}>
        ${selectOption('', 'All services', group.context.serviceIds[0] ?? '')}${data.services.map(s => selectOption(s.id, s.name, group.context.serviceIds[0])).join('')}</select></label>
        <small>${ws.windows.filter(w => w.groupId === key && w.contextMode === 'group').length} windows</small></div>`).join('')}
      ${preview ? '' : `<form data-form="group"><label>Group name<input name="name" maxlength="48" required placeholder="New context group"></label>
      <label>Service<select name="service" aria-label="Service"><option value="">All services</option>${data.services.map(s => selectOption(s.id, s.name)).join('')}</select></label>
      <button class="primary">Create group</button></form>`}`, anchor);
  }
  function trailDialog(anchor) {
    showDialog('Investigation Trail', `${preview ? '<p class="muted">Return to the current view to save a checkpoint.</p>' :
      `<form data-form="checkpoint">
        <label>Checkpoint name<input name="label" maxlength="64" required placeholder="Evidence reviewed"></label>
        <label>Local note<textarea name="note" rows="3" maxlength="1500" placeholder="Record what you found or what to check next"></textarea></label>
        <button class="primary">Save checkpoint</button></form>`}
      <div class="checkpoint-list">${trail().slice().reverse().map(c => `<article><div class="section-head"><strong>${escape(c.label)}</strong>
        ${action('preview-checkpoint', 'Preview', c.id)}</div><small>${escape(time(c.createdAt))} · ${escape(c.revision.id)}</small>
        ${c.note ? `<p>${escape(c.note)}</p>` : ''}</article>`).join('') || empty('No checkpoints in this workspace.')}</div>`, anchor);
  }
  function saveCheckpoint(label, note = '') {
    currentState().checkpoints.push({ id: id(), label, note, createdAt: new Date().toISOString(),
      workspace: copy(workspace()), revision: copy(revision()) });
    persist();
    updateCheckpointButton();
    toast(`Checkpoint saved · ${label}`);
  }
  function updateCheckpointButton() {
    const button = document.querySelector('[data-action="restore-latest-checkpoint"]');
    const checkpoint = trail().at(-1);
    button.disabled = Boolean(preview) || !checkpoint;
    button.title = checkpoint ? `Restore latest checkpoint · ${checkpoint.label}` : 'Save a checkpoint to restore it here';
  }
  function restoreCheckpoint(checkpoint) {
    if (!checkpoint || checkpoint.handoff) return;
    engine.cancel();
    const restored = copy(checkpoint.workspace);
    preview = undefined;
    layout(() => Object.assign(active(), restored));
    toast(`Checkpoint restored · ${checkpoint.label}`);
  }
  function handoffDialog(anchor) {
    if (preview?.handoff) return handoffSummary(anchor);
    const ws = workspace();
    const activeWindow = ws.windows.find(w => w.id === ws.activeWindowId && !w.hidden);
    const findingId = baseContext(activeWindow ?? {}, ws).findingId ?? ws.context.findingId;
    const finding = data.findingById.get(findingId);
    showDialog('Investigation handoff', handoffForms(finding, !inHandoffStudy, savedClarification.preview?.label, !inHandoffStudy), anchor);
    const inbox = dialog.querySelector('[data-demo-inbox]');
    if (inbox) void renderDemoInbox(inbox);
  }
  async function renderDemoInbox(inbox) {
    try {
      const items = await listDemoRequests();
      if (!inbox.isConnected) return;
      inbox.innerHTML = `<h4>Owner requests · Simulation</h4>${items.length ? `<ul>${items.map(item => `<li>
        <div><strong>${escape(item.findingId)}</strong> · ${escape(demoNextLabel(item.next, item.owner))}</div>
        <small>Request ${escape(item.id.slice(0, 8))} · Sent ${escape(time(item.sentAt))}</small>
        <div class="inline">${action('open-demo-request', `Open ${escape(item.findingId)} as owner`, item.id)}
        ${action('open-demo-request', `Open ${escape(item.findingId)} as investigator`, item.id, 'data-investigator')}</div>
      </li>`).join('')}</ul>` : '<p>No owner requests yet.</p>'}`;
    } catch (error) {
      if (inbox.isConnected) inbox.querySelector('[role="status"]').textContent = error.message;
    }
  }
  async function showInvestigationQueue(anchor) {
    showDialog('Investigation queue · Simulation', investigationQueueMarkup, anchor);
    const queue = dialog.querySelector('[data-investigation-queue]');
    try {
      const { items, firstCase } = await loadInvestigationQueue();
      if (!queue.isConnected || !dialog.open) return;
      preparedQueueCase = firstCase && { queue, entry: firstCase, handoff: readOwnerRequest(firstCase.request, data) };
      queue.innerHTML = items.length ? `<ol>${items.map(item => `<li>
        <div class="queue-heading"><h3>${escape(item.findingId)} · ${escape(item.title)}</h3><small>Request ${escape(item.id.slice(0, 8))}</small></div>
        ${investigationUpdateMarkup(item.summary)}
        ${action('resume-queue-case', 'Resume canvas · ' + Math.round(item.zoom * 100) + '%', item.id,
          `class="primary" aria-label="Resume ${attr(item.findingId)} on canvas at ${Math.round(item.zoom * 100)}% zoom"`)}
      </li>`).join('')}</ol><p role="status" data-queue-error></p>` : '<p>No saved investigations yet.</p>';
      if (dialog.contains(document.activeElement) && document.activeElement === dialog.querySelector('[data-action="close-dialog"]')) {
        queue.querySelector('button')?.focus({ preventScroll: true });
      }
    } catch (error) {
      if (queue.isConnected && dialog.open) queue.querySelector('[role="status"]').textContent = error.message;
    }
  }
  function renderInvestigationUpdate() {
    const panel = document.querySelector('#investigation-update');
    panel.hidden = !preview?.showQueueUpdate;
    if (panel.hidden) return;
    const { finding } = preview.handoff;
    const summary = investigationQueueSummary({ ...preview, finding, next: preview.demoCase.next }, data.treatmentByFinding.get(finding.id));
    panel.innerHTML = `<div class="queue-heading"><h3 tabindex="-1">${escape(finding.id)} · Investigation update</h3>
      ${mini('dismiss-investigation-update', 'close', 'Dismiss investigation update')}</div>
      ${investigationUpdateMarkup(summary)}
      ${action('handoff-summary', summary.actor ? 'Open clarification' : 'Open investigation summary')}`;
  }
  async function resumeQueueCase(id, button) {
    const queue = button.closest('[data-investigation-queue]');
    const prepared = preparedQueueCase?.queue === queue && preparedQueueCase.handoff.ownerRequest.requestId === id
      ? preparedQueueCase : undefined;
    if (!prepared) for (const control of queue.querySelectorAll('button')) control.disabled = true;
    queue.querySelector('[data-queue-error]').textContent = '';
    try {
      const entry = prepared?.entry ?? await openDemoRequest(id);
      if (!queue.isConnected || !dialog.open) return;
      activateDemoRequest(entry, 'investigator', true, prepared?.handoff);
      dialogOrigin = null;
      dialog.close();
    } catch (error) {
      if (queue.isConnected && dialog.open) queue.querySelector('[data-queue-error]').textContent = error.message;
    } finally {
      for (const control of queue.querySelectorAll('button')) control.disabled = false;
    }
  }
  function showDemoInbox(anchor) {
    showDialog('Owner requests · Simulation', demoInboxMarkup, anchor);
    void renderDemoInbox(dialog.querySelector('[data-demo-inbox]'));
  }
  function rememberDemoRequest(current) {
    try {
      if (current) {
        const pointer = JSON.stringify({ id: current.outgoingDemoId, role: current.demoRole });
        sessionStorage.setItem(prefix + demoSessionKey, pointer);
        storage.setItem(demoSessionKey, pointer);
      } else {
        const local = JSON.parse(storage.getItem(demoSessionKey));
        sessionStorage.setItem(prefix + demoSessionKey, 'null');
        if (local?.id === preview?.outgoingDemoId && local.role === preview.demoRole) store.removeItem(prefix + demoSessionKey);
      }
    } catch { /* The request remains available from the durable inbox. */ }
  }
  function persistDemoView(current) {
    const { camera, activeWindowId } = current.workspace;
    const view = { role: current.demoRole, camera, activeWindowId };
    const key = JSON.stringify(view);
    if (current.savedDemoView === key) return;
    current.savedDemoView = key;
    void saveDemoView(current.outgoingDemoId, view).catch(error => {
      if (current.savedDemoView !== key) return;
      current.savedDemoView = undefined;
      if (preview === current) toast(error.message);
    });
  }
  function activateDemoRequest({ request, case: details, views }, role, showQueueUpdate = false,
    handoff = readOwnerRequest(request, data)) {
    const id = handoff.ownerRequest.requestId;
    const workspace = copy(handoff.workspace);
    if (views[role]) Object.assign(workspace, views[role]);
    engine.cancel();
    if (preview?.liveRequest) persistDemoView(preview);
    preview = { handoff, label: handoff.finding.id, workspace, revision: handoff.revision, scroll: new Map(),
      outgoingRequest: role === 'investigator' ? request : undefined, liveRequest: true, outgoingDemoId: id, demoRole: role, showQueueUpdate };
    const { camera, activeWindowId } = workspace;
    preview.savedDemoView = JSON.stringify({ role, camera, activeWindowId });
    applyLiveCase(preview, details, false);
    rememberDemoRequest(preview);
    refresh();
    if (!showQueueUpdate) handoffSummary();
  }
  async function openInboxRequest(id, button) {
    button.disabled = true;
    try {
      const entry = await openDemoRequest(id);
      if (!button.isConnected || !dialog.open) return;
      activateDemoRequest(entry, button.hasAttribute('data-investigator') ? 'investigator' : 'owner');
    } catch (error) {
      const inbox = button.closest('[data-demo-inbox]');
      if (inbox?.isConnected) {
        const notice = inbox.querySelector('[role="status"]') ?? inbox.appendChild(document.createElement('p'));
        notice.setAttribute('role', 'status');
        notice.textContent = error.message;
      }
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  }
  function exportHandoff(form) {
    const bundle = createHandoff(data, { findingId: form.dataset.id, workspace: workspace(), revision: revision(),
      checkpoints: trail(), nextStep: new FormData(form).get('nextStep') });
    downloadHandoff(bundle);
    dialog.close();
    toast(`Handoff exported · ${bundle.finding.id}`);
  }
  function exportOwnerRequest() {
    const { handoff, conflictCheck, observationScenario } = preview ?? {};
    if (!handoff || handoff.ownerRequest || observationScenario !== 'conflict' || conflictCheck?.result?.agrees !== false) return;
    try {
      const request = preview.outgoingRequest ?? preview.pendingDemoRequest ?? createOwnerRequest(data, handoff, workspace(), conflictCheck.scenario);
      downloadHandoff(request, `PRISM-${handoff.finding.id}-owner-request.json`);
      if (!preview.outgoingRequest) {
        preview.outgoingRequest = request;
        dialog.querySelector('[data-owner-return]').innerHTML = ownerReturnMarkup(data, handoff, preview);
        dialog.scrollTop = 0;
        dialog.querySelector('[data-auto-attach-reply]').focus({ preventScroll: true });
      }
      toast(`Simulated request exported for ${request.owner}`);
    } catch (error) {
      toast(error.message);
    }
  }
  async function sendOwnerRequest(button) {
    const current = preview;
    const { handoff, conflictCheck, observationScenario } = current ?? {};
    if (!handoff || handoff.ownerRequest || observationScenario !== 'conflict' || conflictCheck?.result?.agrees !== false ||
        current.liveRequest || current.ownerReply) return;
    const request = current.outgoingRequest ?? current.pendingDemoRequest ?? createOwnerRequest(data, handoff, workspace(), conflictCheck.scenario);
    current.pendingDemoRequest = request;
    button.disabled = true;
    try {
      const result = await sendDemoRequest(request);
      if (preview !== current) return;
      current.outgoingRequest = request;
      current.liveRequest = true;
      current.outgoingDemoId = request.requestId;
      current.demoRole = 'investigator';
      applyLiveCase(current, result.case, false);
      rememberDemoRequest(current);
      renderChrome();
      syncReplyWatch();
      if (!dialog.open) return;
      const area = dialog.querySelector('[data-owner-return]');
      if (!area) return;
      area.innerHTML = ownerReturnMarkup(data, handoff, current);
      dialog.scrollTop = 0;
      area.querySelector('h4').focus({ preventScroll: true });
      if (button.isConnected) button.remove();
    } catch (error) {
      if (button.isConnected) {
        const notice = button.parentElement.querySelector('[role="status"]') ?? button.parentElement.appendChild(document.createElement('span'));
        notice.setAttribute('role', 'status');
        notice.textContent = error.message;
      }
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  }
  async function importHandoff(form, asInvestigator) {
    const handoff = await openHandoffFile(new FormData(form).get('file'), data, !inHandoffStudy);
    if (asInvestigator && !handoff.ownerRequest?.requestId) throw new Error('Choose the exported owner request for this clarification.');
    if (!form.isConnected) return;
    installHandoff(handoff, asInvestigator);
  }
  function installHandoff(handoff, asInvestigator = false) {
    engine.cancel();
    preview = { handoff, label: handoff.finding.id, workspace: copy(handoff.workspace), revision: handoff.revision, scroll: new Map() };
    if (asInvestigator) preview.outgoingRequest = handoff.ownerRequest;
    refresh();
    handoffSummary();
  }
  function startDemoClarification(findingId) {
    const finding = data.findingById.get(findingId);
    if (preview || inHandoffStudy || !supportsClarification(finding)) return;
    const handoff = createHandoff(data, { findingId, workspace: workspace(), revision: revision(), checkpoints: trail(),
      nextStep: `Review the conflicting observations for ${data.assetById.get(finding.assetId).name} with the resource owner.` });
    installHandoff(handoff);
  }
  async function exportOwnerReply(form) {
    const current = preview;
    const { handoff, outgoingRequest, liveRequest, demoCase } = current ?? {};
    if (!handoff?.ownerRequest || outgoingRequest || (liveRequest && demoCase?.next !== 'owner')) return;
    const fields = Object.fromEntries(new FormData(form));
    const error = form.querySelector('[data-reply-error]');
    const button = form.querySelector('button');
    try {
      const reply = createOwnerReply(data, handoff.finding, handoff.ownerRequest.requestId,
        { ...fields, observedAt: `${fields.observedAt}:00.000Z` });
      if (liveRequest) {
        button.disabled = true;
        const result = await sendDemoReply(handoff.ownerRequest.requestId,
          { ...reply, caseVersion: demoCase.version, observationId: fields.observation || undefined });
        if (preview !== current) return;
        applyLiveCase(current, result.case);
      } else {
        downloadHandoff(reply, `PRISM-${handoff.finding.id}-owner-reply.json`);
        error.textContent = '';
        toast('Simulated owner reply exported');
      }
    } catch (failure) {
      if (form.isConnected) error.textContent = failure.message;
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  }
  function displayOwnerReply(current, reply, section) {
    current.ownerReply = reply;
    if (!section) return;
    section.querySelector('[data-owner-reply]').innerHTML = ownerReplyMarkup(data, current.handoff, current);
    const importDetails = section.querySelector('[data-owner-reply-import]');
    if (importDetails) importDetails.open = false;
    section.querySelector('[data-owner-reply-heading]').focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  function canvasReplyStatus(investigation) {
    if (!investigation.liveRequest || !investigation.demoCase) return '';
    if (investigation.replyStreamStatus) return investigation.replyStreamStatus;
    if (investigation.demoRole === 'investigator' && investigation.demoCase.next === 'investigator') return investigation.lateObservation ? 'Later observation received' : 'Owner reply received';
    return demoNextLabel(investigation.demoCase.next, investigation.handoff.finding.owner);
  }
  function applyLiveCase(current, details, update = true) {
    if (current.demoCase && current.demoCase.version >= details.version) return;
    const newReply = current.demoRole === 'investigator' && details.reply?.replyId !== current.ownerReply?.replyId;
    const revisionChanged = current.revision.id !== details.revision.id;
    current.demoCase = details;
    current.revision = details.revision;
    current.clarification = details.clarification;
    current.lateObservation = details.lateObservation;
    if (current.demoRole === 'investigator') current.ownerReply = details.reply;
    if (!update) return;
    if (revisionChanged) renderWindows();
    renderInvestigationUpdate();
    const badge = document.querySelector('[data-canvas-reply-status]');
    if (badge) badge.textContent = canvasReplyStatus(current);
    if (!dialog.open) return;
    const body = dialog.querySelector('[data-owner-reply]');
    if (body) body.innerHTML = ownerReplyMarkup(data, current.handoff, current);
    const ownerThread = dialog.querySelector('[data-live-owner-thread]');
    if (ownerThread) ownerThread.innerHTML = liveOwnerThreadMarkup(current.handoff, current);
    const status = dialog.querySelector('[data-handoff-finding-status]');
    if (status) status.textContent = statusOf(current.handoff.finding, current.revision);
    const announcement = dialog.querySelector('[data-live-reply-status]');
    if (newReply && announcement) {
      announcement.classList.add('sr-only');
      announcement.textContent = 'Owner reply received.';
    }
  }
  function syncReplyWatch() {
    const current = preview?.liveRequest && preview.outgoingDemoId ? preview : undefined;
    if (current === watchedRequest) return;
    stopReplyWatch?.();
    watchedRequest = current;
    if (!current) return;
    const id = current.outgoingDemoId;
    const status = message => {
      if (preview !== current) return;
      current.replyStreamStatus = message;
      const badge = document.querySelector('[data-canvas-reply-status]');
      if (badge) badge.textContent = canvasReplyStatus(current);
      const announcement = dialog.querySelector('[data-live-reply-status]');
      if (dialog.open && announcement) {
        announcement.classList.toggle('sr-only', Boolean(current.ownerReply));
        announcement.textContent = current.ownerReply ? 'Owner reply received.' : message;
      }
    };
    stopReplyWatch = watchDemoCase(id, details => {
      if (preview === current) applyLiveCase(current, details);
    }, status);
  }
  async function attachOwnerReply(input) {
    const current = preview;
    const requestId = current?.outgoingRequest?.requestId;
    const file = input.files[0];
    if (!requestId || !file) return;
    const form = input.form;
    const message = form.querySelector('[data-reply-message]');
    const isCurrent = () => preview === current && form.isConnected && input.files[0] === file;
    message.textContent = '';
    try {
      if (!file.size || file.size > handoffFileLimit) throw new Error('Choose a nonempty PRISM owner reply JSON file under 768 KB.');
      const reply = readOwnerReply(await file.text(), data, current.handoff.finding, requestId);
      if (!isCurrent()) return;
      if (current.ownerReply) {
        message.textContent = current.ownerReply.replyId === reply.replyId
          ? 'This reply is already attached.' : 'This request already has an attached reply.';
        return;
      }
      message.textContent = '';
      displayOwnerReply(current, reply, form.closest('.owner-return'));
    } catch (error) {
      if (isCurrent()) message.textContent = error.message;
    } finally {
      if (isCurrent()) input.value = '';
    }
  }
  function updateClarificationReview() {
    dialog.querySelector('[data-owner-reply]').innerHTML = ownerReplyMarkup(data, preview.handoff, preview);
    dialog.querySelector('[data-handoff-finding-status]').textContent = statusOf(preview.handoff.finding, preview.revision);
    dialog.querySelector('[data-clarification-focus]').focus();
  }
  function reviewClarification(form, decision) {
    if (preview?.liveRequest) return submitDemoAction(form, { action: decision, note: new FormData(form).get('missing') });
    try {
      if (!recordClarificationReview(preview, decision, new FormData(form).get('missing'))) return;
    } catch (error) {
      form.querySelector('[data-clarification-error]').textContent = error.message;
      return;
    }
    if (decision === 'complete') renderChrome();
    persist();
    updateClarificationReview();
  }
  function runClarificationSimulation(form, action) {
    if (!preview?.outgoingRequest || !preview.ownerReply || !preview.clarification?.completed) return;
    const key = preview.handoff.finding.id;
    const outcome = action === 'verify' ? new FormData(form).get('outcome') : undefined;
    if (preview.liveRequest) return submitDemoAction(form, { action, outcome });
    const next = advanceCase(data, preview.revision, key, action, outcome);
    if (next === preview.revision) return;
    preview.revision = next;
    persist();
    renderWindows();
    updateClarificationReview();
  }
  async function submitDemoAction(form, command) {
    const current = preview;
    if (current?.demoRole !== 'investigator') return;
    const controls = [...form.querySelectorAll('button')];
    for (const button of controls) button.disabled = true;
    try {
      const result = await actOnDemoRequest(current.outgoingDemoId, { ...command, caseVersion: current.demoCase.version });
      if (preview !== current) return;
      applyLiveCase(current, result.case);
      dialog.querySelector('[data-clarification-focus]')?.focus();
    } catch (error) {
      if (!form.isConnected) return;
      const alert = form.querySelector('[data-clarification-error]');
      if (alert) alert.textContent = error.message;
      else toast(error.message);
    } finally {
      for (const button of controls) if (button.isConnected) button.disabled = false;
    }
  }
  function handoffSummary(anchor) {
    const handoff = preview?.handoff;
    if (!handoff) return;
    const scenario = inHandoffStudy ? undefined : preview.observationScenario ?? 'none';
    const title = handoff.ownerRequest ? 'Owner clarification request · Simulation' : 'Read-only investigation handoff';
    showDialog(title, handoffSummaryMarkup(data, handoff, true, scenario, preview.conflictCheck, preview), anchor);
  }
  function resumeSavedClarification() {
    const saved = loadClarificationSession(storage, data);
    if (!saved.preview) {
      toast(saved.error ?? 'No saved clarification is available.');
      return;
    }
    engine.cancel();
    preview = saved.preview;
    refresh();
    persist();
    handoffSummary();
  }
  function openWindowMenu(w, anchor, point) {
    if (!w || preview) return;
    const ws = workspace();
    showMenu(`<div class="menu-label">${escape(catalog[w.type].title)}</div>
      ${action('focus-window', 'Focus window', w.id)}
      ${action('pin', w.contextMode === 'pinned' ? 'Unpin context' : 'Pin context', w.id)}
      ${action('duplicate-window', 'Duplicate pinned', w.id)}${action('geometry', 'Move or resize…', w.id)}
      ${action('local-scope', 'Local service context…', w.id)}
      ${action('snapshot-window', w.dataMode === 'snapshot' ? 'Return to live simulation' : 'Freeze data snapshot', w.id)}
      ${action('assign-group', 'Move to context group…', w.id)}
      ${ws.zones ? action('assign-zone', 'Move to work zone…', w.id) : ''}
      ${action('hide', 'Hide window', w.id)}`, anchor, point);
  }
  function openAssetMenu(assetId, origin, anchor, point) {
    if (!data.assetById.has(assetId) || preview) return;
    showMenu(`<div class="menu-label">${escape(data.assetById.get(assetId).name)}</div>${[
      ['peek', 'Peek'], ['open-asset', 'Open inspector'], ['related-findings', 'Related findings'], ['asset-dependencies', 'Dependencies'],
      ['compare', 'Compare pinned'], ['asset-events', 'Change history']
    ].map(([key, label]) => action(key, label, assetId, `data-origin="${attr(origin?.id ?? '')}"`)).join('')}`, anchor, point);
  }

  const commands = {
    workspaces: (_, __, button) => showWorkspaces(button),
    'workspace-form': workspaceForm,
    'switch-workspace': switchWorkspace,
    'close-dialog': () => dialog.close(),
    catalog: (_, __, button) => showCatalog(button),
    'add-window': (type, _, __, point) => { dialog.close(); openWindow(type, null, { point, focusExisting: true }); },
    'search-window': type => { dialog.close(); openWindow(type, null, { focus: true }); },
    search: (_, __, button) => showSearch(button),
    'search-finding': key => {
      dialog.close();
      selectRecord(null, 'finding', key, false);
      openWindow('findingDetails', null, { focus: true });
    },
    'search-asset': key => {
      dialog.close();
      const a = data.assetById.get(key);
      if (!a) return;
      const base = workspace().context;
      const selection = { assetId: key, ...(!workspace().lens && !matchesScope(a, base) ? { serviceIds: [a.serviceId] } : {}) };
      openWindow('assetInspector', null, { focus: true, selection });
    },
    'search-command': key => { dialog.close(); commands[key]?.(); },
    pointer: () => { pan = false; renderChrome(); },
    pan: () => { pan = true; renderChrome(); },
    fit: () => engine.center(),
    'zoom-in': () => { engine.zoom(1.2); persistClarification(true); },
    'zoom-out': () => { engine.zoom(1 / 1.2); persistClarification(true); },
    'zoom-reset': () => { engine.zoom(1 / workspace().camera.scale); persistClarification(true); },
    'focus-active': () => commands['focus-window'](workspace().activeWindowId),
    'focus-window': key => {
      const w = workspace().windows.find(w => w.id === key && !w.hidden);
      if (w) {
        activate(w.id);
        engine.center(w, true);
        viewport.focus({ preventScroll: true });
      }
    },
    'focus-zone': name => {
      const group = zoneGroups().find(group => group.name === name);
      if (group) engine.center(group.box, true);
    },
    'window-menu': (_, w, button) => openWindowMenu(w, button),
    'resize-menu': (key, w, button) => commands.geometry(key, w, button),
    undo: () => undo('undo'),
    redo: () => undo('redo'),
    hide: key => layout(() => {
      const ws = workspace();
      const w = ws.windows.find(w => w.id === key);
      if (!w) return;
      w.hidden = true;
      if (ws.activeWindowId === key) ws.activeWindowId = undefined;
      viewport.focus({ preventScroll: true });
    }),
    pin: key => layout(() => {
      const w = workspace().windows.find(w => w.id === key);
      if (!w) return;
      if (w.contextMode === 'pinned') {
        w.contextMode = workspace().groups[w.groupId] ? 'group' : 'shared';
        delete w.pinned;
      } else {
        w.pinned = copy(effectiveContext(w, workspace()));
        w.contextMode = 'pinned';
      }
    }),
    'snapshot-window': (_, w) => {
      if (!w || preview) return;
      if (w.dataMode === 'snapshot') {
        delete w.snapshot;
        w.dataMode = 'live';
      } else {
        w.dataMode = 'snapshot';
        w.snapshot = { capturedAt: new Date().toISOString(), revision: copy(revision()) };
      }
      renderWindows();
      persist();
    },
    'duplicate-window': (_, w) => {
      if (!w) return;
      const duplicate = openWindow(w.type, w, { pin: true, duplicate: true, filters: copy(w.localFilters) });
      if (duplicate) duplicate.density = w.density;
      persist();
    },
    geometry: (_, w, button) => {
      if (!w || preview) return;
      showDialog('Move or resize window', `<form data-form="geometry" data-id="${w.id}"><p class="muted">World coordinates and dimensions</p>
        <div class="form-grid">${[['x', 'X position'], ['y', 'Y position'], ['w', 'Width'], ['h', 'Height']].map(([key, title]) =>
          `<label>${title}<input type="number" name="${key}" ${key === 'w' ? 'min="280"' : key === 'h' ? 'min="180"' : ''} value="${Math.round(w[key])}" required></label>`).join('')}</div>
        <button class="primary">Apply geometry</button></form>`, button);
    },
    'local-scope': (_, w, button) => {
      if (!w || preview) return;
      const scope = baseContext(w, workspace());
      showDialog('Local service context', `<form data-form="local-scope" data-id="${w.id}"><p class="muted">Choose a service and pin this window independently.</p>
        <label>Service<select name="service" aria-label="Service">${selectOption('', 'All services', scope.serviceIds[0] ?? '')}
        ${data.services.map(s => selectOption(s.id, s.name, scope.serviceIds[0])).join('')}</select></label><button class="primary">Pin scope</button></form>`, button);
    },
    groups: (_, __, button) => groups(button),
    'select-group': key => {
      dialog.close();
      const members = workspace().windows.filter(w => !w.hidden && w.groupId === key);
      for (const el of world.querySelectorAll('.window')) el.classList.toggle('group-highlight', members.some(w => w.id === el.dataset.window));
      toast(members.length ? `${members.length} group windows highlighted.` : 'This group has no visible windows.');
    },
    'assign-group': (_, w, button) => {
      if (!w || preview) return;
      const options = Object.entries(workspace().groups);
      showDialog('Move to context group', options.length ? `<form data-form="assign-group" data-id="${w.id}">
        <label>Context group<select name="group" aria-label="Context group">${selectOption('', 'Shared workspace context', w.groupId ?? '')}
        ${options.map(([key, group]) => selectOption(key, group.name, w.groupId)).join('')}</select></label><button class="primary">Apply group</button></form>` :
        '<p>Create a context group before attaching windows.</p>' + action('groups', 'Open context groups', '', 'class="primary"'), button);
    },
    zones: () => layout(() => {
      const ws = workspace();
      ws.zones = !ws.zones;
      if (ws.zones && !Object.keys(ws.zoneIds).length) {
        for (const w of ws.windows) ws.zoneIds[w.id] = catalog[w.type].zone;
      }
    }),
    'assign-zone': (_, w, button) => {
      if (!w || preview) return;
      showDialog('Move to work zone', `<form data-form="assign-zone" data-id="${w.id}"><label>Zone<select name="zone">
        ${['Free canvas', 'Monitor', 'Investigate', 'Remediate', 'Verify'].map(zone => selectOption(zone, zone, workspace().zoneIds[w.id])).join('')}
        </select></label><button class="primary">Apply zone</button></form>`, button);
    },
    trail: (_, __, button) => preview?.handoff ? handoffSummary(button) : trailDialog(button),
    handoff: (_, __, button) => handoffDialog(button),
    'resume-saved-clarification': resumeSavedClarification,
    'export-owner-request': exportOwnerRequest,
    'send-demo-request': (_, __, button) => sendOwnerRequest(button),
    'open-demo-request': (id, _, button) => openInboxRequest(id, button),
    'start-demo-clarification': startDemoClarification,
    'demo-inbox': (_, __, button) => showDemoInbox(button),
    'investigation-queue': (_, __, button) => showInvestigationQueue(button),
    'reset-portfolio': () => {
      if (!portfolioDemo || !window.confirm('Reset this demo session and return to the original scenario?')) return;
      for (const key of Object.keys(sessionStorage)) if (key.startsWith(portfolioStateKey)) sessionStorage.removeItem(key);
      location.reload();
    },
    'resume-queue-case': (id, _, button) => resumeQueueCase(id, button),
    'dismiss-investigation-update': () => {
      if (!preview) return;
      preview.showQueueUpdate = false;
      renderInvestigationUpdate();
      viewport.focus({ preventScroll: true });
    },
    'handoff-summary': (_, __, button) => handoffSummary(button),
    'handoff-saved-view': () => {
      if (!preview?.handoff) return;
      engine.cancel();
      preview.workspace = copy(preview.handoff.workspace);
      if (dialog.open) dialog.close();
      refresh();
      persist();
    },
    'quick-checkpoint': () => {
      const ws = workspace();
      const w = ws.windows.find(item => item.id === ws.activeWindowId && !item.hidden);
      const context = baseContext(w ?? {}, ws);
      const asset = data.assetById.get(context.assetId);
      const finding = data.findingById.get(context.findingId);
      const record = w && catalog[w.type].selection === 'assetId' ? asset?.name : finding?.id ?? asset?.name;
      saveCheckpoint(`${record || ws.name} · ${serviceLabel(context)}`);
    },
    'preview-checkpoint': key => {
      const checkpoint = trail().find(item => item.id === key);
      if (!checkpoint) return;
      engine.cancel();
      persistClarification(false);
      preview = copy(checkpoint);
      dialog.close();
      refresh();
    },
    'return-current': () => {
      engine.cancel();
      persistClarification(false);
      preview = undefined;
      if (dialog.open) dialog.close();
      setCameraIfNeeded();
      refresh();
    },
    'restore-checkpoint': () => restoreCheckpoint(preview),
    'restore-latest-checkpoint': () => restoreCheckpoint(trail().at(-1)),
    lens: (_, __, button) => {
      if (preview) return;
      const ws = workspace();
      if (ws.lens) {
        delete ws.lens;
        refresh();
        persist();
      } else if (ws.context.findingId) {
        selectLens(ws.context.findingId);
      } else {
        showDialog('Choose an Impact Lens finding', `<form data-form="lens"><label>Open synthetic finding<select name="finding">
          ${data.findings.filter(f => statusOf(f, revision()) === 'open').map(f => selectOption(f.id, f.id + ' · ' + f.title)).join('')}
          </select></label><button class="primary">Apply Impact Lens</button></form>`, button);
      }
    },
    'lens-finding': selectLens,
    'inspect-lens': () => {
      const finding = lens();
      if (!finding) return;
      selectRecord(null, 'finding', finding.id, false);
      openWindow('findingDetails', null, { focus: true });
    },
    investigate: () => {
      if (preview) return;
      let a, b;
      layout(() => {
        a = openWindow('exposure', null, { batch: true, filters: { list: true } });
        b = openWindow('findingDetails', a, { batch: true });
      });
      engine.center(bounds([a, b]), true);
    },
    service: (key, w) => setContext(w, { serviceIds: key ? [key] : [] }),
    'select-finding': (key, w) => selectRecord(w, 'finding', key),
    'open-finding-details': (key, w) => {
      selectRecord(w, 'finding', key, false);
      const point = w && { x: w.x, y: w.y + w.h + 5 };
      openWindow('findingDetails', w, portfolioDemo ? { point } : { focus: true });
    },
    'select-asset': (key, w) => {
      selectRecord(w, 'asset', key, false);
      if (w?.type !== 'inventory') openWindow('assetInspector', w);
    },
    'open-context': (type, w) => openWindow(type, w, type === 'changesVerification' ? { filters: { assetEvents: undefined } } : {}),
    'asset-context-open': (type, w) => openWindow(type, w),
    'asset-menu': (key, w, button) => openAssetMenu(key, w, button),
    peek: (key, w, button) => {
      const a = data.assetById.get(key);
      if (!a) return;
      const found = data.findingsByAsset.get(key) ?? [];
      showDialog(a.name, `<p class="muted">Asset peek · Synthetic</p>${pair('Type', escape(a.type))}
        ${pair('Service', escape(data.serviceById.get(a.serviceId)?.name))}
        ${pair('Owner', escape(a.owner))}
        ${pair('Assessment', escape(a.assessment))}
        ${found.map(f => pair(escape(f.id + ' · ' + f.title), badge(f.severity))).join('') || empty('No modeled findings.')}
        <div class="inline controls">${action('open-asset', 'Open inspector', key, `class="primary" data-origin="${attr(w?.id ?? '')}"`)}
        ${action('compare', 'Compare pinned', key, `data-origin="${attr(w?.id ?? '')}"`)}</div>`, button);
    },
    'open-asset': (key, w) => {
      dialog.close();
      selectRecord(w, 'asset', key, false);
      openWindow('assetInspector', w);
    },
    'related-findings': (key, w) => {
      dialog.close();
      selectRecord(w, 'asset', key, false);
      openWindow('assetInspector', w, { filters: { tab: 'Findings' } });
    },
    'asset-dependencies': (key, w) => {
      selectRecord(w, 'asset', key, false);
      openWindow('dependencies', w);
    },
    'asset-events': (key, w) => {
      selectRecord(w, 'asset', key, false);
      openWindow('changesVerification', w, { filters: { assetEvents: key } });
    },
    compare: (key, w) => {
      const a = data.assetById.get(key);
      if (!a) return;
      dialog.close();
      openWindow('assetInspector', w, { pin: true, comparisonFor: w?.type === 'assetInspector' ? w.id : undefined,
        context: { assetId: key, serviceIds: [a.serviceId], findingId: undefined } });
    },
    'select-comparison-asset': (key, w) => {
      const asset = data.assetById.get(key);
      const peer = w && comparisonPeer(w);
      if (!asset || !w || peer?.comparisonFor !== w.id) return;
      const context = effectiveContext(w, workspace());
      const scope = matchesScope(asset, context) ? {} : { serviceIds: [asset.serviceId] };
      w.localFilters.tab = peer.localFilters.tab = 'Details';
      peer.localFilters.differencesOnly ??= true;
      setContext(w, { ...scope, assetId: asset.id });
    },
    'exposure-critical': (_, w) => changeFilter(w, { list: true, severity: 'Critical' }),
    'exposure-toggle': (_, w) => changeFilter(w, { list: !w.localFilters.list }),
    'inspector-tab': (tab, w) => {
      const peer = w && tab === 'Details' ? comparisonPeer(w) : undefined;
      if (peer) peer.localFilters.tab = tab;
      changeFilter(w, { tab });
    },
    'comparison-differences': (_, w) => {
      if (!w) return;
      const pin = comparisonPin(w, comparisonPeer(w));
      if (pin) changeFilter(pin, { differencesOnly: !pin.localFilters.differencesOnly });
    },
    'expand-dependencies': (_, w) => changeFilter(w, { expanded: !w.localFilters.expanded }),
    'coverage-breakdown': (_, w) => changeFilter(w, { breakdown: !w.localFilters.breakdown }),
    'all-events': (_, w) => changeFilter(w, { allEvents: !w.localFilters.allEvents }),
    'clear-asset-events': (_, w) => changeFilter(w, { assetEvents: undefined }),
    'gap-list': (_, w) => openWindow('inventory', w, { filters: { gap: true, query: '' } }),
    'clear-gap': (_, w) => changeFilter(w, { gap: false }),
    sort: (sort, w) => changeFilter(w, { sort, descending: w.localFilters.sort === sort && !w.localFilters.descending }),
    'table-options': (_, w, button) => {
      if (preview || !w) return;
      showDialog('Inventory options', `<form data-form="inventory" data-id="${w.id}">
        <label>Row spacing<select name="density">${['compact', 'standard', 'comfortable'].map(x => selectOption(x, x, w.density)).join('')}</select></label>
        <label>Additional column<select name="extra">${[['', 'Automatic'], ['serviceId', 'Service'], ['owner', 'Owner'], ['region', 'Region'],
          ['provider', 'Provider'], ['observedAt', 'Observed time']].map(([x, title]) => selectOption(x, title, w.localFilters.extra ?? '')).join('')}</select></label>
        <button class="primary">Apply options</button></form>`, button);
    },
    'case-step': key => mutateCase(key, 'step')
  };

  function changeFilter(w, filter) {
    if (!w || preview) return;
    if ('query' in filter || 'sort' in filter || 'gap' in filter) {
      document.getElementById('window-' + w.id)?.querySelector('.virtual')?.scrollTo(0, 0);
    }
    Object.assign(w.localFilters, filter);
    renderWindows();
    persist();
  }
  function mutateCase(key, action, value, origin) {
    if (preview) return;
    const next = advanceCase(data, currentState().revision, key, action, value);
    if (next === currentState().revision) return;
    currentState().revision = next;
    renderWindows();
    persist();
    if (action === 'decision') toast('Local synthetic decision saved.');
    if (action === 'verify') {
      document.getElementById('window-' + origin)?.querySelector('.window-content').scrollTo(0, 0);
      toast(next.cases[key].verification === 'passed' ? 'Demo verification passed.' : 'Demo verification failed. Finding remains open.');
    }
  }

  function workspaceSubmit(form) {
    const ws = active();
    const name = String(form.get('name') ?? '').trim();
    switch (promptMode) {
      case 'reset': {
        dialog.close();
        const next = newWorkspace(ws.name);
        return layout(() => applyLayout(ws, layoutState(next)));
      }
      case 'remove': {
        if (currentState().workspaces.length < 2) return;
        currentState().workspaces = currentState().workspaces.filter(w => w !== ws);
        currentState().checkpoints = currentState().checkpoints.filter(c => c.workspace.id !== ws.id);
        history.delete(ws.id);
        return switchWorkspace(currentState().workspaces[0].id);
      }
      default: {
        if (!name) return;
        if (promptMode === 'rename') {
          ws.name = name;
          dialog.close();
          refresh();
          return persist();
        }
        const next = promptMode === 'duplicate' ? { ...copy(ws), id: id(), name } : newWorkspace(name, form.get('preset'));
        // Window IDs also key scroll positions and DOM elements, so duplicated workspaces own independent IDs.
        if (promptMode === 'duplicate') {
          const keys = new Map(next.windows.map(w => [w.id, id()]));
          next.windows.forEach(w => {
            w.id = keys.get(w.id);
            if (w.comparisonFor) w.comparisonFor = keys.get(w.comparisonFor);
          });
          next.activeWindowId = keys.get(next.activeWindowId);
          next.zoneIds = Object.fromEntries(Object.entries(next.zoneIds).map(([key, zone]) => [keys.get(key), zone]));
        }
        currentState().workspaces.push(next);
        switchWorkspace(next.id);
      }
    }
  }
  app.addEventListener('change', event => {
    if (event.target.id === 'shared-service') setContext(null, { serviceIds: event.target.value ? [event.target.value] : [] });
    if (event.target.id === 'lens-select') selectLens(event.target.value);
    if (event.target.dataset.filter && event.target.tagName === 'SELECT') {
      const w = workspace().windows.find(w => w.id === event.target.closest('.window')?.dataset.window);
      changeFilter(w, { [event.target.dataset.filter]: event.target.value });
    }
  });
  let queryTimer;
  document.addEventListener('input', event => {
    if (event.target.matches('[data-comparison-query]')) {
      const input = event.target;
      const w = workspace().windows.find(w => w.id === input.closest('.window')?.dataset.window);
      const peer = w && comparisonPeer(w);
      if (!w || peer?.comparisonFor !== w.id) return;
      const query = input.value.trim();
      const results = input.nextElementSibling;
      results.hidden = !query;
      if (!query) { results.replaceChildren(); return; }
      const pinnedId = baseContext(peer, workspace()).assetId;
      const matches = searchRecords(data.assetSearch, query).filter(a => a.id !== pinnedId).slice(0, 5);
      results.innerHTML = matches.map(a => action('select-comparison-asset',
        `${escape(a.name)} <small>${escape(data.serviceById.get(a.serviceId)?.name)}</small>`, a.id)).join('') || empty('No matching assets.');
    }
    if (event.target.id === 'command-query') {
      search(event.target.value);
    }
    if (event.target.dataset.filter === 'query') {
      const w = workspace().windows.find(w => w.id === event.target.closest('.window')?.dataset.window);
      clearTimeout(queryTimer);
      queryTimer = setTimeout(() => {
        if (workspace().windows.includes(w)) changeFilter(w, { query: event.target.value });
      }, 110);
    }
  });
  dialog.addEventListener('change', event => {
    if (event.target.matches('[data-owner-observation]') && preview?.demoRole === 'owner') {
      const form = event.target.form;
      const observation = ownerEvidenceOptions(preview.handoff).find(item => item.id === event.target.value);
      const values = { evidence: observation?.evidence, source: observation?.source, observedAt: observation?.observedAt.slice(0, 16) };
      for (const [field, value] of Object.entries(values)) {
        form.elements[field].value = value ?? '';
        form.elements[field].readOnly = Boolean(observation);
      }
      return;
    }
    if (event.target.matches('[data-auto-attach-reply]')) {
      void attachOwnerReply(event.target);
      return;
    }
    if (event.target.matches('[data-observation-scenario]') && preview?.handoff) {
      const scenario = event.target.value;
      const sent = sentObservation(preview.handoff);
      if (!sent || !Object.hasOwn(observationScenarios, scenario)) return;
      preview.observationScenario = scenario;
      dialog.querySelector('[data-observation-comparison]').innerHTML = observationComparisonMarkup(sent, scenario, preview.conflictCheck, !preview.liveRequest);
      return;
    }
    if (event.target.matches('[data-conflict-check-scenario]') && preview?.handoff) {
      const scenario = event.target.value;
      if (!Object.hasOwn(conflictCheckScenarios, scenario)) return;
      preview.conflictCheck = { scenario };
      dialog.querySelector('[data-conflict-check-result]').replaceChildren();
      return;
    }
    const group = workspace().groups[event.target.dataset.groupService];
    if (!group || preview) return;
    group.context.serviceIds = event.target.value ? [event.target.value] : [];
    refresh();
    persist();
  });
  document.addEventListener('submit', event => {
    const type = event.target.dataset.form;
    if (!type) return;
    event.preventDefault();
    if (type === 'export-owner-reply' && dialog.contains(event.target)) return exportOwnerReply(event.target);
    if (type === 'record-later-evidence' && dialog.contains(event.target)) {
      if (preview?.liveRequest) return submitDemoAction(event.target, { action: 'later-evidence' });
      if (recordLaterObservation(preview)) {
        persist();
        updateClarificationReview();
      }
      return;
    }
    if (type === 'review-clarification' && dialog.contains(event.target)) return reviewClarification(event.target, event.submitter?.value);
    if (type === 'clarification-treatment' && dialog.contains(event.target)) return runClarificationSimulation(event.target, 'step');
    if (type === 'clarification-verify' && dialog.contains(event.target)) return runClarificationSimulation(event.target, 'verify');
    if (type === 'conflict-check') {
      if (!preview?.handoff || preview.observationScenario !== 'conflict' || !dialog.contains(event.target)) return;
      const sent = sentObservation(preview.handoff);
      const scenario = new FormData(event.target).get('scenario');
      const result = sent && runConflictCheck(sent, scenario);
      if (!result) return;
      preview.conflictCheck = { scenario, result };
      dialog.querySelector('[data-conflict-check-result]').innerHTML = conflictCheckResultMarkup(result, true, !preview.liveRequest);
      return;
    }
    if (preview) return;
    const form = new FormData(event.target);
    const key = event.target.dataset.id;
    const w = workspace().windows.find(w => w.id === key);
    switch (type) {
      case 'export-handoff':
      case 'import-handoff': {
        const error = event.target.querySelector('[data-handoff-error]');
        error.textContent = '';
        Promise.resolve().then(() => type === 'export-handoff' ? exportHandoff(event.target) :
          importHandoff(event.target, event.submitter?.value === 'investigator'))
          .catch(failure => { error.textContent = failure.message; });
        break;
      }
      case 'workspace': workspaceSubmit(form); break;
      case 'lens': dialog.close(); selectLens(form.get('finding')); break;
      case 'group': {
        const name = form.get('name').trim();
        if (!name) return;
        const service = form.get('service');
        layout(() => { workspace().groups[id()] = { name, context: { ...copy(workspace().context), serviceIds: service ? [service] : [] } }; });
        groups();
        break;
      }
      case 'assign-group':
        if (!w) break;
        dialog.close();
        layout(() => {
          w.groupId = form.get('group') || undefined;
          w.contextMode = w.groupId ? 'group' : 'shared';
          delete w.pinned;
        });
        break;
      case 'assign-zone':
        if (!w) break;
        dialog.close();
        layout(() => { workspace().zoneIds[w.id] = form.get('zone'); });
        break;
      case 'local-scope':
        if (!w) break;
        dialog.close();
        layout(() => {
          const service = form.get('service');
          w.pinned = { ...copy(baseContext(w, workspace())), serviceIds: service ? [service] : [] };
          w.contextMode = 'pinned';
        });
        break;
      case 'geometry':
        if (!w) break;
        dialog.close();
        layout(() => { for (const key of ['x', 'y', 'w', 'h']) w[key] = Number(form.get(key)); });
        break;
      case 'inventory':
        if (!w) break;
        dialog.close();
        w.density = form.get('density');
        changeFilter(w, { extra: form.get('extra') });
        break;
      case 'checkpoint':
        if (!form.get('label').trim()) break;
        saveCheckpoint(form.get('label').trim(), form.get('note').trim());
        trailDialog();
        break;
      case 'decision': mutateCase(key, 'decision', form.get('decision')); break;
      case 'verify': mutateCase(key, 'verify', form.get('outcome'), event.target.closest('.window')?.dataset.window); break;
    }
  });
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button) {
      if (!menu.contains(event.target)) hideMenu();
      const row = event.target.closest('tr[data-asset]');
      if (row && !preview) {
        const w = workspace().windows.find(w => w.id === row.closest('.window')?.dataset.window);
        selectRecord(w, 'asset', row.dataset.asset, false);
      }
      return;
    }
    if (button.disabled) return;
    const { action: key, value, origin } = button.dataset;
    const fromMenu = menu.contains(button);
    const windowId = origin || button.closest('.window')?.dataset.window ||
      (['focus-window', 'pin', 'hide', 'duplicate-window', 'geometry', 'local-scope', 'assign-group', 'assign-zone', 'snapshot-window'].includes(key) ? value : null);
    const w = workspace().windows.find(w => w.id === windowId);
    const point = contextPoint;
    if (fromMenu) hideMenu();
    if (preview && !['close-dialog', 'workspaces', 'switch-workspace', 'trail', 'preview-checkpoint', 'return-current', 'restore-checkpoint',
      'fit', 'zoom-in', 'zoom-out', 'zoom-reset', 'focus-window', 'focus-active', 'focus-zone', 'pointer', 'pan',
      'handoff', 'handoff-summary', 'handoff-saved-view', 'export-owner-request', 'send-demo-request', 'demo-inbox', 'open-demo-request',
      'investigation-queue', 'resume-queue-case', 'dismiss-investigation-update', 'reset-portfolio'].includes(key)) return;
    commands[key]?.(value, w, fromMenu ? menuOrigin : button, point);
  });
  viewport.addEventListener('contextmenu', event => {
    if (event.target.closest('.rail,.dock,.minimap,.lens-bar,.preview-bar,.investigation-update')) return;
    event.preventDefault();
    if (preview) return;
    const point = { x: event.clientX, y: event.clientY };
    const windowElement = event.target.closest('.window');
    const row = event.target.closest('tr[data-asset]');
    const w = workspace().windows.find(w => w.id === windowElement?.dataset.window);
    if (row) return openAssetMenu(row.dataset.asset, w, row.querySelector('button'), point);
    if (w) return openWindowMenu(w, windowElement.querySelector('[data-action="window-menu"]'), point);
    contextPoint = engine.project(engine.coords(event));
    showMenu('<div class="menu-label">Add window</div>' +
      Object.entries(catalog).map(([type, item]) => action('add-window', icon(item.icon) + escape(item.title), type)).join('') +
      '<hr>' + action('fit', 'Fit all windows') + action('zones', workspace().zones ? 'Hide work zones' : 'Show work zones') +
      action('undo', 'Undo layout', '', historyFor().undo.length ? '' : 'disabled'), viewport, point);
  });
  document.addEventListener('pointerdown', event => {
    if (!menu.hidden && !menu.contains(event.target)) hideMenu();
  });
  document.addEventListener('keydown', event => {
    if (!menu.hidden && event.key === 'Escape') { event.preventDefault(); hideMenu(true); return; }
    if (!menu.hidden && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const items = [...menu.querySelectorAll('button:not(:disabled)')];
      const index = items.indexOf(document.activeElement);
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
        (index + (event.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      items[target]?.focus();
      return;
    }
    const typing = event.target.closest('input,textarea,select,[contenteditable]');
    if (event.target.id === 'command-query' && event.key === 'ArrowDown') {
      event.preventDefault();
      dialog.querySelector('#search-results button')?.focus();
    }
    if (event.target.matches('[data-comparison-query]') && ['ArrowDown', 'Enter'].includes(event.key)) {
      event.preventDefault();
      const first = event.target.nextElementSibling.querySelector('button');
      if (event.key === 'Enter') first?.click();
      else first?.focus();
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !preview) {
      event.preventDefault();
      showSearch();
      return;
    }
    if (typing || dialog.open) return;
    if ((event.metaKey || event.ctrlKey) && ['z', 'y'].includes(event.key.toLowerCase()) && !preview) {
      event.preventDefault();
      undo(event.shiftKey || event.key.toLowerCase() === 'y' ? 'redo' : 'undo');
    }
    if (event.key === 'Escape' && workspace().lens && !preview) commands.lens();
    if (event.target === viewport && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const camera = workspace().camera;
      engine.go({ ...camera, x: camera.x + (event.key === 'ArrowLeft' ? 48 : event.key === 'ArrowRight' ? -48 : 0),
        y: camera.y + (event.key === 'ArrowUp' ? 48 : event.key === 'ArrowDown' ? -48 : 0) }, false);
    }
    const scroller = event.target.closest('.virtual');
    if (scroller && ['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) {
      const w = scroller.closest('.window');
      const view = virtual.get(w.dataset.window);
      if (!view.rows.length) return;
      event.preventDefault();
      const current = event.target.closest('tr')?.dataset.asset;
      const index = current ? view.rows.findIndex(row => row.id === current) : Math.floor(scroller.scrollTop / view.rowHeight);
      const page = Math.floor(scroller.clientHeight / view.rowHeight);
      const step = { ArrowUp: -1, ArrowDown: 1, PageUp: -page, PageDown: page }[event.key];
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? view.rows.length - 1 :
        Math.min(view.rows.length - 1, Math.max(0, index + step));
      if (next * view.rowHeight < scroller.scrollTop || (next + 2) * view.rowHeight > scroller.scrollTop + scroller.clientHeight) {
        scroller.scrollTop = next * view.rowHeight;
        updateVirtual(w, scroller);
      }
      scroller.querySelector(`[data-asset="${view.rows[next].id}"] button`)?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') persistClarification(true);
  });
  document.addEventListener('prism-benchmark-reset', () => {
    persist();
    engine.cancel();
    preview = undefined;
    const fresh = newWorkspace('Benchmark');
    trialState = { active: fresh.id, workspaces: [fresh], checkpoints: [], revision: copy(emptyRevision) };
    setCameraIfNeeded();
    refresh();
  });
  document.addEventListener('prism-benchmark-return', () => {
    if (!trialState) return;
    engine.cancel();
    trialState = undefined;
    preview = undefined;
    refresh();
  });
  if (!portfolioDemo) mountBenchmark('workspace');
  setCameraIfNeeded();
  refresh();
  persist();
  if (preview?.clarification) handoffSummary();
  if (savedClarification.error || error) toast(savedClarification.error ?? error);
  if (!inHandoffStudy) {
    let remembered;
    try {
      remembered = JSON.parse(sessionStorage.getItem(prefix + demoSessionKey) ?? storage.getItem(demoSessionKey));
    } catch { /* The inbox can still reopen the request. */ }
    if (remembered?.id && ['investigator', 'owner'].includes(remembered.role)) {
      const initial = preview;
      void openDemoRequest(remembered.id).then(entry => {
        if (preview === initial && !trialState) activateDemoRequest(entry, remembered.role);
      }).catch(failure => toast(failure.message));
    }
  }
}
