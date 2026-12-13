/* Bazan Operations Center — main frame v8 (rendered Blender map, 13 Dec 2026). Backup of v7 (Three.js clay map): frame_v27_three.js in the handoff folder.
   Pre-rendered map from 36 angles you can move, turn and zoom; closures are drawn live from an id mask.
   UI grouped by meaning:  left = the roads (same for everyone) · right = my work (changes by role)
                           bottom = time + live data · bottom right = map tools + legend.
   Copy rule: plain, short instructions for hands-on field workers. */
(function () {
  'use strict';

  // ---------------- copy ----------------
  const C = {
    app: 'Operations Center', org: 'Bazan Group', date: 'Tue 21 May',
    navMap: 'Map', navJobs: 'My jobs', navGear: 'Gear', navAlerts: 'Alerts',
    search: 'Search a road, place or person',
    roads: 'Plant roads', now: 'now', today: 'today', week: 'this week',
    closed: 'Closed', planned: 'Coming up', fixed: 'Reopened',
    updates: 'Updates', none: 'No updates. All roads are open.',
    todo: 'What you need to do',
    a1t: 'Finish the job by 14:00', a1d: 'When the pipe is fixed, tap “Job done”.', a1b: 'Job done',
    a2t: 'Request #2419 was sent back', a2d: 'Your manager needs a lighting plan. Add it and send again.', a2b: 'Fix it',
    a3t: 'Pick up gear for tomorrow', a3d: '4 items are ready at Gate 3.', a3b: 'See list',
    yourJob: 'Your job', beingFixed: 'Being fixed', newReq: 'Ask to close a road', details: 'Details', back: 'Close', hideCard: 'Hide',
    c1: 'Pipe leak near T-204', c2: 'Street lights fixed', c3: 'Road resurfacing', c4: 'Tank cleaning prep', c5: 'Gas smell near B84',
    c1s: 'Closed until today 14:00', c2s: 'Opened yesterday 17:20', c3s: 'Tue 28/05 · all day', c4s: 'Today 20:00–23:00', c5s: 'Closed now · since 09:05',
    c1fix: 'Your team is fixing it now',
    c2w: 'Electric · Yossi P.', c3w: 'Contractor · Gal R.', c4w: 'Tank crew · Avi C.', c5w: 'Operations · Kobi L.',
    road: 'Road', closedUntil: 'Closed until', why: 'Why', crew: 'Crew', gear: 'Gear', owner: 'In charge', when: 'When',
    c1why: 'Leak on the cooling line', c1crew: 'Pipe team 2 · 4 people', c1gear: '6 items · all on site',
    steps: 'Where your job is',
    s1: 'You asked to close the road', s2: 'Manager approved · Moran A.', s3: 'Gear picked up at Gate 3', s4: 'Fixing now', s5: 'Tell us the job is done', s6: 'Manager checks and opens the road',
    jobDone: 'The job is done', moreTime: 'I need more time',
    live: 'Live', updated: 'Updated 09:42', updatedNow: 'Updated just now', update: 'Update',
    tNow: 'Now', tToday: 'Today', tWeek: 'This week',
    zIn: 'Zoom in', zOut: 'Zoom out', rotL: 'Turn left', rotR: 'Turn right', myJob: 'My job', whole: 'Whole site',
    hint: 'Drag to move · right-click and drag to turn',
    zBazan: 'BAZAN', zCaol: 'CAOL', zGadiv: 'Gadiv', zBazanD: 'Crude refining', zCaolD: 'Olefins and polymers', zGadivD: 'Aromatics · site services',
    nWorks: n => n === 1 ? '1 road closed' : `${n} roads closed`, noWorks: 'All roads open',
    bDist: 'Crude distillation', bCtrl: 'Control room', bHyd: 'Hydrocracker', bCrude: 'Crude tanks', bFcc: 'FCC unit', bUtil: 'Cooling and flare',
    bCrack: 'Steam cracker', bSph: 'Propylene spheres', bT204: 'T-204', bSilo: 'Polymer silos', bPP: 'Polypropylene plant', bPE: 'Polyethylene plant',
    bWare: 'Warehouse', bArom: 'Aromatics unit', bSolv: 'Solvent tanks', bWork: 'Workshops', bOff: 'Offices', bFire: 'Fire station', bGate: 'Gate 3 · gear pickup',
    uName: 'David Israeli', uRole: 'Work owner', uZone: 'CAOL',
    canDo: 'You can', needMgr: 'A manager must', p1: 'Ask to close a road', p2: 'Order gear for your job', p3: 'Mark your job as done', p4: 'Approve a road closure', p5: 'Order heavy machines',
    notif: 'Messages', push: 'Phone', email: 'Email', ghost: 'Your request · sent back'
  };
  const t = k => C[k];
  // lens: ?as=viewer = any employee without permissions, inside the refineries' portal. Read only, nothing personal.
  const AS = new URLSearchParams(location.search).get('as') || location.hash.slice(1) || null;  // #viewer / #manager also works (survives hosts that drop the query)
  window.addEventListener('hashchange', () => location.reload());
  const VIEWER = AS === 'viewer', MANAGER = AS === 'manager';
  Object.assign(C, { vDo: 'How to drive', vDo1: 'A closed road has red barriers and cones. Do not drive through.', vDo2: 'Take another road and follow the signs on site.', vDo3: 'In an emergency, call the plant on 3333.',
    vSub: 'Tell me when a road closes', vSubD: 'In the areas you pick · on your phone', vSubOn: 'You get a message when a road closes in Gadiv', c1w: 'Pipe team 2 · CAOL' });

  // ---------------- state ----------------
  const S = { time: 'now', sel: 'c1', zone: null, user: false, detail: false, upd: false, co: true, rep: 0, repW: '', top: false };

  // ---------------- world data ----------------
  const XS = [0, 12, 20, 31, 40, 51, 60], YS = [0, 12, 20, 31, 40];   // uneven blocks: a place, not a chessboard
  // old even-grid coordinates (blocks of 10) → the uneven grid, so every building keeps its block
  const remap = (v, A) => { const ci = Math.max(0, Math.min(A.length - 2, Math.floor(v / 10))), k = (A[ci + 1] - A[ci] - 3.2) / 6.8; return A[ci] + 1.6 + (v - ci * 10 - 1.6) * k; };
  const remapK = (v, A) => { const ci = Math.max(0, Math.min(A.length - 2, Math.floor(v / 10))); return (A[ci + 1] - A[ci] - 3.2) / 6.8; };
  const NAMES = [
    ['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'],
    ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'],
    ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'],
    ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'],
    ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']
  ];
  const node = n => { for (let r = 0; r < YS.length; r++) for (let c = 0; c < XS.length; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };
  const ZONES = [
    { id: 'bazan', k: 'zBazan', d: 'zBazanD', r: [-3.5, -3.5, 40, 20], lbl: [14, -7], tint: 0x3461FF },
    { id: 'caol', k: 'zCaol', d: 'zCaolD', r: [40, -3.5, 63.5, 43.5], lbl: [67, 6], tint: 0x22A565 },
    { id: 'gadiv', k: 'zGadiv', d: 'zGadivD', r: [-3.5, 20, 40, 43.5], lbl: [-7, 30], tint: 0x8E7CF6 }
  ];
  const WORKS = [
    { id: 'c1', st: 'closed', path: ['B105', 'B95'], zone: 'caol', when: 'now', mine: true, s: 'c1s', w: 'c1w' },
    { id: 'c2', st: 'fixed', path: ['B103', 'B101'], zone: 'bazan', when: 'now', s: 'c2s', w: 'c2w', az: Math.PI * .75 },   // az: look from the north-east, tall FCC columns stand south of this road
    { id: 'c4', st: 'planned', path: ['B11D', 'B11E'], zone: 'caol', when: 'today', s: 'c4s', w: 'c4w' },
    { id: 'c5', st: 'closed', path: ['B84', 'B85'], zone: 'gadiv', when: 'now', s: 'c5s', w: 'c5w' },
    { id: 'c3', st: 'planned', path: ['B74', 'B75'], zone: 'gadiv', when: 'week', s: 'c3s', w: 'c3w' }
  ];
  const GHOST = { path: ['B104', 'B94'] };
  if (VIEWER || MANAGER) WORKS.forEach(c => { c.mine = false; });   // only the work owner has "your job"
  // the manager sees requests that wait for her as a ghost on the map (the viewer never sees requests)
  if (MANAGER) { GHOST.path = ['B81', 'B91']; C.ghost = 'Waits for your OK · #2433'; }
  const visible = c => S.time === 'week' || (S.time === 'today' ? c.when !== 'week' : c.when === 'now');
  const pathPts = names => names.map(node);
  const mid = pts => { const a = pts[0], b = pts[pts.length - 1]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };

  // ---------------- DOM layers ----------------
  const W = 1440, H = 900;
  const root = document.getElementById('frame');
  if (VIEWER) root.classList.add('viewer');
  if (MANAGER) root.classList.add('manager');
  root.innerHTML = '<div class="gl"></div><div class="labels"></div><div class="ui"></div>';
  const glEl = root.querySelector('.gl'), labEl = root.querySelector('.labels'), uiEl = root.querySelector('.ui');

  // ---------------- rendered map (Blender, 36 angles every 10°) ----------------
  // Each angle is three pictures: a_ = the plant, b_ = the red barriers (hidden where buildings cover them),
  // c_ = an id mask that says which pixel belongs to which road work. The closures layer is drawn from the mask,
  // so the time filter and the role change what is shown without new renders.
  // the pictures were uploaded in three batches (GitHub takes ≤100 files at a time), so each layer has its own folder
  const RA = '1-render-part1/render/', RB = '/2-render-part2/render/', RC = '/3-render-part3/render/', R = RA, NF = 36, IW = 1280, IH = 880, STEP = Math.PI / 18, AZ0 = Math.PI / 4;
  const MASK_IDS = ['c1', 'c5', 'c2', 'c4', 'c3', 'ghost', 'mghost'];
  const FILL = { closed: [240, 68, 78, .45], fixed: [255, 138, 61, .42], planned: [142, 124, 246, .42], ghost: [124, 132, 160, .36] };
  glEl.innerHTML = '<div class="rw"><img class="ra" alt=""><img class="ra2" alt=""><canvas class="rov" width="1280" height="880"></canvas></div>';
  const rw = glEl.querySelector('.rw'), imA = glEl.querySelector('.ra'), imA2 = glEl.querySelector('.ra2'), ov = glEl.querySelector('.rov'), octx = ov.getContext('2d', { willReadFrequently: true });
  let P = null;
  // view: the map point in the middle of the screen, the zoom, and which angle
  const V = { cx: 44, cy: 18, z: 1.13, f: 0 };
  const ZMIN = .9, ZMAX = 2.2, SCX = 760, SCY = 440;          // screen centre sits a bit right of the left column
  const mod = (i, n) => ((i % n) + n) % n;
  const pimg = (f, x, y, h) => { const m = P[f]; return [m[0][0] * x + m[0][1] * y + m[0][2] * h + m[0][3], m[1][0] * x + m[1][1] * y + m[1][2] * h + m[1][3]]; };
  function toScreen(x, y, h) { const c = pimg(V.f, V.cx, V.cy, 0), p = pimg(V.f, x, y, h); return [SCX + (p[0] - c[0]) * V.z, SCY + (p[1] - c[1]) * V.z]; }
  // screen point → ground point (inverse of the 2×2 ground part of the projection)
  function toGround(sx, sy) { const m = P[V.f], c = pimg(V.f, V.cx, V.cy, 0), u = (sx - SCX) / V.z + c[0] - m[0][3], v = (sy - SCY) / V.z + c[1] - m[1][3], d = m[0][0] * m[1][1] - m[0][1] * m[1][0];
    return [(u * m[1][1] - v * m[0][1]) / d, (m[0][0] * v - m[1][0] * u) / d]; }
  const s2 = v => v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055;
  const PAL = MASK_IDS.map((_, k) => Math.round(s2((k + 1) * 30 / 255) * 255)), GZ = Math.round(s2(40 / 255) * 255), GB = Math.round(s2(200 / 255) * 255);
  const img = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const cache = {};
  async function getFrame(i) {
    if (cache[i]) return cache[i];
    const n = String(i).padStart(2, '0'), [a, b, c] = await Promise.all([img(RA + `a_${n}.webp`), img(RB + `b_${n}.webp`), img(RC + `c_${n}.png`)]);
    const cv = document.createElement('canvas'); cv.width = IW; cv.height = IH; const x = cv.getContext('2d', { willReadFrequently: true });
    x.drawImage(c, 0, 0); const cd = x.getImageData(0, 0, IW, IH).data; x.clearRect(0, 0, IW, IH); x.drawImage(b, 0, 0); const bd = x.getImageData(0, 0, IW, IH).data;
    const ix = [], code = [], col = [];
    for (let p = 0; p < cd.length; p += 4) {
      const r = cd[p]; if (r < 20) continue; let best = -1, bdst = 99; PAL.forEach((v, k) => { const d = Math.abs(v - r); if (d < bdst) { bdst = d; best = k; } }); if (bdst >= 12) continue;
      ix.push(p); code.push(best * 2 + (Math.abs(cd[p + 1] - GZ) < Math.abs(cd[p + 1] - GB) ? 0 : 1)); col.push(bd[p], bd[p + 1], bd[p + 2], bd[p + 3]);
    }
    return cache[i] = { a, ix: Uint32Array.from(ix), code: Uint8Array.from(code), col: Uint8ClampedArray.from(col) };
  }
  // which mask id shows in which colour, from the state (time filter, role, selection)
  function overlayStates() {
    const act = {};
    for (const c of WORKS.filter(visible)) { if (c.st === 'fixed') { if (S.sel === c.id) act[c.id] = 'fixed'; } else act[c.id] = c.st; }
    if (!VIEWER) act[MANAGER ? 'mghost' : 'ghost'] = 'ghost';
    return act;
  }
  function compose(f) {
    const out = octx.createImageData(IW, IH), o = out.data, act = overlayStates();
    for (let k = 0; k < f.ix.length; k++) {
      const st = act[MASK_IDS[f.code[k] >> 1]]; if (!st) continue; const p = f.ix[k], bar = f.code[k] & 1;
      if (bar) { if (st === 'closed' && f.col[k * 4 + 3] > 0) { o[p] = f.col[k * 4]; o[p + 1] = f.col[k * 4 + 1]; o[p + 2] = f.col[k * 4 + 2]; o[p + 3] = f.col[k * 4 + 3]; } }
      else { const c = FILL[st]; o[p] = c[0]; o[p + 1] = c[1]; o[p + 2] = c[2]; o[p + 3] = c[3] * 255; }
    }
    octx.putImageData(out, 0, 0);
  }
  let shownF = -1, busy = false;
  async function showFrame() {
    if (busy) return; busy = true;
    while (shownF !== V.f) {
      const k = V.f, f = await getFrame(k);
      if (f.a) { imA2.style.transition = 'none'; imA2.style.opacity = 1; imA2.src = imA.src || f.a.src; void imA2.offsetWidth; imA.src = f.a.src; requestAnimationFrame(() => { imA2.style.transition = 'opacity .1s linear'; imA2.style.opacity = 0; }); }
      compose(f); shownF = k;
    }
    busy = false;
  }
  function buildDynamic() { if (P && cache[V.f]) compose(cache[V.f]); }
  function placeWorld() { const c = pimg(V.f, V.cx, V.cy, 0); rw.style.transform = `translate(${(SCX - c[0] * V.z).toFixed(1)}px, ${(SCY - c[1] * V.z).toFixed(1)}px) scale(${V.z.toFixed(4)})`; }

  // ---------------- labels (HTML over the 3D map) ----------------
  const ic = (d, sz = 18) => `<svg class="ic" width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const GLYPH = {
    closed: '<rect x="3" y="7.5" width="18" height="5.5" rx="1"/><path d="M8 7.5l-3 5.5M13 7.5l-3 5.5M18 7.5l-3 5.5"/><path d="M6.5 13v5.5M17.5 13v5.5M4.5 18.5h4M15.5 18.5h4"/>',
    fixed: '<path d="M6.5 12.5l3.8 3.8L17.5 8.5" stroke-width="2.6"/>',
    planned: '<rect x="7" y="8" width="10" height="9" rx="1.5"/><path d="M7 11h10M10 6.5v3M14 6.5v3"/>',
    ghost: '<path d="M10 8L6 12l4 4"/><path d="M6 12h8a4 4 0 0 1 0 8h-1"/>'
  };
  const lab = (x, y, z, cls, inner, attrs = '') => `<div class="lb ${cls}" data-p="${x},${y},${z}" ${attrs}>${inner}</div>`;
  const pinHTML = (kind, x, y, id, sel, label) => lab(x, .1, y, `pin k-${kind} ${sel ? 'sel' : ''}`, `<div class="pin-in"><span class="bdg"><i class="b1"></i><i class="b2"></i>${ic(GLYPH[kind], 17)}</span>${label ? `<b class="pl">${label}</b>` : ''}<i class="stem"></i><i class="foot"></i></div>`, `data-id="${id}"`);
  function labelsHTML() {
    let s = '';
    for (let r = 0; r < YS.length; r++) for (let c = 0; c < XS.length; c++) s += lab(XS[c], .1, YS[r], 'nd', NAMES[r][c]);
    const tag = (x, y, z, k, key) => lab(remap(x, XS), z + .6, remap(y, YS), `tag ${key ? 'key' : ''} ${k === 'bT204' ? 'hl' : ''}`, t(k));
    s += tag(3.2, 3, 8.5, 'bDist') + tag(25, 4.4, 2.4, 'bCtrl') + tag(34.8, 4, 5.2, 'bHyd') + tag(5, 15, 2.8, 'bCrude') + tag(23.6, 13.8, 4.2, 'bFcc') + tag(35, 13.2, 1.9, 'bUtil')
      + tag(44.2, 4.8, 3.2, 'bCrack') + tag(45, 15, 4.4, 'bSph') + tag(55, 15, 3.8, 'bT204', true) + tag(55, 25, 6.8, 'bSilo') + tag(43.8, 23.8, 6.2, 'bPP') + tag(45, 33.4, 3.2, 'bPE')
      + tag(5, 25, 2.6, 'bWare', true) + tag(23.8, 23.6, 3.6, 'bArom') + tag(35, 25, 2.2, 'bSolv') + tag(5, 35, 1.6, 'bWork') + tag(15, 34.2, 3.2, 'bOff') + tag(25, 34.2, 1.9, 'bFire', true) + tag(34.4, 34, 1.1, 'bGate', true);
    for (const z of ZONES) {
      const n = WORKS.filter(visible).filter(c => c.zone === z.id && c.st === 'closed').length;
      s += lab(z.lbl[0], 0, z.lbl[1], `zone ${S.zone === z.id ? 'on' : ''}`, `<b>${t(z.k)}</b><span class="zd">${t(z.d)}</span><span class="zc ${n ? 'has' : ''}">${n ? t('nWorks')(n) : t('noWorks')}</span>`, `data-zone="${z.id}"`);
    }
    const gm = mid(pathPts(GHOST.path));
    if (!VIEWER) s += pinHTML('ghost', gm[0], gm[1], 'r2419', false, t('ghost'));
    for (const c of WORKS.filter(visible)) {
      if (S.zone && c.zone !== S.zone) continue;
      const m = mid(pathPts(c.path));
      s += pinHTML(c.st, m[0], m[1], c.id, S.sel === c.id, c.mine ? t('yourJob') : c.st === 'fixed' ? t('fixed') : c.st === 'closed' ? t('closed') : '');
    }
    return s;
  }
  let LBL = [];
  function collectLabels() { LBL = [...labEl.querySelectorAll('.lb')].map(el => { const [x, y, z] = el.dataset.p.split(',').map(Number); return { el, v: { x, y, z } }; }); }
  function project(v) { if (!P) return { x: -999, y: -999, behind: true }; const p = toScreen(v.x, v.z, v.y); return { x: p[0], y: p[1], behind: false }; }
  let lastLvl = '';
  function updateLabels() {
    const lvl = V.z < .98 ? 'far' : V.z < 1.53 ? 'mid' : 'near';
    if (lvl !== lastLvl) { labEl.dataset.zoom = lvl; lastLvl = lvl; }
    for (const L of LBL) { const p = project(L.v); L.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; L.el.style.visibility = (p.behind || p.y < 74 || p.x < 385) ? 'hidden' : ''; /* never under the top bar or the left column */ }
    placeCallout();
  }

  // ---------------- camera moves (on the rendered angles) ----------------
  // a view is { cx, cy, z, f }: the old 3D calls keep their meaning — distance becomes zoom, azimuth becomes the nearest rendered angle
  const fOfAz = az => mod(Math.round((az - AZ0) / STEP), NF);
  const zOfDist = d => Math.max(ZMIN, Math.min(ZMAX, 145 / d));
  const viewAt = (tx, tz, dist, az = currentAz()) => ({ cx: tx, cy: tz, z: zOfDist(dist), f: fOfAz(az) });
  function currentAz() { return AZ0 + V.f * STEP; }
  let fly = null;
  function flyTo(v, dur = 700) { let df = mod(v.f - V.f, NF); if (df > NF / 2) df -= NF; fly = { t0: performance.now(), dur: Math.max(dur, Math.abs(df) * 70), a: { ...V }, b: v, df }; }
  function stepFly(now) {
    if (!fly) return;
    const p = Math.min(1, (now - fly.t0) / fly.dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    V.cx = fly.a.cx + (fly.b.cx - fly.a.cx) * e; V.cy = fly.a.cy + (fly.b.cy - fly.a.cy) * e; V.z = fly.a.z + (fly.b.z - fly.a.z) * e;
    V.f = mod(fly.a.f + Math.round(fly.df * p), NF);
    if (p >= 1) fly = null;
  }
  const startView = () => viewAt(44, 18, 128, AZ0);
  const jobView = () => S.detail ? viewAt(62, 10, 66, currentAz()) : viewAt(57, 15, 62, currentAz());   // with details open, keep the road left of the panel
  const wholeView = () => viewAt(30, 20, 165, currentAz());
  function orbitBy(rad) { flyTo({ cx: V.cx, cy: V.cy, z: V.z, f: mod(V.f + Math.sign(rad) * Math.round(Math.abs(rad) / STEP), NF) }, 600); }
  function zoomBy(f) { flyTo({ cx: V.cx, cy: V.cy, z: Math.max(ZMIN, Math.min(ZMAX, V.z / f)), f: V.f }, 450); }
  // pointer: drag = move · right-drag or Shift-drag = turn (one angle every 14 px) · wheel = zoom at the cursor
  const scaleNow = () => root.getBoundingClientRect().width / W;
  const local = e => { const r = root.getBoundingClientRect(), s = scaleNow(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };
  let drag = null;
  glEl.addEventListener('contextmenu', e => e.preventDefault());
  glEl.addEventListener('pointerdown', e => {
    root.classList.add('touched'); fly = null; glEl.setPointerCapture(e.pointerId);
    const [x, y] = local(e); drag = { x, y, spin: e.button === 2 || e.shiftKey, f: V.f, g: P ? toGround(x, y) : null }; glEl.classList.add(drag.spin ? 'spin' : 'drag');
  });
  glEl.addEventListener('pointermove', e => {
    if (!drag || !P) return; const [x, y] = local(e);
    if (drag.spin) { V.f = mod(drag.f - Math.round((x - drag.x) / 14), NF); return; }
    const g = toGround(x, y); V.cx += drag.g[0] - g[0]; V.cy += drag.g[1] - g[1];
    V.cx = Math.max(-8, Math.min(70, V.cx)); V.cy = Math.max(-10, Math.min(52, V.cy));
  });
  const endDrag = () => { drag = null; glEl.classList.remove('spin', 'drag'); };
  glEl.addEventListener('pointerup', endDrag); glEl.addEventListener('pointercancel', endDrag);
  glEl.addEventListener('wheel', e => {
    e.preventDefault(); if (!P) return; fly = null; const [x, y] = local(e), g0 = toGround(x, y);
    V.z = Math.max(ZMIN, Math.min(ZMAX, V.z * Math.exp(-e.deltaY * .0015)));
    const g1 = toGround(x, y); V.cx += g0[0] - g1[0]; V.cy += g0[1] - g1[1];
  }, { passive: false });
  window.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') orbitBy(-STEP); if (e.key === 'ArrowRight') orbitBy(STEP); });

  // ---------------- UI ----------------
  const I = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', chev: '<path d="M6 9l6 6 6-6"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', jobs: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    rotL: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/>', rotR: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    wrench: '<path d="M14.5 6.5a3.5 3.5 0 0 0 4 4L19 11l-7.5 7.5-2.5-2.5L16.5 8.5z"/><path d="M5 19l4-4"/>',
    flagDone: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/><path d="M14.5 17.5l2 2 4-4"/>',
    sendBack: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12l-3 3 3 3M9 15h6"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>', flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>', top: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>', hist: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/><path d="M12 8v4l3 2"/>', gear: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/><path d="M7.5 5.2l9 4.5"/>'
  };
  const sdot = st => `<i class="sd sd-${st}"></i>`;
  const tdi = (d, tone) => `<span class="tdi tone-${tone}">${ic(d, 30)}</span>`;

  function topbar() {
    if (VIEWER) return `<header class="portal">
      <div class="p-brand"><img src="assets/logo.png" alt=""><span>Employee portal</span></div>
      <nav class="p-nav"><a>Home</a><a>News</a><a>People</a><a>Forms</a><a class="on">${ic(I.map, 16)}Plant roads</a><a>Food menu</a></nav>
      <span class="grow"></span>
      <span class="p-search">${ic(I.search, 16)}Search the portal</span>
      <span class="p-user"><span class="av pv-av">NL</span><span class="u-t"><b>Noa Levi</b><span>Lab · Gadiv</span></span></span>
    </header>`;
    if (MANAGER) return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>${t('app')}</b><span>${t('org')}</span></div></div>
      <nav class="glass nav"><a class="on">${ic(I.map)}<span>${t('navMap')}</span></a><a href="approvals.html">${ic(I.jobs)}<span>Approvals</span><em class="work">7</em></a><a href="plan.html">${ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')}<span>Week plan</span><em>3</em></a><a href="history.html">${ic(I.hist)}<span>History</span></a><a>${ic(I.bell)}<span>${t('navAlerts')}</span><em>1</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av mgr-av">MA</span><span class="u-t"><b>Moran A.</b><span>Manager · CAOL + Gadiv</span></span>${ic(I.chev, 14)}</button>
    </header>`;
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>${t('app')}</b><span>${t('org')}</span></div></div>
      <nav class="glass nav"><a class="on">${ic(I.map)}<span>${t('navMap')}</span></a><a href="jobs.html">${ic(I.jobs)}<span>${t('navJobs')}</span><em class="work">3</em></a><a href="gear.html">${ic(I.box)}<span>${t('navGear')}</span></a><a href="alerts.html">${ic(I.bell)}<span>${t('navAlerts')}</span><em>2</em></a></nav>
      <span class="grow"></span>
      <button class="glass user" data-act="user"><span class="av">DI</span><span class="u-t"><b>${t('uName')}</b><span>${t('uRole')} · ${t('uZone')}</span></span>${ic(I.chev, 14)}</button>
      ${S.user ? userPop() : ''}
    </header>`;
  }
  function userPop() {
    const p = (ok, k) => `<li class="${ok ? 'ok' : 'no'}">${ic(ok ? I.check : I.lock, 14)}<span>${t(k)}</span></li>`;
    return `<div class="glass pop-user"><div class="pu-h"><span class="av lg">DI</span><div><b>${t('uName')}</b><span>${t('uRole')} · ${t('uZone')}</span></div></div>
      <h4>${t('canDo')}</h4><ul>${p(1, 'p1')}${p(1, 'p2')}${p(1, 'p3')}</ul><h4>${t('needMgr')}</h4><ul>${p(0, 'p4')}${p(0, 'p5')}</ul>
      <div class="set"><span>${t('notif')}</span><span class="mini">${ic(I.check, 13)}${t('push')} · ${ic(I.check, 13)}${t('email')}</span></div></div>`;
  }
  // LEFT: the roads — the same for every user
  function left() {
    const vis = WORKS.filter(visible).filter(c => !S.zone || c.zone === S.zone).sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0));
    const cnt = st => WORKS.filter(visible).filter(c => c.st === st).length;
    const stat = st => `<div class="${cnt(st) ? '' : 'mute'}"><b>${cnt(st)}</b><span>${sdot(st)}${t(st)}</span></div>`;
    const zoneChip = S.zone ? `<button class="chip on" data-act="zone-clear">${t('z' + S.zone[0].toUpperCase() + S.zone.slice(1))} ${ic(I.x, 13)}</button>` : '';
    return `<aside class="col left">
      <div class="glass search">${ic(I.search)}<span>${t('search')}</span></div>
      <section class="glass roads">
        <div class="row"><h3>${t('roads')} <span class="when">· ${t(S.time === 'now' ? 'now' : S.time === 'today' ? 'today' : 'week')}</span></h3>${zoneChip}</div>
        <div class="stats">${stat('closed')}${stat('planned')}${stat('fixed')}</div>
        <h4>${t('updates')}</h4>
        ${vis.length ? vis.map(c => `<button class="item ${S.sel === c.id ? 'sel' : ''}" data-id="${c.id}">${sdot(c.st)}<div class="it"><b>${t(c.id)}</b><span><code>${c.path[0]} → ${c.path[1]}</code> · ${t(c.s)}</span>${c.mine ? `<em class="mine">${t('yourJob')}</em>` : ''}</div></button>`).join('') : `<p class="empty">${t('none')}</p>`}
      </section>
      ${VIEWER ? `<section class="glass howto"><h3>${t('vDo')}</h3><ul><li><i class="hb"></i>${t('vDo1')}</li><li><i class="hs"></i>${t('vDo2')}</li><li><i class="he"></i>${t('vDo3')}</li></ul></section>
        <button class="glass sub ${S.sub ? 'on' : ''}" data-act="sub"><span class="s-ic">${ic(S.sub ? I.check : I.bell, 18)}</span><span><b>${S.sub ? t('vSubOn') : t('vSub')}</b>${S.sub ? '' : `<span>${t('vSubD')}</span>`}</span></button>`
        : MANAGER ? `<a class="cta" href="approvals.html">${ic(I.check)}7 requests wait for you · 1 emergency</a>`
        : `<a class="cta" href="request.html">${ic(I.plus)}${t('newReq')}</a>`}
    </aside>`;
  }
  // RIGHT: my work — this column is what changes by role
  function right() { return S.detail ? `<aside class="col right">${detail()}</aside>` : ''; }
  // MY WORK (bottom-left, next to "Ask to close a road"): what changes by role
  function needs() {
    return `<section class="glass needs">
      <h3>${t('todo')} <em>3</em></h3>
      <div class="act">${tdi(I.flagDone, 'urgent')}<div><b>${t('a1t')}</b><span>${t('a1d')}</span></div><button class="pri" data-act="open-job">${t('a1b')}</button></div>
      <div class="act">${tdi(I.sendBack, 'problem')}<div><b>${t('a2t')}</b><span>${t('a2d')}</span></div><button data-act="ghost">${t('a2b')}</button></div>
      <div class="act">${tdi(I.gear, 'info')}<div><b>${t('a3t')}</b><span>${t('a3d')}</span></div><button>${t('a3b')}</button></div>
    </section>`;
  }
  function detail() {
    const c = WORKS.find(x => x.id === S.sel);
    const rows = c.id === 'c1'
      ? [['road', '<code>B105 → B95</code>'], ['closedUntil', 'Today 14:00'], ['why', t('c1why')], ['crew', t('c1crew')], ['gear', `<span class="okc">${ic(I.check, 13)}${t('c1gear')}</span>`]]
      : [['road', `<code>${c.path.join(' → ')}</code>`], ['when', t(c.s)], ['owner', t(c.w)]];
    const steps = [['done', 's1', 'Mon 05:48'], ['done', 's2', '06:02'], ['done', 's3', '06:40'], ['now', 's4', 'since 07:10'], ['next', 's5', ''], ['next', 's6', '']];
    return `<section class="glass detail">
      <button class="back" data-act="back">${ic(I.x, 15)}${t('back')}</button>
      <div class="sc-h"><span class="tag t-${c.st}">${sdot(c.st)}${t(c.st)}</span>${c.mine ? `<em class="mine">${t('yourJob')} · ${t('beingFixed')}</em>` : ''}</div>
      <h3 class="d-t">${t(c.id)}</h3>
      <dl>${rows.map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join('')}</dl>
      ${c.mine ? `<h4>${t('steps')}</h4><ol class="tl">${steps.map(([st, k, v]) => `<li class="s-${st}"><i></i><span>${t(k)}</span><time>${v}</time></li>`).join('')}</ol>
      <div class="d-a"><button class="b-pri big">${ic(I.flagDone, 18)}${t('jobDone')}</button><button class="b-sec">${ic(I.clock, 15)}${t('moreTime')}</button></div>` : ''}
    </section>`;
  }
  function callout() {
    const c = WORKS.find(x => x.id === S.sel);
    if (!c || !visible(c) || (S.zone && c.zone !== S.zone) || (S.detail && c.mine) || !S.co) return '';
    const sub = VIEWER && c.w ? `<div class="meta">${ic(I.clock, 14)}${t(c.s)}</div><div class="meta">${ic(I.wrench, 14)}${t(c.w)}</div>` : c.mine ? `<div class="meta">${ic(I.clock, 14)}${t('c1s')}</div><div class="meta">${ic(I.wrench, 14)}${t('c1fix')}</div>` : `<div class="meta">${ic(I.clock, 14)}${t(c.s)}</div>`;
    return `<div class="glass callout" data-for="${c.id}">
      <div class="sc-h"><span class="tag t-${c.st}">${sdot(c.st)}${t(c.st)}</span><button class="x" data-act="co-close" title="${t('hideCard')}">${ic(I.x, 14)}</button></div>
      <h3>${t(c.id)}</h3>${sub}${c.id === 'c1' || c.id === 'c5' ? `<div class="meta em">${ic(I.warn, 14)}Closed as an emergency</div>` : ''}
      ${S.rep === 2 ? `<div class="rep-ok">${ic(I.check, 15)}<span><b>Thanks, we got it.</b> ${c.mine && !VIEWER && !MANAGER ? 'Moran A. got it too.' : 'The work owner and the manager check the road now.'}</span></div>`
        : S.rep === 1 ? `<div class="rep"><b>What’s wrong on this road?</b>${['Barriers are there, but the map says open', 'The road is open, but the map says closed', 'Something else'].map(w => `<button class="rep-o ${S.repW === w ? 'on' : ''}" data-rep="${w}">${w}</button>`).join('')}
          <div class="rep-a"><button class="b-sec" data-act="rep-x">Cancel</button><button class="b-pri ${S.repW ? '' : 'off'}" data-act="rep-send">Send · add a photo</button></div></div>`
        : `<div class="sc-a">${c.mine && !VIEWER && !MANAGER ? `<button class="b-sec" data-act="open-job">${t('details')}${ic(I.arrow, 14)}</button>` : ''}<button class="rep-l" data-act="rep">${ic(I.flag, 13)}Report a problem</button></div>`}
    </div>`;
  }
  let coEl = null, coV = null;
  function placeCallout() {
    if (!coEl) return;
    const p = project(coV), w = coEl.offsetWidth, h = coEl.offsetHeight;
    let x = p.x + 38, y = p.y + 18;
    const maxX = S.detail ? 1050 : 1420;
    if (x + w > maxX) x = p.x - 38 - w;
    x = Math.max(400, x); y = Math.max(80, Math.min(y, 790 - h));
    coEl.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
    coEl.style.visibility = (p.behind || p.x < 380 || p.x > 1440 || p.y < 70 || p.y > 900) ? 'hidden' : '';
  }
  // BOTTOM: time + live data (one group) · map tools + legend (one group)
  function bottom() {
    const tb = (v, k) => `<button data-time="${v}" class="${S.time === v ? 'on' : ''}">${t(k)}</button>`;
    return `<div class="glass timebar">
        <div class="seg3">${tb('now', 'tNow')}${tb('today', 'tToday')}${tb('week', 'tWeek')}</div>
        <span class="sep"></span>
        <span class="live"><i></i>${t('live')}</span><span class="u-when">${S.upd ? t('updatedNow') : t('updated')}</span>
        <button class="upd ${S.upd ? 'spin' : ''}" data-act="update" title="${t('update')}">${ic(I.refresh, 15)}${t('update')}</button>
      </div>
      <div class="glass maptools">
        <div class="legend"><span><i class="lg lg-closed"></i>${t('closed')}</span><span><i class="lg lg-planned"></i>${t('planned')}</span><span><i class="lgi lgi-fixed">${ic(I.check, 11)}</i>${t('fixed')}</span></div>
        <div class="tools">
        <button data-act="zout" title="${t('zOut')}">${ic(I.minus)}</button><button data-act="zin" title="${t('zIn')}">${ic(I.plus)}</button>
        <button data-act="rotl" title="${t('rotL')}">${ic(I.rotL)}</button><button data-act="rotr" title="${t('rotR')}">${ic(I.rotR)}</button>
        ${VIEWER || MANAGER ? '' : `<button data-act="myjob" class="txt">${ic(I.target, 16)}${t('myJob')}</button>`}<button data-act="whole" class="txt">${ic(I.expand, 16)}${t('whole')}</button></div>
      </div>
      <div class="hint">${t('hint')}</div>`;
  }

  function render() {
    buildDynamic();
    labEl.innerHTML = labelsHTML();
    uiEl.innerHTML = topbar() + left() + right() + callout() + bottom();
    collectLabels();
    coEl = uiEl.querySelector('.callout');
    if (coEl) { const c = WORKS.find(x => x.id === coEl.dataset.for), m = mid(pathPts(c.path)); coV = { x: m[0], y: .1, z: m[1] }; }
    lastLvl = ''; updateLabels();
  }

  // ---------------- events ----------------
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-id],[data-zone],[data-act],[data-time],[data-rep]');
    if (!el) { if (S.user) { S.user = false; render(); } return; }
    const a = el.dataset.act;
    if (a === 'zin') return zoomBy(.72);
    if (a === 'zout') return zoomBy(1.38);
    if (a === 'rotl') return orbitBy(-Math.PI / 4);
    if (a === 'rotr') return orbitBy(Math.PI / 4);
    if (a === 'myjob') { S.sel = 'c1'; S.zone = null; S.co = true; render(); return flyTo(jobView()); }
    if (a === 'whole') return flyTo(wholeView());
    if (a === 'update') { S.upd = true; render(); setTimeout(() => { const b = uiEl.querySelector('.upd'); if (b) b.classList.remove('spin'); }, 700); return; }
    if (el.dataset.time) { S.time = el.dataset.time; const c = WORKS.find(x => x.id === S.sel); if (c && !visible(c)) S.sel = 'c1'; }
    else if (a === 'user') S.user = !S.user;
    else if (a === 'zone-clear') S.zone = null;
    else if (a === 'back') S.detail = false;
    else if (a === 'co-close') { S.co = false; S.rep = 0; }
    else if (a === 'rep') { S.rep = 1; S.repW = ''; }
    else if (a === 'rep-x') S.rep = 0;
    else if (a === 'rep-send') { if (!S.repW) return; S.rep = 2; }
    else if (el.dataset.rep) S.repW = el.dataset.rep;
    else if (a === 'sub') S.sub = !S.sub;
    else if (a === 'open-job') { S.sel = 'c1'; S.detail = true; render(); return flyTo(jobView()); }
    else if (a === 'ghost') { render(); return flyTo(viewAt(0, 15, 70)); }
    else if (el.dataset.zone) {
      S.zone = S.zone === el.dataset.zone ? null : el.dataset.zone; render();
      const z = ZONES.find(q => q.id === S.zone); if (z) flyTo(viewAt((z.r[0] + z.r[2]) / 2, (z.r[1] + z.r[3]) / 2, 150)); return;
    }
    else if (el.dataset.id) {
      const id = el.dataset.id; if (id === 'r2419') { location.href = MANAGER ? 'approvals.html?req=q1' : 'jobs.html?job=j2'; return;  /* the grey request opens the request itself */ }
      S.co = S.sel === id ? !S.co : true; S.sel = id; S.rep = 0; render();
      const c = WORKS.find(x => x.id === id), m = mid(pathPts(c.path));
      return flyTo(c.mine ? jobView() : viewAt(m[0], m[1], 64, c.az ?? currentAz()));
    }
    if (a !== 'user') S.user = el.closest('.pop-user') ? S.user : false;
    render();
  });
  // a gentle hint the first time someone grabs the map

  // ---------------- run ----------------
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  const q = new URLSearchParams(location.search);
  if (q.get('time')) S.time = q.get('time');
  if (q.get('detail')) S.detail = true;
  Object.assign(V, q.get('view') === 'whole' ? wholeView() : startView());
  fit(); render();
  // deep link from Alerts: index.html?sel=c2 opens the map on that road
  if (q.get('sel') && WORKS.find(c => c.id === q.get('sel'))) { const c = WORKS.find(x => x.id === q.get('sel')); if (!visible(c)) S.time = c.when === 'today' ? 'today' : 'week'; S.sel = c.id; S.co = true; render(); const m = mid(pathPts(c.path)); Object.assign(V, c.mine ? jobView() : viewAt(m[0], m[1], 64, c.az ?? currentAz())); }
  (async function boot() {
    P = await fetch(R + 'proj.json?v=3').then(r => r.json());
    (function loop(now) { stepFly(now); if (V.f !== shownF) showFrame(); placeWorld(); updateLabels(); requestAnimationFrame(loop); })(performance.now());
    for (let i = 0; i < NF; i++) await getFrame(mod(V.f + (i % 2 ? -1 : 1) * Math.ceil(i / 2), NF));   // warm the nearby angles first so turning is instant
  })();
})();
