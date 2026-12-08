/* Bazan Operations Center: "History" (manager lens). Every job, every step, who and when: the proof behind "100% digital records".
   Left = search + filters + past jobs · right = the selected job's full timeline (audit log) and export for the safety report. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  // e: [time, who, what, kind, extra]  kind: ok | warn | back | info | em | photo
  const JOBS = [
    { id: 'h1', no: '2402', title: 'Manhole cover fix', road: ['B813', 'B814'], zone: 'CAOL', kind: 'planned', owner: 'Gal R. · contractor (by David I.)', dates: 'Wed 22/05 · 06:00–09:42', res: ['Missing items', 'amber'], map: 'reopened',
      e: [
        ['Mon 20/05 13:10', 'David I.', 'Asked to close B813 → B814 for Gal R. (contractor, gets an SMS link)', 'info'],
        ['Mon 20/05 13:10', 'System', 'Checks: fire trucks can get everywhere · no other closure then', 'ok'],
        ['Mon 20/05 15:02', 'Moran A.', 'Approved', 'ok'],
        ['Tue 21/05 16:40', 'Eli M. · warehouse', 'Gear ready at Gate 3, Bay 2: 2 barriers, 6 cones, 1 sign', 'info'],
        ['Wed 22/05 05:42', 'Gal R.', 'Picked up the gear (checked at the gate by Eli M.)', 'info'],
        ['Wed 22/05 06:00', 'Gal R.', '“I’m responsible for this road” · road closed', 'em'],
        ['Wed 22/05 09:20', 'Gal R.', 'The job is done · photo of the road', 'photo'],
        ['Wed 22/05 09:31', 'Moran A.', 'Checked: road clear, barriers off · opened the road', 'ok'],
        ['Wed 22/05 09:42', 'Eli M. · warehouse', 'Gear back · 2 cones missing → put on this job', 'warn']
      ] },
    { id: 'h2', no: '2398', title: 'Steam leak at B71', road: ['B71', 'B73'], zone: 'Gadiv', kind: 'emergency', owner: 'Ronen S.', dates: 'Sun 19/05 · 02:14–05:50', res: ['Emergency', 'red'], map: 'reopened',
      e: [
        ['Sun 19/05 02:14', 'Ronen S.', 'Emergency: closed B71 → B73 now (steam leak on line 4)', 'em'],
        ['Sun 19/05 02:14', 'System', 'Alert to Moran A. and the control room · fire trucks go around by B83', 'warn'],
        ['Sun 19/05 02:31', 'Moran A.', 'Checked after the fact: OK to keep closed', 'ok'],
        ['Sun 19/05 05:40', 'Ronen S.', 'The job is done · photo of the road', 'photo'],
        ['Sun 19/05 05:50', 'Moran A.', 'Opened the road', 'ok']
      ] },
    { id: 'h3', no: '2406', title: 'Pipe leak near T-204', road: ['B105', 'B95'], zone: 'CAOL', kind: 'planned', owner: 'David I.', dates: 'Wed 22/05 · since 07:10', res: ['Open now', 'blue'], map: 'closed',
      e: [
        ['Mon 20/05 05:48', 'David I.', 'Asked to close B105 → B95 · leak on the cooling line', 'info'],
        ['Mon 20/05 06:02', 'Moran A.', 'Approved', 'ok'],
        ['Mon 20/05 06:40', 'Eli M. · warehouse', 'Gear ready at Gate 3 · 6 items', 'info'],
        ['Wed 22/05 07:10', 'David I.', '“I’m responsible for this road” · road closed', 'em'],
        ['Wed 22/05 09:05', 'David I.', 'Asked for more time: 14:00 → 16:00 (part didn’t fit)', 'warn'],
        ['Wed 22/05 09:12', 'Moran A.', 'More time OK until 16:00 · map updated for everyone', 'ok']
      ] },
    { id: 'h4', no: '2371', title: 'Drain cover replaced', road: ['B913', 'B813'], zone: 'CAOL', kind: 'planned', owner: 'David I.', dates: 'Tue 14/05 · 07:00–11:30', res: ['On time', 'green'], map: 'reopened',
      e: [
        ['Fri 10/05 11:20', 'David I.', 'Asked to close B913 → B813', 'info'],
        ['Fri 10/05 13:05', 'Moran A.', 'Approved', 'ok'],
        ['Mon 13/05 15:30', 'Eli M. · warehouse', 'Gear ready at Gate 3', 'info'],
        ['Tue 14/05 07:00', 'David I.', '“I’m responsible for this road” · road closed', 'em'],
        ['Tue 14/05 11:10', 'David I.', 'The job is done · photo', 'photo'],
        ['Tue 14/05 11:30', 'Moran A.', 'Opened the road · gear back, all there', 'ok']
      ] },
    { id: 'h5', no: '2388', title: 'Fence posts at north gate', road: ['B114', 'B11A'], zone: 'BAZAN', kind: 'planned', owner: 'Shimon K.', dates: 'Thu 16/05 · 08:00–14:10', res: ['2 h late', 'amber'], map: 'reopened',
      e: [
        ['Tue 14/05 09:00', 'Shimon K.', 'Asked to close B114 → B11A', 'info'],
        ['Tue 14/05 10:40', 'Moran A.', 'Sent back: pick another time (crane lift on B81 the same morning)', 'back'],
        ['Tue 14/05 12:15', 'Shimon K.', 'New time: Thu 08:00–12:00 · sent again', 'info'],
        ['Tue 14/05 12:40', 'Moran A.', 'Approved', 'ok'],
        ['Thu 16/05 08:00', 'Shimon K.', '“I’m responsible for this road” · road closed', 'em'],
        ['Thu 16/05 11:30', 'Shimon K.', 'Asked for more time: 12:00 → 14:00', 'warn'],
        ['Thu 16/05 14:10', 'Moran A.', 'Opened the road', 'ok']
      ] },
    { id: 'h6', no: '2350', title: 'Pump seal change', road: ['B86', 'B76'], zone: 'CAOL', kind: 'planned', owner: 'David I.', dates: 'Thu 02/05 · 06:00–10:00', res: ['On time', 'green'], map: 'reopened',
      e: [['Mon 29/04 10:00', 'David I.', 'Asked to close B86 → B76', 'info'], ['Mon 29/04 11:30', 'Moran A.', 'Approved', 'ok'], ['Thu 02/05 06:00', 'David I.', 'Road closed', 'em'], ['Thu 02/05 09:45', 'David I.', 'The job is done · photo', 'photo'], ['Thu 02/05 10:00', 'Moran A.', 'Opened the road', 'ok']] },
    { id: 'h7', no: '2341', title: 'Gas smell near B92', road: ['B92', 'B93'], zone: 'BAZAN', kind: 'emergency', owner: 'Yossi P.', dates: 'Sat 27/04 · 22:40–23:55', res: ['Emergency', 'red'], map: 'reopened',
      e: [['Sat 27/04 22:40', 'Yossi P.', 'Emergency: closed B92 → B93 now (gas smell)', 'em'], ['Sat 27/04 22:58', 'Moran A.', 'Checked after the fact: OK', 'ok'], ['Sat 27/04 23:50', 'Yossi P.', 'All clear · photo', 'photo'], ['Sat 27/04 23:55', 'Moran A.', 'Opened the road', 'ok']] },
    { id: 'h8', no: '2322', title: 'Cable tray repair', road: ['B10C', 'B10D'], zone: 'CAOL', kind: 'planned', owner: 'David I.', dates: 'Sun 21/04 · 07:00–13:00', res: ['Sent back once', 'grey'], map: 'reopened',
      e: [['Wed 17/04 08:10', 'David I.', 'Asked to close B10C → B10D', 'info'], ['Wed 17/04 09:00', 'Moran A.', 'Sent back: add a safety plan', 'back'], ['Wed 17/04 10:20', 'David I.', 'Added the plan · sent again', 'info'], ['Wed 17/04 10:45', 'Moran A.', 'Approved', 'ok'], ['Sun 21/04 07:00', 'David I.', 'Road closed', 'em'], ['Sun 21/04 12:40', 'David I.', 'The job is done · photo', 'photo'], ['Sun 21/04 13:00', 'Moran A.', 'Opened the road', 'ok']] }
  ];

  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };

  const S = { sel: new URLSearchParams(location.search).get('job') || 'h1', zone: 'All', kind: 'All', exp: false };

  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', right: '<path d="M9 6l6 6-6 6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 2h6l1-2h5"/>', hist: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html#manager">${ic(I.map)}<span>Map</span></a><a href="approvals.html">${ic(I.inbox)}<span>Approvals</span><em class="work">7</em></a><a href="plan.html">${ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')}<span>Week plan</span><em>3</em></a><a class="on">${ic(I.hist)}<span>History</span></a><a>${ic(I.bell)}<span>Alerts</span><em>1</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av mgr-av">MA</span><span class="u-t"><b>Moran A.</b><span>Manager · CAOL + Gadiv</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }
  const shown = () => JOBS.filter(j => (S.zone === 'All' || j.zone === S.zone) && (S.kind === 'All' || j.kind === S.kind.toLowerCase()));
  function list() {
    const L = shown();
    return `<main class="glass hl">
      <div class="h-row"><div><h1>History</h1><p>Every job, every step: who did it and when.</p></div><div class="srch">${ic(I.search, 16)}<span>Road, job no. or name</span></div></div>
      <div class="hs-row">
        <div><b>42</b><span>jobs this month</span></div><div><b class="g">95%</b><span>roads opened on time</span></div>
        <div><b class="r">3</b><span>emergencies</span></div><div><b>0</b><span>jobs without records</span></div>
      </div>
      <div class="hf">
        <span class="fl">Zone</span>${['All', 'BAZAN', 'CAOL', 'Gadiv'].map(z => `<button class="chip ${S.zone === z ? 'on' : ''}" data-zone="${z}">${z}</button>`).join('')}
        <span class="fl sp">Kind</span>${['All', 'Planned', 'Emergency'].map(k => `<button class="chip ${S.kind === k ? 'on' : ''}" data-kind="${k}">${k}</button>`).join('')}
        <span class="grow"></span><span class="chip ghost">Last 30 days ${ic(I.chev, 12)}</span>
      </div>
      <div class="hrows">${L.map(j => `<button class="hrow ${S.sel === j.id ? 'sel' : ''}" data-sel="${j.id}">
          <span class="h-n"><b>${j.kind === 'emergency' ? '<i class="em-tag">Emergency</i>' : ''}${j.title}</b><span>#${j.no} · ${j.owner}</span></span>
          <code>${j.road[0]} → ${j.road[1]}</code>
          <span class="h-d">${j.dates}</span>
          <span class="res r-${j.res[1]}">${j.res[0]}</span>${ic(I.right, 16)}
        </button>`).join('') || '<p class="none">No jobs match.</p>'}</div>
    </main>`;
  }
  function miniMap(j) {
    const a = node(j.road[0]), b = node(j.road[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let s = `<svg class="mini" viewBox="${mx - 24} ${my - 9} 48 18" preserveAspectRatio="xMidYMid slice"><rect x="-20" y="-20" width="100" height="80" fill="#F4F6FA"/>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.6}" y="${YS[r] + 1.6}" width="6.8" height="6.8" rx=".8" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.4"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="2"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.4"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="2"/>`;
    const col = j.map === 'closed' ? '#F04E4E' : '#FF8A3D';
    s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="2" stroke-linecap="round" opacity="${j.map === 'closed' ? 1 : .55}"/>`;
    for (const p of [a, b]) s += `<circle cx="${p[0]}" cy="${p[1]}" r="1.05" fill="#fff" stroke="${col}" stroke-width=".35"/>`;
    s += `<text x="${a[0]}" y="${a[1] - 1.8}" class="mn">${j.road[0]}</text><text x="${b[0]}" y="${b[1] + 3}" class="mn">${j.road[1]}</text></svg>`;
    return `<div class="mini-w">${s}<span class="m-tag ${j.map === 'closed' ? 'mt-c' : 'mt-o'}">${j.map === 'closed' ? 'Closed now' : 'Open again'}</span></div>`;
  }
  function detail() {
    const j = JOBS.find(x => x.id === S.sel) || JOBS[0];
    return `<aside class="glass jd hd">
      <div class="sc-h"><span class="res r-${j.res[1]}">${j.res[0]}</span><code>#${j.no}</code></div>
      <h2>${j.title}</h2>
      <p class="h-sub"><code>${j.road[0]} → ${j.road[1]}</code> · ${j.zone} · ${j.dates}</p>
      ${miniMap(j)}
      <h4>Everything that happened · ${j.e.length} steps</h4>
      <ol class="audit">${j.e.map(([t, who, what, k]) => `<li class="a-${k}"><i></i><div><span class="a-w"><b>${who}</b><time>${t}</time></span><p>${what}</p>${k === 'photo' ? `<span class="ph">${ic(I.cam, 16)}<small>road-${j.no}.jpg</small></span>` : ''}</div></li>`).join('')}</ol>
      <div class="d-a"><button class="b-sec ${S.exp ? 'done' : ''}" data-act="exp">${S.exp ? `${ic(I.check, 16)}Ready · safety-report-${j.no}.pdf` : `${ic(I.doc, 16)}Export for safety report (PDF)`}</button></div>
    </aside>`;
  }
  function render() { root.innerHTML = `<div class="bg"></div>${topbar()}${list()}${detail()}`; }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-sel],[data-zone],[data-kind],[data-act]');
    if (!el) return;
    const d = el.dataset;
    if (d.sel) { S.sel = d.sel; S.exp = false; }
    else if (d.zone) S.zone = d.zone;
    else if (d.kind) S.kind = d.kind;
    else if (d.act === 'exp') S.exp = true;
    if (!shown().some(j => j.id === S.sel) && shown()[0]) S.sel = shown()[0].id;
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
