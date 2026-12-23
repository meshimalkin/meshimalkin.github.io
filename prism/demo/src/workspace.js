import { emptyRevision } from './data.js';

export const catalog = {
  overview: { title: 'Cloud overview', icon: 'cloud', domain: 'Environment', w: 370, h: 306, zone: 'Monitor' },
  exposure: { title: 'Exposure', icon: 'shield', domain: 'Risk', w: 372, h: 470, zone: 'Investigate' },
  inventory: { title: 'Asset inventory', icon: 'table', domain: 'Environment', w: 370, h: 322, zone: 'Investigate' },
  riskHistory: { title: 'Risk history', icon: 'activity', domain: 'Risk', w: 352, h: 288, zone: 'Monitor' },
  coverage: { title: 'Security coverage', icon: 'circle', domain: 'Environment', w: 372, h: 222, zone: 'Verify' },
  changesVerification: { title: 'Changes & verification', icon: 'history', domain: 'Response', w: 352, h: 296, zone: 'Verify' },
  assetInspector: { title: 'Asset inspector', icon: 'box', domain: 'Environment', w: 370, h: 340, zone: 'Investigate', selection: 'assetId' },
  findingDetails: { title: 'Finding details', icon: 'file', domain: 'Risk', w: 390, h: 424, zone: 'Investigate', selection: 'findingId' },
  attackPaths: { title: 'Attack paths', icon: 'branch', domain: 'Relationships', w: 390, h: 270, zone: 'Investigate', selection: 'findingId' },
  dependencies: { title: 'Dependencies', icon: 'branch', domain: 'Relationships', w: 370, h: 310, zone: 'Investigate', selection: 'assetId' },
  ownership: { title: 'Ownership', icon: 'users', domain: 'Response', w: 340, h: 300, zone: 'Remediate', selection: 'assetId' },
  remediation: { title: 'Remediation plan', icon: 'check', domain: 'Response', w: 390, h: 390, zone: 'Remediate', selection: 'findingId' }
};
export const initialContext = () => ({ serviceIds: [], environment: 'Production' });
export const id = () => crypto.randomUUID();
export const copy = value => structuredClone(value);
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function makeWindow(type, x, y, z = 0) {
  const { w, h } = catalog[type];
  return { id: id(), type, x, y, w, h, z, hidden: false, contextMode: 'shared',
    localFilters: {}, density: 'standard', dataMode: 'live' };
}
export function newWorkspace(name, preset = 'monitor') {
  const layout = {
    monitor: [['overview', 0, 0], ['exposure', 394, 0], ['riskHistory', 790, 0],
      ['inventory', 0, 330], ['coverage', 394, 494], ['changesVerification', 790, 312]],
    investigate: [['inventory', 0, 0], ['findingDetails', 394, 0], ['assetInspector', 808, 0],
      ['dependencies', 0, 346]],
    remediate: [['remediation', 0, 0], ['changesVerification', 414, 0], ['ownership', 790, 0]],
    empty: []
  }[preset];
  return { id: id(), name, windows: layout.map(([type, x, y], z) => makeWindow(type, x, y, z)),
    camera: null, context: initialContext(), groups: {}, zoneIds: {}, zones: false };
}
export function bounds(windows) {
  const visible = windows.filter(w => !w.hidden);
  if (!visible.length) return { x: 0, y: 0, w: 300, h: 200 };
  const x = Math.min(...visible.map(w => w.x));
  const y = Math.min(...visible.map(w => w.y));
  return { x, y, w: Math.max(...visible.map(w => w.x + w.w)) - x,
    h: Math.max(...visible.map(w => w.y + w.h)) - y };
}
export function zoomAt(camera, scale, x, y) {
  scale = clamp(scale, .2, 1.8);
  return { x: x - (x - camera.x) * scale / camera.scale, y: y - (y - camera.y) * scale / camera.scale, scale };
}
export function frameCamera(box, width, height, focus = false) {
  const left = width > 680 ? 94 : 18;
  const right = width > 680 ? 60 : 18;
  const scale = clamp(Math.min((width - left - right) / box.w, (height - 112) / box.h), .2, focus ? 1.32 : 1);
  const top = height < 420 ? 14 : 28;
  return { x: left + (width - left - right - box.w * scale) / 2 - box.x * scale,
    y: top + (height - 112 - box.h * scale) / 2 - box.y * scale, scale };
}
export function levelFor(scale, old) {
  const thresholds = [.35, .7, 1.25];
  if (old == null) return thresholds.filter(n => scale >= n).length;
  while (old < 3 && scale >= thresholds[old] + .05) old++;
  while (old > 0 && scale < thresholds[old - 1] - .05) old--;
  return old;
}
export function nearby(windows, box, point) {
  const gap = 24;
  const occupied = windows.filter(w => !w.hidden);
  const free = (x, y) => occupied.every(w =>
    x + box.w + gap <= w.x || x >= w.x + w.w + gap || y + box.h + gap <= w.y || y >= w.y + w.h + gap);
  if (free(point.x, point.y)) return point;
  const positions = occupied.flatMap(w => [
    { x: w.x + w.w + gap, y: point.y }, { x: w.x - box.w - gap, y: point.y },
    { x: point.x, y: w.y + w.h + gap }, { x: point.x, y: w.y - box.h - gap },
    { x: w.x + w.w + gap, y: w.y }, { x: w.x, y: w.y + w.h + gap }
  ]);
  return positions.filter(p => free(p.x, p.y))
    .sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y))[0]
    ?? { x: bounds(occupied).x + bounds(occupied).w + gap, y: point.y };
}
export function baseContext(window, workspace) {
  if (window.contextMode === 'pinned' && window.pinned) return window.pinned;
  if (window.contextMode === 'group' && workspace.groups[window.groupId]) return workspace.groups[window.groupId].context;
  return workspace.context;
}
export function effectiveContext(window, workspace) {
  const base = baseContext(window, workspace);
  return workspace.lens && window.contextMode !== 'pinned' ? { ...base, serviceIds: [] } : base;
}
export function compatible(window, type, origin, target, workspace, override) {
  if (window.type !== type || window.contextMode === 'pinned') return false;
  if ((origin?.contextMode === 'group' ? origin.groupId : undefined) !== (window.contextMode === 'group' ? window.groupId : undefined)) return false;
  const context = baseContext(window, workspace);
  return !override || (context.environment === target.environment &&
    context.serviceIds.join() === target.serviceIds.join() &&
    ['findingId', 'assetId'].every(key => !target[key] || context[key] === target[key]));
}
export function layoutState(workspace) {
  return copy({ windows: workspace.windows, groups: workspace.groups, zones: workspace.zones, zoneIds: workspace.zoneIds });
}
export function applyLayout(workspace, next) {
  // Layout history may restore membership and pins. Preserve live selections and filters on surviving windows.
  const current = new Map(workspace.windows.map(w => [w.id, w]));
  const groups = Object.fromEntries(Object.entries(next.groups).map(([key, group]) =>
    [key, { ...group, context: workspace.groups[key]?.context ?? group.context }]));
  Object.assign(workspace, copy(next), { groups });
  for (const w of workspace.windows) {
    const live = current.get(w.id);
    if (!live) continue;
    Object.assign(w, { localFilters: live.localFilters, density: live.density,
      dataMode: live.dataMode, snapshot: live.snapshot });
  }
}

export const storageKey = 'prism-workspace-v1';
function validContext(context) {
  return context && Array.isArray(context.serviceIds) && context.serviceIds.every(value => typeof value === 'string') &&
    context.environment === 'Production';
}
function validWorkspace(ws) {
  return ws && typeof ws.id === 'string' && typeof ws.name === 'string' && validContext(ws.context) &&
    (!ws.camera || ([ws.camera.x, ws.camera.y, ws.camera.scale].every(Number.isFinite) && ws.camera.scale >= .2 && ws.camera.scale <= 1.8)) &&
    ws.groups && Object.values(ws.groups).every(group => group && typeof group.name === 'string' && validContext(group.context)) &&
    ws.zoneIds && (!ws.lens || (typeof ws.lens.findingId === 'string' && validContext(ws.lens.previousContext))) &&
    Array.isArray(ws.windows) && ws.windows.every(w => w && typeof w.id === 'string' && Object.hasOwn(catalog, w.type) &&
      [w.x, w.y, w.w, w.h, w.z].every(Number.isFinite) && w.w >= 260 && w.h >= 150 && w.localFilters &&
      (w.dataMode !== 'snapshot' || (w.snapshot && validRevision(w.snapshot.revision) && Number.isFinite(+new Date(w.snapshot.capturedAt)))) &&
      ['shared', 'group', 'pinned'].includes(w.contextMode) && (w.contextMode !== 'pinned' || validContext(w.pinned)));
}
function validRevision(revision) {
  return revision && typeof revision.id === 'string' && revision.cases && Array.isArray(revision.events) &&
    Object.values(revision.cases).every(entry => entry && Number.isInteger(entry.completed) &&
      ['pending', 'passed', 'failed'].includes(entry.verification));
}
export function loadState(storage, initialWorkspace = () => newWorkspace('Production')) {
  const create = () => {
    const workspace = initialWorkspace();
    return { version: 1, active: workspace.id, workspaces: [workspace], checkpoints: [], revision: copy(emptyRevision) };
  };
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return { state: create() };
    const state = JSON.parse(raw);
    if (state?.version !== 1 || !Array.isArray(state.workspaces) || !state.workspaces.every(validWorkspace) ||
      !state.workspaces.some(w => w.id === state.active) || !Array.isArray(state.checkpoints) ||
      !state.checkpoints.every(c => c && validWorkspace(c.workspace) && validRevision(c.revision)) ||
      !validRevision(state.revision)) throw new Error('Invalid workspace');
    return { state };
  } catch {
    return { state: create(), error: 'Saved workspace could not be read. A fresh local workspace is ready.' };
  }
}
export function saveState(storage, state) {
  try {
    storage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
