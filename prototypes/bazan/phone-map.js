/* One live map for every phone: work owner, manager, warehouse and viewer.
   Same roads and colours as the desktop map. Drag to move, pinch or +/− to zoom, "me" to find yourself, tap a road.
   Each page keeps its own state object { vb, hint, moved } and decides what a tap opens. */
window.BzMap = (function () {
  'use strict';
  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };
  const COL = { closed: '#F04E4E', planned: '#8E7CF6', ghost: '#7C84A0', fixed: '#FF8A3D' };
  const TAG = { closed: ['closed', 'Closed'], planned: ['planned', 'Coming up'], fixed: ['fixed', 'Reopened'], ghost: ['back', 'Waiting for OK'] };

  // only: who sees it (a request that isn't approved yet is not on everyone's map)
  const ROADS = [
    { id: 'c5', st: 'closed', em: true, road: ['B84', 'B85'], t: 'Gas smell near B84', s: 'Emergency · closed since 09:05', go: 'Keep away. Drive around by B83 → B73.', who: 'Operations · Kobi L.' },
    { id: 'c1', st: 'closed', road: ['B105', 'B95'], t: 'Pipe leak near T-204', s: 'Closed until today 14:00', go: 'Drive around by B914 → B95.', who: 'Pipe team 2 · David I.' },
    { id: 'c2', st: 'fixed', road: ['B103', 'B101'], t: 'Street lights fixed', s: 'Open again since yesterday 17:20', go: 'Open. Drive slowly, the crew may still be there.', who: 'Electric team' },
    { id: 'c4', st: 'planned', road: ['B11D', 'B11E'], t: 'Tank cleaning prep', s: 'Closes today 20:00–23:00', go: 'Open now. After 20:00, use B10C → B10D.', who: 'Tank crew' },
    { id: 'j3', st: 'planned', road: ['B10D', 'B914'], t: 'Valve swap at polymer silos', s: 'Closes tomorrow 07:00–12:00', go: 'Open today. Tomorrow, use B10C → B913.', who: 'Pipe team 2 · David I.' },
    { id: 'c3', st: 'planned', road: ['B74', 'B75'], t: 'Road resurfacing', s: 'Closes Wed 26/05 · all day', go: 'Open now. On Wednesday, use B73 → B83.', who: 'Contractor' },
    { id: 'j2', st: 'ghost', road: ['B104', 'B94'], t: 'Lighting check, west gate road', s: 'Sent back · not on everyone’s map yet', go: 'Open. Nothing changes until Moran says yes.', who: 'David I.', only: ['owner', 'manager'] }
  ];
  const GATE = [34.4, 34];
  const roads = lens => ROADS.filter(r => !r.only || r.only.includes(lens));
  const road = id => ROADS.find(r => r.id === id);

  const vbStr = v => { const h = v.w * 1.8; return `${v.cx - v.w / 2} ${v.cy - h / 2} ${v.w} ${h}`; };
  const clamp = v => { v.w = Math.max(16, Math.min(70, v.w)); v.cx = Math.max(-5, Math.min(65, v.cx)); v.cy = Math.max(-5, Math.min(45, v.cy)); };

  // o: { lens, vb, sel, you: [x, y] }
  function svg(o) {
    let s = `<svg id="pm" class="pm" viewBox="${vbStr(o.vb)}" preserveAspectRatio="xMidYMid slice"><rect x="-40" y="-60" width="150" height="170" fill="#EEF1F6"/>`;
    for (const [n, x, y, w, h, c, lx, ly] of [['BAZAN', -3.5, -3.5, 43.5, 23.5, '#3461FF', 20, -2.1], ['CAOL', 40, -3.5, 23.5, 47, '#22A565', 52, -2.1], ['GADIV', -3.5, 20, 43.5, 23.5, '#8E7CF6', 20, 42.9]])
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.4" fill="${c}" fill-opacity=".06"/><text class="pz" x="${lx}" y="${ly}" fill="${c}">${n}</text>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.6}" y="${YS[r] + 1.6}" width="6.8" height="6.8" rx=".7" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.3"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="1.9"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.3"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="1.9"/>`;
    s += `<text class="pl" x="5" y="25.4">Warehouse</text><text class="pl" x="25" y="35.4">Fire station</text><circle cx="55" cy="15" r="2.2" fill="#fff" stroke="#C9CFDC" stroke-width=".2"/><text class="pl" x="55" y="15.4">T-204</text>`;
    for (const r of roads(o.lens)) {
      const a = node(r.road[0]), b = node(r.road[1]), sel = o.sel === r.id, dashed = r.st === 'planned' || r.st === 'ghost', dash = dashed ? ` stroke-dasharray="1 .7"` : '';
      const ln = (stroke, w, extra = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${stroke}" stroke-width="${w}"${extra}/>`;
      s += `<g class="pr" data-proad="${r.id}">${sel ? ln(COL[r.st], 4.2, ' stroke-opacity=".22" stroke-linecap="round"') : ''}${ln('transparent', 5)}${ln(COL[r.st], r.st === 'closed' ? 1.9 : 1.4, ` stroke-linecap="${dashed ? 'butt' : 'round'}"${dash}`)}`;
      if (r.st === 'closed') for (const p of [a, b]) s += `<circle cx="${p[0] + (b[0] - a[0]) * (p === a ? .14 : -.14)}" cy="${p[1] + (b[1] - a[1]) * (p === a ? .14 : -.14)}" r=".7" fill="#FF8A3D" stroke="#fff" stroke-width=".25"/>`;
      if (r.st === 'fixed') s += `<circle cx="${(a[0] + b[0]) / 2}" cy="${(a[1] + b[1]) / 2}" r="1" fill="#FF8A3D" stroke="#fff" stroke-width=".3"/>`;
      if (r.em) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 2.6; s += `<g class="pem"><circle cx="${mx}" cy="${my}" r="2.2" fill="#E03131" opacity=".18"/><circle cx="${mx}" cy="${my}" r="1.35" fill="#E03131" stroke="#fff" stroke-width=".3"/><text x="${mx}" y="${my + .55}" class="pex">!</text></g>`; }
      if (sel) s += `<text x="${a[0]}" y="${a[1] + 3.2}" dx="${a[0] === b[0] ? 2 : 0}" class="mn">${r.road[0]}</text><text x="${b[0]}" y="${b[1] + 3.2}" dx="${a[0] === b[0] ? 2 : 0}" class="mn">${r.road[1]}</text>`;
      s += '</g>';
    }
    s += `<g class="pg" data-gate="1"><circle cx="${GATE[0]}" cy="${GATE[1]}" r="${o.sel === 'gate' ? 2.6 : 2}" fill="#3461FF" stroke="#fff" stroke-width=".35"/><path transform="translate(${GATE[0] - 1.1} ${GATE[1] - 1.1}) scale(.092)" d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z M3 7.5L12 12l9-4.5M12 12v9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><text class="pl gt" x="${GATE[0]}" y="${GATE[1] + 4}">Gate 3 · gear</text></g>`;
    if (o.you) s += `<circle cx="${o.you[0]}" cy="${o.you[1]}" r="2" fill="rgba(52,97,255,.18)"/><circle cx="${o.you[0]}" cy="${o.you[1]}" r=".9" fill="#3461FF" stroke="#fff" stroke-width=".35"/>`;
    return s + '</svg>';
  }

  const ICON = {
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V5.5a1.5 1.5 0 0 1 3 0V13M17 10a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L8 15"/>',
    me: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>'
  };
  const ic = (d, s) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  // the map tab: map + how-to hint + zoom buttons + legend (+ emergency button for people who can close a road)
  function tab(o, st) {
    return `<div class="ph-b pmb">${svg({ ...o, vb: st.vb })}
      ${st.hint ? `<div class="pm-hint">${ic(ICON.hand, 20)}<span>Drag to move · pinch or +/− to zoom · tap a road</span><button data-act="hint">OK</button></div>` : ''}
      <div class="pm-ctl ${o.emg ? '' : 'lo'}"><button data-act="zin" aria-label="Zoom in">+</button><button data-act="zout" aria-label="Zoom out">−</button>${o.you ? `<button data-act="me" aria-label="Show where I am">${ic(ICON.me, 20)}</button>` : ''}</div>
      ${o.emg ? `<button class="pm-emg" data-act="emg">${ic(ICON.warn, 15)}Emergency</button>` : ''}
      <div class="pm-leg"><span><i style="background:#F04E4E"></i>Closed</span><span><i class="d" style="--c:#8E7CF6"></i>Coming up</span><span><i style="background:#FF8A3D"></i>Reopened</span></div>
    </div>`;
  }
  // zoom buttons, "me" and the hint; returns true when it handled the click
  function act(a, st, you) {
    if (a === 'hint') st.hint = false;
    else if (a === 'zin') { st.vb.w *= .75; clamp(st.vb); }
    else if (a === 'zout') { st.vb.w *= 1.33; clamp(st.vb); }
    else if (a === 'me' && you) st.vb = { cx: you[0], cy: you[1], w: 26 };
    else return false;
    return true;
  }
  // drag, pinch and wheel move the view without a re-render; a tap (no move) calls onTap(roadId | 'gate')
  function wire(root, st, onTap) {
    const el = root.querySelector('#pm'); if (!el) return;
    const pts = new Map(); let start = null;
    const snap = () => { start = { vb: { ...st.vb }, pts: [...pts.values()].map(p => p.slice()) }; };
    const dropHint = () => { if (st.hint) { st.hint = false; const h = root.querySelector('.pm-hint'); if (h) h.remove(); } };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) st.moved = false; snap(); });
    el.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId) || !start) return;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const k = el.getBoundingClientRect().width / start.vb.w, a = [...pts.values()], b = start.pts;
      if (a.length === 1) { const dx = a[0][0] - b[0][0], dy = a[0][1] - b[0][1]; if (Math.abs(dx) + Math.abs(dy) > 5) { st.moved = true; dropHint(); } if (!st.moved) return; st.vb.cx = start.vb.cx - dx / k; st.vb.cy = start.vb.cy - dy / k; }
      else { const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); st.vb.w = start.vb.w * d(b[0], b[1]) / Math.max(1, d(a[0], a[1])); st.moved = true; dropHint(); }
      clamp(st.vb); el.setAttribute('viewBox', vbStr(st.vb));
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (!pts.size && !st.moved && e.type === 'pointerup') {
        const t = document.elementFromPoint(e.clientX, e.clientY), g = t && t.closest('[data-proad],[data-gate]');
        if (g) { onTap(g.dataset.gate ? 'gate' : g.dataset.proad); return; }
      }
      if (pts.size) snap(); else start = null;
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); st.vb.w *= e.deltaY > 0 ? 1.12 : 0.89; clamp(st.vb); el.setAttribute('viewBox', vbStr(st.vb)); dropHint(); }, { passive: false });
  }

  // one tab bar for every phone: [key, label, icon path]
  const TABI = {
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    now: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pick: '<path d="M9 5h11M9 12h11M9 19h11"/><path d="M3.5 5.5l1.5 1.5 2.5-3M3.5 12.5l1.5 1.5 2.5-3"/>'
  };
  const tabBar = (tabs, on) => `<nav class="op-tabs n${tabs.length}">${tabs.map(([k, l, i, badge]) => `<button class="${on === k ? 'on' : ''}" data-tab="${k}"><span class="ti">${ic(TABI[i], 22)}${badge ? `<em>${badge}</em>` : ''}</span>${l}</button>`).join('')}</nav>`;

  return { ROADS, TAG, COL, GATE, roads, road, node, svg, tab, act, wire, tabBar, clamp };
})();
