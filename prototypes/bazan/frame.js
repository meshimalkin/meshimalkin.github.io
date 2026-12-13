/* Bazan Operations Center — main frame v7 (soft clay map, 13 Dec 2026). Backup of v6: frame_backup3.js in the handoff folder.
   Three.js map you can move, turn and zoom (tilt is limited so nobody gets lost).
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

  // ---------------- three.js scene ----------------
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  glEl.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xF5F7FB);
  scene.fog = new THREE.Fog(0xF5F7FB, 220, 460);
  const camera = new THREE.PerspectiveCamera(26, W / H, 1, 1200);
  camera.setViewOffset(W, H, -170, 0, W, H);   // centre the plant in the space right of the left column
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = .09;
  controls.screenSpacePanning = false;
  controls.minPolarAngle = .45; controls.maxPolarAngle = 1.1;   // limited tilt
  controls.minDistance = 30; controls.maxDistance = 260;
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.zoomSpeed = .8; controls.rotateSpeed = .6;

  scene.add(new THREE.HemisphereLight(0xFFFFFF, 0xD3D9E6, .66));
  scene.add(new THREE.AmbientLight(0xEEF2FF, .14));
  const sun = new THREE.DirectionalLight(0xffffff, .44);
  sun.position.set(-34, 58, 64); sun.target.position.set(30, 0, 20);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 1, far: 320 });
  sun.shadow.bias = -.0012; sun.shadow.normalBias = .04; sun.shadow.radius = 5;
  scene.add(sun, sun.target);

  const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .95, metalness: 0 }, o));
  const M = {
    white: mat(0xffffff), tank: mat(0xF5F7FB, { roughness: .6 }), warm: mat(0xFFF3EE),
    win: mat(0x9DB3FF, { roughness: .35, transparent: true, opacity: .32 }),
    ring: mat(0x3D63F0, { roughness: .6 }), pipe: mat(0xC9D0DE, { roughness: .6 }), dark: mat(0x9AA4B8),
    hl: mat(0x2F5BFF, { emissive: 0x1E46E6, emissiveIntensity: .35, roughness: .22, transparent: true, opacity: .9 }),
    sph: mat(0xF6F8FC, { roughness: .45 }),
    ground: new THREE.MeshBasicMaterial({ color: 0xF5F7FB }), site: new THREE.MeshBasicMaterial({ color: 0xFFFFFF }),
    road: new THREE.MeshBasicMaterial({ color: 0xE5E8EE }), curb: new THREE.MeshBasicMaterial({ color: 0xE5E8EE }), lot: new THREE.MeshBasicMaterial({ color: 0xEFF2F7 }),
    world: mat(0xF2F4F9, { roughness: 1, transparent: true, opacity: .22, depthWrite: false }), wroad: mat(0xFAFBFD, { roughness: 1, transparent: true, opacity: .5 }),
    closed: mat(0xF04E4E, { roughness: .7 }), planned: mat(0x8E7CF6, { transparent: true, opacity: .7 }), ghost: mat(0x7C84A0, { transparent: true, opacity: .45 }),
    selFixed: new THREE.MeshBasicMaterial({ color: 0xFF8A3D, transparent: true, opacity: .32, depthWrite: false }),
    cone: mat(0xFF5A1F, { roughness: .55 }), coneBand: mat(0xFFFFFF, { roughness: .5 }), coneBase: mat(0x2B2F45)
  };
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xC9D0DD, transparent: true, opacity: .28, depthWrite: false });

  const staticG = new THREE.Group(), dynG = new THREE.Group();
  scene.add(staticG, dynG);
  function put(g, geo, m, x, y, z, o = {}) {
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z);
    me.castShadow = o.cast !== false; me.receiveShadow = o.recv !== false;
    if (o.rx) me.rotation.x = o.rx; if (o.rz) me.rotation.z = o.rz; if (o.ry) me.rotation.y = o.ry;
    g.add(me); return me;
  }
  const flat = (g, x0, z0, x1, z1, y, m, o) => put(g, new THREE.BoxGeometry(x1 - x0, .04, z1 - z0), m, (x0 + x1) / 2, y, (z0 + z1) / 2, Object.assign({ cast: false }, o));

  const RBX = (w, h, d, r = .14) => THREE.RoundedBoxGeometry ? new THREE.RoundedBoxGeometry(w, h, d, 3, Math.max(.01, Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01))) : new THREE.BoxGeometry(w, h, d);
  const DET2 = { navy: new THREE.MeshBasicMaterial({ color: 0x3A3F52 }), rib: new THREE.MeshBasicMaterial({ color: 0x1F3BB5 }), soft: new THREE.MeshBasicMaterial({ color: 0xA9BAF2 }) };
  M.crate = mat(0x3D63F0, { roughness: .7 }); M.pad = mat(0xFFFFFF); M.land = mat(0xFFFFFF); M.sea = new THREE.MeshBasicMaterial({ color: 0xE3EAFA }); M.sea2 = new THREE.MeshBasicMaterial({ color: 0xEDF1FB }); M.dash = new THREE.MeshBasicMaterial({ color: 0xFFFFFF }); M.ped = mat(0x3D6BFF); M.roll = mat(0xFFFFFF); M.toteIn = mat(0x2448D8);
  const DET = { bar: new THREE.MeshBasicMaterial({ color: 0x3557D6 }), line: new THREE.MeshBasicMaterial({ color: 0x8FA6F2 }), panel: new THREE.MeshBasicMaterial({ color: 0x5F80FF }) };
  // primitives (map x → three x, map y → three z, height → three y)
  function box(x0, y0, x1, y1, h, o = {}) {
    const w = x1 - x0, d = y1 - y0, cx = x0 + w / 2, cz = y0 + d / 2, F = .025;
    const kind = h <= 1 ? 'crate' : (h >= 3.4 && w * d < 18) ? 'stack' : 'bldg';
    put(staticG, RBX(w, h, d, kind === 'crate' ? .06 : .16), kind === 'crate' ? M.crate : M.white, cx, h / 2, cz);
    if (kind === 'crate' && Math.min(w, d) >= 1.2) {
      // open tote (reference): dark-blue inside, a lip around the top, white rolls lying across, ribs + a handle slot
      const t = .13, alongX = w >= d, L = alongX ? w : d, S = alongX ? d : w, r = .2, gap = .06;
      flat(staticG, x0 + t, y0 + t, x1 - t, y1 - t, h + .005, M.toteIn, { recv: false });
      for (const [ax0, az0, ax1, az1] of [[x0 - .05, y0 - .05, x1 + .05, y0 + t], [x0 - .05, y1 - t, x1 + .05, y1 + .05], [x0 - .05, y0 + t, x0 + t, y1 - t], [x1 - t, y0 + t, x1 + .05, y1 - t]])
        put(staticG, new THREE.BoxGeometry(ax1 - ax0, .16, az1 - az0), M.crate, (ax0 + ax1) / 2, h + .04, (az0 + az1) / 2, { cast: false });
      const n = Math.floor((L - 2 * t) / (2 * r + gap)), used = n * (2 * r + gap) - gap, st = (L - used) / 2 + r;
      for (let i = 0; i < n; i++) {
        const along = st + i * (2 * r + gap), rl = S - 2 * t - .08;
        if (alongX) put(staticG, new THREE.CylinderGeometry(r, r, rl, 20), M.roll, x0 + along, h + r * .45, cz, { rx: Math.PI / 2, recv: false });
        else put(staticG, new THREE.CylinderGeometry(r, r, rl, 20), M.roll, cx, h + r * .45, y0 + along, { rz: Math.PI / 2, recv: false });
      }
      const nx = Math.max(2, Math.round(w / .55)), nz = Math.max(2, Math.round(d / .55));
      for (let i = 1; i < nx; i++) put(staticG, new THREE.BoxGeometry(.06, h * .62, .04), DET2.rib, x0 + i * w / nx, h * .4, y1 + F, { cast: false, recv: false });
      for (let i = 1; i < nz; i++) put(staticG, new THREE.BoxGeometry(.04, h * .62, .06), DET2.rib, x1 + F, h * .4, y0 + i * d / nz, { cast: false, recv: false });
      const hw = Math.min(.6, (alongX ? d : w) * .3);
      if (alongX) put(staticG, new THREE.BoxGeometry(.05, .12, hw), DET2.navy, x1 + F + .01, h * .8, cz, { cast: false, recv: false });
      else put(staticG, new THREE.BoxGeometry(hw, .12, .05), DET2.navy, cx, h * .8, y1 + F + .01, { cast: false, recv: false });
    } else if (kind === 'crate') {
      const nx = Math.max(2, Math.round(w / .7)), nz = Math.max(2, Math.round(d / .7));
      for (let i = 1; i < nx; i++) put(staticG, new THREE.BoxGeometry(.06, h * .8, .04), DET2.rib, x0 + i * w / nx, h * .45, y1 + F, { cast: false, recv: false });
      for (let i = 1; i < nz; i++) put(staticG, new THREE.BoxGeometry(.04, h * .8, .06), DET2.rib, x1 + F, h * .45, y0 + i * d / nz, { cast: false, recv: false });
    } else if (kind === 'stack') {
      const n = Math.max(3, Math.round(h / 1.1)), lh = h / n;
      for (let k = 0; k < n; k++) {
        const yc = lh * (k + .5);
        put(staticG, new THREE.BoxGeometry(w * .62, lh * .26, .04), DET2.navy, x0 + w * .42, yc, y1 + F, { cast: false, recv: false });
        if (k) { put(staticG, new THREE.BoxGeometry(w + .02, .04, .04), DET.bar, cx, lh * k, y1 + F, { cast: false, recv: false }); put(staticG, new THREE.BoxGeometry(.04, .04, d + .02), DET.bar, x1 + F, lh * k, cz, { cast: false, recv: false }); }
      }
    } else {
      const bh = Math.min(.17, h * .06), nb = h > 2 ? 3 : 2;
      for (let k = 0; k < nb; k++) put(staticG, new THREE.BoxGeometry(.04, bh, d * .45), DET.bar, x1 + F, h * .8 - k * bh * 2.2, y0 + d * .52, { cast: false, recv: false });
      put(staticG, new THREE.BoxGeometry(w * .22, bh * .5, .04), DET2.soft, x0 + w * .2, h * .84, y1 + F, { cast: false, recv: false });
      put(staticG, new THREE.BoxGeometry(.16, .16, .04), DET2.navy, x0 + w * .07 + .1, h * .84, y1 + F, { cast: false, recv: false });
      const pw = Math.min(w * .26, 1.8), ph = Math.min(h * .34, 1.1);
      put(staticG, new THREE.BoxGeometry(pw, ph, .04), DET.panel, x0 + w * .08 + pw / 2, ph / 2 + .12, y1 + F, { cast: false, recv: false });
    }
  }
  function cyl(cx, cy, r, h, o = {}) {
    put(staticG, new THREE.CylinderGeometry(r, r, h, 48), o.hl ? M.hl : M.tank, cx, h / 2, cy);
    if (r >= 1.2 && h < 4 && !o.hl) put(staticG, new THREE.CylinderGeometry(r + .45, r + .45, .32, 48), M.ped, cx, .16, cy);
    for (let i = 1; i <= (o.rings || 0); i++) put(staticG, new THREE.CylinderGeometry(r + .03, r + .03, .07, 48), M.ring, cx, h * i / (o.rings + 1), cy, { cast: false });
    if (o.roof) put(staticG, new THREE.CylinderGeometry(r * .55, r, .35, 48), o.hl ? M.hl : M.tank, cx, h + .17, cy);
  }
  function sphere(cx, cy, r) {
    put(staticG, new THREE.SphereGeometry(r, 40, 24), M.sph, cx, r + .9, cy);
    for (const [dx, dz] of [[.7, 0], [-.7, 0], [0, .7], [0, -.7]]) put(staticG, new THREE.CylinderGeometry(.09, .09, 1.6, 8), M.pipe, cx + dx * r, .8, cy + dz * r);
  }
  function silo(cx, cy, r, h) { cyl(cx, cy, r, h); put(staticG, new THREE.ConeGeometry(r, r * 1.1, 40), M.tank, cx, h + r * .55, cy); }
  function pipeRun(a, b, y) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), horiz = a[1] === b[1];
    for (const dy of [0, .4]) put(staticG, new THREE.CylinderGeometry(.13, .13, len, 10), M.pipe, (a[0] + b[0]) / 2, y + dy, (a[1] + b[1]) / 2, horiz ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 });
    const n = Math.round(len / 3);
    for (let i = 0; i <= n; i++) put(staticG, new THREE.BoxGeometry(.18, y + .4, .18), M.pipe, a[0] + (b[0] - a[0]) * i / n, (y + .4) / 2, a[1] + (b[1] - a[1]) * i / n);
  }

  const box0 = box, cyl0 = cyl, sphere0 = sphere, silo0 = silo, pipeRun0 = pipeRun;
  // ---------------- the site ----------------
  function buildStatic() {
    // ---- the land: a white slab with soft blue-tinted sides, by the sea (like the reference illustrations) ----
    const GL = -1.6;
    put(staticG, new THREE.PlaneGeometry(900, 900), M.ground, 30, GL, 20, { rx: -Math.PI / 2, cast: false });
    const blob = (cx, cz, rx, rz, y, m) => { const g = new THREE.CircleGeometry(1, 64); const me = put(staticG, g, m, cx, y, cz, { rx: -Math.PI / 2, cast: false }); me.scale.set(rx, rz, 1); return me; };
    const land = new THREE.Shape(), LP = [[-5, -7], [61, -7], [66.5, -2], [66.5, 43.5], [47, 43.5], [47, 47.5], [7, 47.5], [7, 43.5], [-5, 43.5]];
    { const R = 2.2, n = LP.length; for (let i = 0; i < n; i++) { const p = LP[i], a = LP[(i + n - 1) % n], b = LP[(i + 1) % n];
        const ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]], la = Math.hypot(...ua), lb = Math.hypot(...ub), r = Math.min(R, la / 2, lb / 2);
        const pa = [p[0] + ua[0] / la * r, p[1] + ua[1] / la * r], pb = [p[0] + ub[0] / lb * r, p[1] + ub[1] / lb * r];
        if (!i) land.moveTo(pa[0], -pa[1]); else land.lineTo(pa[0], -pa[1]); land.quadraticCurveTo(p[0], -p[1], pb[0], -pb[1]); } }
    put(staticG, new THREE.ExtrudeGeometry(land, { depth: -GL - .35, bevelEnabled: true, bevelThickness: .35, bevelSize: .35, bevelSegments: 4, curveSegments: 10 }), M.land, 0, GL, 0, { rx: -Math.PI / 2 });
    // shadows as a soft, light-blue layer (only the shadow is drawn)
    const shadowM = new THREE.ShadowMaterial({ color: 0x55617F, opacity: .2 });
    for (const [y, sz, cx, cz] of [[.075, [71.5, 54.5], 30.75, 20.25], [GL + .05, [420, 420], 30, 20]]) {
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(sz[0], sz[1]), shadowM); sp.rotation.x = -Math.PI / 2; sp.position.set(cx, y, cz); sp.receiveShadow = true; staticG.add(sp);
    }
    // ---- roads: pale asphalt with kerbs and a dashed centre line. A few links are missing on purpose (dead ends, merged blocks) ----
    const SKIP = new Set(['h2:1', 'v5:2', 'v2:3', 'h3:4', 'v1:0']);
    const dash = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor((L - 3) / 1.6); for (let i = 0; i < n; i++) { const t0 = (1.5 + .3 + i * 1.6) / L, t1 = t0 + .8 / L; const ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1; flat(staticG, Math.min(ax, bx) - (x0 === x1 ? .07 : 0), Math.min(az, bz) - (z0 === z1 ? .07 : 0), Math.max(ax, bx) + (x0 === x1 ? .07 : 0), Math.max(az, bz) + (z0 === z1 ? .07 : 0), .075, M.dash); } };
    const seg = (x0, z0, x1, z1) => { flat(staticG, Math.min(x0, x1) - 1.35, Math.min(z0, z1) - 1.35, Math.max(x0, x1) + 1.35, Math.max(z0, z1) + 1.35, .03, M.curb); flat(staticG, Math.min(x0, x1) - 1.15, Math.min(z0, z1) - 1.15, Math.max(x0, x1) + 1.15, Math.max(z0, z1) + 1.15, .055, M.road); dash(x0, z0, x1, z1); };
    for (let r = 0; r < YS.length; r++) for (let c = 0; c < XS.length - 1; c++) if (!SKIP.has('h' + r + ':' + c)) seg(XS[c], YS[r], XS[c + 1], YS[r]);
    for (let c = 0; c < XS.length; c++) for (let r = 0; r < YS.length - 1; r++) if (!SKIP.has('v' + c + ':' + r)) seg(XS[c], YS[r], XS[c], YS[r + 1]);
    seg(16, 40, 16, 45.5);   // the road down to the quay
    // ---- platforms: every block stands on a thin pad with a thin inner frame (reference sheets) ----
    const FRAMES = [];
    for (let r = 0; r < YS.length - 1; r++) for (let c = 0; c < XS.length - 1; c++) {
      const x0 = XS[c] + 1.55, x1 = XS[c + 1] - 1.55, z0 = YS[r] + 1.55, z1 = YS[r + 1] - 1.55;
      put(staticG, RBX(x1 - x0, .26, z1 - z0, .12), M.pad, (x0 + x1) / 2, .13, (z0 + z1) / 2, { cast: false });
      FRAMES.push([x0 + .45, z0 + .45, x1 - .45, z1 - .45]);
    }
    // ---- the old blocks, laid onto the uneven grid ----
    const X = v => remap(v, XS), Y = v => remap(v, YS), K = (x, y) => Math.min(1, remapK(x, XS), remapK(y, YS));
    const box = (x0, y0, x1, y1, h, o) => box0(X(x0), Y(y0), X(x1), Y(y1), h, o);
    const cyl = (x, y, r, h, o) => cyl0(X(x), Y(y), r * K(x, y), h, o);
    const sphere = (x, y, r) => sphere0(X(x), Y(y), r * K(x, y));
    const silo = (x, y, r, h) => silo0(X(x), Y(y), r * K(x, y), h);
    const flatR = (x0, y0, x1, y1, h, m) => flat(staticG, X(x0), Y(y0), X(x1), Y(y1), h, m);
    const pipeRun = (a, b, y) => pipeRun0([X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])], y);
    // pipe racks
    pipeRun([1, -2.2], [59, -2.2], 1.4); pipeRun([-2.2, 1], [-2.2, 39], 1.4);
    const B = (ci, ri) => [ci * 10 + 1.6, ri * 10 + 1.6];
    let a, b;
    // BAZAN
    [a, b] = B(0, 0); box(a, b + 3.6, a + 6.8, b + 6.8, 1.6, { windows: true }); cyl(a + 1.6, b + 1.6, 1.1, 8.5, { rings: 4 }); cyl(a + 4.6, b + 1.4, .8, 6.5, { rings: 3 });
    [a, b] = B(1, 0); cyl(a + 1.6, b + 1.6, 1.2, 6, { rings: 3 }); box(a + 3.4, b + .4, a + 6.6, b + 3, 2.2); cyl(a + 5, b + 1.7, .25, 5.2); box(a + .4, b + 4.2, a + 6.6, b + 6.6, .9);
    [a, b] = B(2, 0); box(a + .2, b + .6, a + 6.6, b + 5.6, 2.4, { windows: true }); box(a + .4, b + 6, a + 3, b + 6.8, .7);
    [a, b] = B(3, 0); cyl(a + 1.6, b + 2, 1.3, 5.2, { rings: 2 }); cyl(a + 4.8, b + 1.8, 1.3, 5.2, { rings: 2 }); box(a + .3, b + 4.4, a + 6.5, b + 6.6, 3, { windows: true });
    [a, b] = B(0, 1); for (const [dx, dy] of [[1.7, 1.7], [5.1, 1.7], [1.7, 5.1], [5.1, 5.1]]) cyl(a + dx, b + dy, 1.5, 2.6, { roof: true });
    [a, b] = B(1, 1); cyl(a + 3.4, b + 3.4, 3, 3.2, { roof: true, rings: 1 });
    [a, b] = B(2, 1); box(a + .3, b + .3, a + 3.8, b + 4, 4.2, { windows: true }); cyl(a + 5.3, b + 1.8, .95, 7.2, { rings: 3 }); cyl(a + 5.2, b + 5.2, 1.1, 4.2, { rings: 2 });
    [a, b] = B(3, 1); box(a + .3, b + .5, a + 6.5, b + 3.3, 1.6); for (let i = 0; i < 4; i++) cyl(a + 1.2 + i * 1.5, b + 1.9, .6, 1.9); box(a + .4, b + 4.4, a + 3.6, b + 6.6, 1.2); cyl(a + 5.4, b + 5.4, .3, 13);
    // CAOL
    [a, b] = B(4, 0); for (const [i, y] of [[0, .3], [1, 2.6], [2, 4.9]]) { box(a + .2, b + y, a + 5, b + y + 1.6, 3.2, { windows: i === 1 }); cyl(a + 5.9, b + y + .8, .28, 6.5); }
    [a, b] = B(5, 0); cyl(a + 1.5, b + 1.6, 1, 9.5, { rings: 4 }); cyl(a + 4.2, b + 1.4, .8, 7.5, { rings: 3 }); box(a + .4, b + 4.4, a + 6.4, b + 6.6, 1.6, { windows: true });
    [a, b] = B(4, 1); sphere(a + 1.6, b + 5, 1.7); sphere(a + 5.1, b + 1.7, 1.7);
    [a, b] = B(5, 1); cyl(a + 3.4, b + 3.4, 3, 3.4, { roof: true, rings: 1, hl: true }); // T-204
    [a, b] = B(4, 2); box(a + .3, b + .3, a + 4, b + 4, 6.2, { windows: true }); box(a + 4.6, b + .4, a + 6.6, b + 6.4, 2.4); box(a + .3, b + 4.6, a + 4, b + 6.6, 1.2);
    [a, b] = B(5, 2); for (const [dx, dy] of [[1.7, 1.7], [5.1, 1.7], [1.7, 5.1], [5.1, 5.1]]) silo(a + dx, b + dy, 1.1, 5.6);
    [a, b] = B(4, 3); box(a + .3, b + .3, a + 6.5, b + 3.4, 3.2, { windows: true }); cyl(a + 1.8, b + 5.2, 1, 4.5, { rings: 2 }); cyl(a + 4.6, b + 5.2, 1, 4.5, { rings: 2 });
    [a, b] = B(5, 3); for (const [dx, dy] of [[1.7, 1.7], [5.1, 1.7], [1.7, 5.1], [5.1, 5.1]]) cyl(a + dx, b + dy, 1.4, 2.4, { roof: true });
    // Gadiv + site services
    [a, b] = B(0, 2); box(a + .2, b + .6, a + 6.6, b + 6.2, 2.6, { windows: true });
    [a, b] = B(1, 2); cyl(a + 1.6, b + 1.8, .9, 7, { rings: 3 }); cyl(a + 4.2, b + 1.4, .65, 5.4, { rings: 2 }); box(a + .4, b + 4.4, a + 6.4, b + 6.6, 1.4, { windows: true });
    [a, b] = B(2, 2); box(a + .3, b + .3, a + 4.2, b + 3.8, 3.6, { windows: true }); cyl(a + 5.4, b + 1.6, .7, 6, { rings: 3 }); cyl(a + 1.6, b + 5.4, 1.1, 1.8, { roof: true }); cyl(a + 4.6, b + 5.4, 1.1, 1.8, { roof: true });
    [a, b] = B(3, 2); for (const [dx, dy] of [[1.7, 1.7], [5.1, 1.7], [1.7, 5.1], [5.1, 5.1]]) cyl(a + dx, b + dy, 1.4, 2.2, { roof: true });
    [a, b] = B(0, 3); box(a + .3, b + .5, a + 3, b + 6.4, 1.6); box(a + 3.6, b + .5, a + 6.5, b + 6.4, 1.6, { windows: true });
    [a, b] = B(1, 3); box(a + .4, b + .8, a + 6.4, b + 4.4, 3.2, { windows: true }); flatR(a + .4, b + 5, a + 6.4, b + 6.6, .06, M.lot); box(a + .8, b + 5.2, a + 3, b + 6.5, .85); box(a + 3.6, b + 5.2, a + 5.8, b + 6.5, .85);
    [a, b] = B(2, 3); box(a + .4, b + .6, a + 6.4, b + 4.6, 1.9, { windows: true, warm: true });
    [a, b] = B(3, 3); box(a + 1, b + 1, a + 4.4, b + 3.6, 1.1, { windows: true }); box(a + 4.8, b + 1, a + 6.4, b + 6, .5);
    // ---- new pieces that make it a place ----
    const piece = (geo, m, x, y, z, o) => put(staticG, geo, m, x, y, z, o);
    // arched hangars (blue ribs), along x
    const hangar = (x0, z0, x1, z1) => { const L = x1 - x0, r = (z1 - z0) / 2, cz = (z0 + z1) / 2, cx = (x0 + x1) / 2;
      piece(new THREE.CylinderGeometry(r, r, L, 40, 1, false, 0, Math.PI), M.white, cx, .02, cz, { rz: Math.PI / 2 });
      for (let i = 1; i < 4; i++) piece(new THREE.CylinderGeometry(r + .04, r + .04, .12, 40, 1, true, 0, Math.PI), M.ring, x0 + L * i / 4, .02, cz, { rz: Math.PI / 2, cast: false });
      piece(new THREE.BoxGeometry(.05, r * .9, r * .9), DET2.navy, x1 + .03, r * .45, cz, { cast: false, recv: false }); };
    // saw-tooth roof sheds, along x
    const saw = (x0, z0, x1, z1, h, n) => { box0(x0, z0, x1, z1, h); const w = (x1 - x0) / n, sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w, 0), new THREE.Vector2(w, w * .55)]);
      for (let i = 0; i < n; i++) piece(new THREE.ExtrudeGeometry(sh, { depth: z1 - z0, bevelEnabled: false }), M.white, x0 + i * w, h, z0, {}); };
    // trucks and cars (dir: 'x' or 'z')
    const truck = (x, z, dir) => { const ax = dir === 'x'; piece(new THREE.BoxGeometry(ax ? 2.4 : 1, 1.05, ax ? 1 : 2.4), M.white, x, .62, z); piece(new THREE.BoxGeometry(ax ? .8 : .95, .85, ax ? .95 : .8), M.crate, x + (ax ? 1.65 : 0), .52, z + (ax ? 0 : 1.65)); };
    const car = (x, z) => piece(new THREE.BoxGeometry(.95, .42, .5), M.white, x, .3, z);
    const crates = (x, z, n) => { for (let i = 0; i < n; i++) { const big = (i * 7) % 3 === 0; piece(new THREE.BoxGeometry(big ? .7 : .5, big ? .55 : .45, big ? .7 : .5), (i % 3) ? M.white : M.crate, x + (i % 4) * .85, (big ? .55 : .45) / 2 + .06, z + Math.floor(i / 4) * .85); } };
    // the quay: a saw-tooth warehouse
    saw(36, 42, 44, 46.2, 1.3, 4);
    // the north edge: a flare stack and a small tank yard on the corner
    cyl0(64, 1, .32, 15); cyl0(63.7, 9, 1, 2.2, { roof: true }); cyl0(63.7, 12.5, 1, 2.2, { roof: true });
  }

  // ---------------- state-dependent: zones, closures, cones ----------------
  function cone(x, z) {
    put(dynG, new THREE.BoxGeometry(.8, .08, .8), M.coneBase, x, .12, z);
    put(dynG, new THREE.ConeGeometry(.34, 1.15, 24), M.cone, x, .72, z);
    put(dynG, new THREE.CylinderGeometry(.19, .25, .2, 24), M.coneBand, x, .62, z, { cast: false });
  }
  const stripeTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#E11D2A';
    for (let x = -64; x < 320; x += 64) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 34, 0); g.lineTo(x + 66, 0); g.lineTo(x + 32, 64); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  })();
  const BAR = { face: new THREE.MeshStandardMaterial({ map: stripeTex, roughness: .6 }), red: mat(0xE11D2A, { roughness: .6 }), post: mat(0xF3F6FD, { roughness: .6 }), foot: mat(0x1D3CC4, { roughness: .7 }) };
  function barrier(x, z, alongX) {
    const L = 2.7, sx = alongX ? 1 : 0, sz = alongX ? 0 : 1;
    for (const k of [-1, 1]) {
      put(dynG, new THREE.BoxGeometry(.55, .12, .55), BAR.foot, x + k * sx * 1.15, .1, z + k * sz * 1.15);
      put(dynG, new THREE.BoxGeometry(.2, 1.7, .2), BAR.post, x + k * sx * 1.15, .95, z + k * sz * 1.15);
    }
    const mats = alongX ? [BAR.red, BAR.red, BAR.red, BAR.red, BAR.face, BAR.face] : [BAR.face, BAR.face, BAR.red, BAR.red, BAR.red, BAR.red];
    put(dynG, new THREE.BoxGeometry(alongX ? L : .18, .64, alongX ? .18 : L), mats, x, 1.5, z);
  }
  function stripAlong(a, b, w, m, dashed) {
    const horiz = a[1] === b[1], len = horiz ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
    const s0 = horiz ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]);
    const piece = (p0, p1) => horiz ? flat(dynG, p0, a[1] - w / 2, p1, a[1] + w / 2, .09, m) : flat(dynG, a[0] - w / 2, p0, a[0] + w / 2, p1, .09, m);
    if (!dashed) return piece(s0 + 1.1, s0 + len - 1.1);
    for (let p = s0 + 1.3; p < s0 + len - 1.3; p += 2) piece(p, Math.min(p + 1.2, s0 + len - 1.3));
  }
  function buildDynamic() {
    while (dynG.children.length) { const c = dynG.children.pop(); c.geometry.dispose(); if (c.material.dispose && c.material.__own) c.material.dispose(); }
    for (const z of ZONES) {
      const on = S.zone === z.id, dim = S.zone && !on;
      const m = new THREE.MeshBasicMaterial({ color: dim ? 0xEEF1F6 : z.tint, transparent: true, opacity: dim ? .55 : on ? .09 : .04, depthWrite: false }); m.__own = true;
      flat(dynG, z.r[0], z.r[1], z.r[2], z.r[3], .02, m, { recv: false });
    }
    if (!VIEWER) stripAlong(...pathPts(GHOST.path), .9, M.ghost, true);
    for (const c of WORKS.filter(visible)) {
      if (c.st === 'fixed') { if (S.sel === c.id) stripAlong(...pathPts(c.path), 2.1, M.selFixed); continue; }   // a reopened road is a normal road; only when you pick it does it light up softly, so you can see which road it is
      const [A, Z] = pathPts(c.path);
      if (c.st === 'planned') { stripAlong(A, Z, 1.2, M.planned, true); continue; }
      stripAlong(A, Z, 2, M.closed);
      const vert = A[0] === Z[0], dir = vert ? Math.sign(Z[1] - A[1]) : Math.sign(Z[0] - A[0]);
      for (const [p, d] of [[A, 1.6 * dir], [Z, -1.6 * dir]]) vert ? barrier(p[0], p[1] + d, true) : barrier(p[0] + d, p[1], false);
    }
  }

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
  function collectLabels() { LBL = [...labEl.querySelectorAll('.lb')].map(el => { const [x, y, z] = el.dataset.p.split(',').map(Number); return { el, v: new THREE.Vector3(x, y, z) }; }); }
  const tmp = new THREE.Vector3();
  function project(v) { tmp.copy(v).project(camera); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, behind: tmp.z > 1 }; }
  let lastLvl = '';
  function updateLabels() {
    const d = camera.position.distanceTo(controls.target);
    const lvl = d > 170 ? 'far' : d > 95 ? 'mid' : 'near';
    if (lvl !== lastLvl) { labEl.dataset.zoom = lvl; lastLvl = lvl; }
    for (const L of LBL) { const p = project(L.v); L.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; L.el.style.visibility = (p.behind || p.y < 74 || p.x < 385) ? 'hidden' : ''; /* never under the top bar or the left column */ }
    placeCallout();
  }

  // ---------------- camera moves ----------------
  const AZ0 = Math.PI / 4, POL0 = .92;
  const viewAt = (tx, tz, dist, az = currentAz(), pol = POL0) => ({ target: new THREE.Vector3(tx, 0, tz), pos: new THREE.Vector3(tx + dist * Math.sin(pol) * Math.sin(az), dist * Math.cos(pol), tz + dist * Math.sin(pol) * Math.cos(az)) });
  function currentAz() { const o = camera.position.clone().sub(controls.target); return Math.atan2(o.x, o.z); }
  let fly = null;
  function flyTo(v, dur = 700) { fly = { t0: performance.now(), dur, p0: camera.position.clone(), q0: controls.target.clone(), p1: v.pos, q1: v.target }; }
  function stepFly(now) {
    if (!fly) return;
    const p = Math.min(1, (now - fly.t0) / fly.dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.q0, fly.q1, e);
    if (p >= 1) fly = null;
  }
  const startView = () => viewAt(44, 18, 128, AZ0);
  const jobView = () => S.detail ? viewAt(62, 10, 66, currentAz()) : viewAt(57, 15, 62, currentAz());   // with details open, keep the road left of the panel
  const wholeView = () => viewAt(30, 20, 220, currentAz());
  function orbitBy(rad) {
    const o = camera.position.clone().sub(controls.target), r = Math.hypot(o.x, o.z), az = Math.atan2(o.x, o.z) + rad;
    flyTo({ target: controls.target.clone(), pos: new THREE.Vector3(controls.target.x + r * Math.sin(az), camera.position.y, controls.target.z + r * Math.cos(az)) }, 600);
  }
  function zoomBy(f) {
    const o = camera.position.clone().sub(controls.target), d = THREE.MathUtils.clamp(o.length() * f, controls.minDistance, controls.maxDistance);
    flyTo({ target: controls.target.clone(), pos: controls.target.clone().add(o.setLength(d)) }, 450);
  }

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
        ${VIEWER || MANAGER ? '' : `<button data-act="myjob" class="txt">${ic(I.target, 16)}${t('myJob')}</button>`}<button data-act="whole" class="txt">${ic(I.expand, 16)}${t('whole')}</button><button data-act="top" class="txt ${S.top ? 'on' : ''}">${ic(I.top, 16)}${S.top ? '3D view' : 'Flat view'}</button></div>
      </div>
      <div class="hint">${t('hint')}</div>`;
  }

  function render() {
    buildDynamic();
    labEl.innerHTML = labelsHTML();
    uiEl.innerHTML = topbar() + left() + right() + callout() + bottom();
    collectLabels();
    coEl = uiEl.querySelector('.callout');
    if (coEl) { const c = WORKS.find(x => x.id === coEl.dataset.for), m = mid(pathPts(c.path)); coV = new THREE.Vector3(m[0], .1, m[1]); }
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
    if (a === 'top') { S.top = !S.top; controls.minPolarAngle = S.top ? 0.02 : .45; controls.maxPolarAngle = S.top ? 0.05 : 1.1; render(); return flyTo(S.top ? viewAt(30, 20, 200, 0, 0.03) : wholeView()); }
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
      return flyTo(c.mine ? jobView() : viewAt(m[0], m[1], 64, c.az ?? currentAz(), .62));
    }
    if (a !== 'user') S.user = el.closest('.pop-user') ? S.user : false;
    render();
  });
  // a gentle hint the first time someone grabs the map
  renderer.domElement.addEventListener('pointerdown', () => root.classList.add('touched'), { once: true });

  // ---------------- run ----------------
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  const q = new URLSearchParams(location.search);
  if (q.get('time')) S.time = q.get('time');
  if (q.get('detail')) S.detail = true;
  buildStatic();
  const v0 = q.get('view') === 'whole' ? wholeView() : startView();
  camera.position.copy(v0.pos); controls.target.copy(v0.target); controls.update();
  fit(); render();
  // deep link from Alerts: index.html?sel=c2 opens the map on that road
  if (q.get('sel') && WORKS.find(c => c.id === q.get('sel'))) { const c = WORKS.find(x => x.id === q.get('sel')); if (!visible(c)) S.time = c.when === 'today' ? 'today' : 'week'; S.sel = c.id; S.co = true; render(); const m = mid(pathPts(c.path)); const v = c.mine ? jobView() : viewAt(m[0], m[1], 64, c.az ?? currentAz(), .62); camera.position.copy(v.pos); controls.target.copy(v.target); controls.update(); }
  (function loop(now) { stepFly(now); controls.update(); renderer.render(scene, camera); updateLabels(); requestAnimationFrame(loop); })(performance.now());
})();
