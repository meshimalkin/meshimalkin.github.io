/* Bazan Operations Center: "Week plan" (manager lens).
   One question: where does this week clash?
   Left = every closure of the week on one line per job (not a calendar: a calendar hides two closures at the same hour) + the clashes on top.
   Right = the map of the chosen day, and the chosen clash or job with one next step.
   Three kinds of clash: fire trucks lose their way · one crew in two places · gear that can't be ready without the manager's OK.
   Copy rule: plain, short instructions. No KPIs, no charts. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');
  const M = window.BzMap;

  // ---------------- data (same week, same jobs as the rest of the prototype) ----------------
  // days: today is Wed 22/05, the plant works a 5-day week (Fri/Sat are thin columns)
  const DAYS = [
    { k: 'd0', d: 'Wed', n: '22/05', lab: 'Today' }, { k: 'd1', d: 'Thu', n: '23/05', lab: 'Tomorrow' },
    { k: 'd2', d: 'Fri', n: '24/05', we: true }, { k: 'd3', d: 'Sat', n: '25/05', we: true },
    { k: 'd4', d: 'Sun', n: '26/05' }, { k: 'd5', d: 'Mon', n: '27/05' }, { k: 'd6', d: 'Tue', n: '28/05' }
  ];
  const H0 = 5, H1 = 23, NOW = 9.7; // the day runs 05:00–23:00 on the line · now = 09:42
  // who to talk to: everyone in the plan has a role and an extension (field crews carry the plant phone)
  const P = {
    'Kobi L.': ['KL', 'Shift lead · Operations B', '4412'], 'David I.': ['DI', 'Work owner · Pipe team 2', '3317'], 'Ronen S.': ['RS', 'Crew lead · Pump crew', '3290'],
    'Itzik B.': ['IB', 'Crew lead · Tank crew', '3502'], 'Avi C.': ['AC', 'Work owner · Lifting crew', '3368'], 'Dana K.': ['DK', 'Work owner · Mechanical team', '2241'],
    'Yossi P.': ['YP', 'Work owner · Electric team', '2875'], 'Shimon K.': ['SK', 'Maintenance · asked for the contractor', '2190'], 'Eli M.': ['EM', 'Warehouse · Gate 3', '1150']
  };
  // st: closed · planned (approved) · wait (waiting for your OK) · em (emergency, closed now)
  const JOBS = [
    { id: 'c5', no: '2441', t: 'Gas smell near B84', who: 'Kobi L.', crew: 'Operations', road: ['B84', 'B85'], day: 'd0', a: 9.08, b: 23, st: 'em', open: true, when: 'Closed since 09:05 · until the line is safe' },
    { id: 'c1', no: '2406', t: 'Pipe leak near T-204', who: 'David I.', crew: 'Pipe team 2', road: ['B105', 'B95'], day: 'd0', a: 7.17, b: 14, ext: 16, st: 'closed', when: '07:10–14:00 · asks until 16:00' },
    { id: 'w2', no: '2429', t: 'Steam trap change', who: 'Ronen S.', crew: 'Pump crew', road: ['B86', 'B76'], day: 'd0', a: 13, b: 16, st: 'planned', when: '13:00–16:00' },
    { id: 'q4', no: '2437', t: 'Pump check near solvent tanks', who: 'Ronen S.', crew: 'Pump crew', road: ['B913', 'B813'], day: 'd0', a: 13, b: 15, st: 'wait', when: '13:00–15:00', req: 'q4' },
    { id: 'c4', no: '2427', t: 'Tank cleaning prep', who: 'Itzik B.', crew: 'Tank crew', road: ['B11D', 'B11E'], day: 'd0', a: 20, b: 23, st: 'planned', when: '20:00–23:00' },
    { id: 'q1', no: '2433', t: 'Crane lift at aromatics unit', who: 'Avi C.', crew: 'Lifting crew', road: ['B81', 'B91'], day: 'd1', a: 6, b: 10, st: 'wait', when: '06:00–10:00', req: 'q1', gear: 'Mobile crane' },
    { id: 'q6', no: '2439', t: 'Pipe rack repair, west', who: 'Dana K.', crew: 'Mechanical team', road: ['B83', 'B92'], day: 'd1', a: 7, b: 11, st: 'wait', when: '07:00–11:00', req: 'q6' },
    { id: 'j3', no: '2431', t: 'Valve swap at polymer silos', who: 'David I.', crew: 'Pipe team 2', road: ['B10D', 'B914'], day: 'd1', a: 7, b: 12, st: 'planned', when: '07:00–12:00' },
    { id: 'q3', no: '2435', t: 'Scaffolding at control room', who: 'Yossi P.', crew: 'Electric team', road: ['B11B', 'B11C'], day: 'd4', a: 8, b: 16, st: 'wait', when: '08:00–16:00', req: 'q3' },
    { id: 'c3', no: '2425', t: 'Road resurfacing', who: 'Shimon K.', crew: 'Road contractor', road: ['B74', 'B75'], day: 'd6', a: 5, b: 23, st: 'planned', when: 'All day' }
  ];
  // each clash names the jobs it touches and the one fix that clears it
  const CL = [
    { id: 'k1', kind: 'fire', day: 'd1', jobs: ['q1', 'q6'], t: 'Fire trucks can’t reach BAZAN in time',
      d: 'From 07:00 to 10:00 both ways north are closed. Trucks need 6 min. The limit is 4.',
      fix: 'Ask Dana to start at 10:00', done: 'Dana gets a message now. When she says yes, the pipe rack repair moves to 10:00–14:00 and the trucks keep a way north.',
      move: { id: 'q6', a: 10, b: 14, when: '10:00–14:00 · new time, if Dana says yes' } },
    { id: 'k2', kind: 'crew', day: 'd0', jobs: ['w2', 'q4'], t: 'Ronen’s crew is in two places at 13:00',
      d: 'The pump crew has the steam trap change and the pump check at the same time. Four people, two roads.',
      fix: 'Ask Ronen to move the pump check to tomorrow', done: 'Ronen gets a message now. When he says yes, the pump check moves to tomorrow 13:00–15:00.',
      move: { id: 'q4', day: 'd1', a: 13, b: 15, when: 'Tomorrow 13:00–15:00 · new time, if Ronen says yes' } },
    { id: 'k3', kind: 'gear', day: 'd1', jobs: ['q1'], t: 'The crane won’t be ready without your OK',
      d: 'Heavy gear waits for you. Eli must book the crane by 16:00 today for the 05:30 pickup tomorrow.',
      talk: ['Eli M.'], fix: 'Approve the crane lift', done: 'Approved. Eli books the crane for tomorrow 05:30. Avi gets a message.',
      approve: 'q1' }
  ];
  const KIND = { fire: ['Fire trucks', 'truck'], crew: ['Same crew', 'team'], gear: ['Gear', 'box'] };
  const ST = { em: ['Emergency · closed now', 'em'], closed: ['Closed now', 'closed'], planned: ['Approved · coming up', 'planned'], wait: ['Waiting for your OK', 'wait'] };

  const q = new URLSearchParams(location.search);
  const S = { day: q.get('day'), sel: { k: 'clash', id: q.get('clash') || 'k1' }, fixed: {}, told: false, compose: false, toast: '' };

  const job = id => JOBS.find(j => j.id === id);
  // a fix moves or approves a job; the line and the map read the job through this
  const view = j => {
    let v = { ...j };
    for (const c of CL) if (S.fixed[c.id]) { if (c.move && c.move.id === j.id) v = { ...v, ...c.move, moved: true, st: v.st }; if (c.approve === j.id) v.st = 'planned'; }
    return v;
  };
  if (q.has('mail')) S.compose = true;
  if (!S.day) S.day = (CL.find(c => c.id === S.sel.id) || CL[0]).day;
  const open = () => CL.filter(c => !S.fixed[c.id]);
  const inClash = id => open().filter(c => c.jobs.includes(id));
  const dayOf = k => DAYS.find(d => d.k === k);
  const dayName = k => { const d = dayOf(k); return d.lab ? `${d.lab} · ${d.d} ${d.n}` : `${d.d} ${d.n}`; };

  // ---------------- icons ----------------
  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    hist: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/><path d="M12 8v4l3 2"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', mega: '<path d="M3 10v4h3l7 5V5L6 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  const EM = () => JOBS.find(j => j.st === 'em');
  // a person: who they are, and the two ways to reach them now
  const person = (name, note) => { const p = P[name]; return `<div class="pp"><span class="av sm pp-av">${p[0]}</span><span class="pp-t"><b>${name}${note ? ` <i>${note}</i>` : ''}</b><span>${p[1]} · ext. ${p[2]}</span></span>
      <button class="pp-b" data-call="${name}" aria-label="Call ${name}">${ic(I.phone, 16)}</button><button class="pp-b" data-msg="${name}" aria-label="Message ${name}">${ic(I.chat, 16)}</button></div>`; };

  // ---------------- parts ----------------
  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html#manager">${ic(I.map)}<span>Map</span></a><a href="approvals.html">${ic(I.inbox)}<span>Approvals</span><em class="work">7</em></a><a class="on">${ic(I.cal)}<span>Week plan</span>${open().length ? `<em>${open().length}</em>` : ''}</a><a href="history.html">${ic(I.hist)}<span>History</span></a><a>${ic(I.bell)}<span>Alerts</span><em>1</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av mgr-av">MA</span><span class="u-t"><b>Moran A.</b><span>Manager · CAOL + Gadiv</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }

  // the clashes, on top: the reason this screen exists
  function clashes() {
    const n = open().length;
    const card = c => {
      const f = S.fixed[c.id], on = S.sel.k === 'clash' && S.sel.id === c.id;
      return `<button class="kc k-${c.kind} ${on ? 'on' : ''} ${f ? 'fx' : ''}" data-clash="${c.id}">
        <span class="kc-i">${ic(f ? I.check : I[KIND[c.kind][1]], 17)}</span>
        <span class="kc-t"><i>${f ? 'Fixed' : KIND[c.kind][0]} · ${dayOf(c.day).lab || dayOf(c.day).d}</i><b>${c.t}</b></span>
      </button>`;
    };
    return `<div class="wp-h"><div><h1>This week</h1><p>${n ? `<b>${n} thing${n > 1 ? 's' : ''} clash.</b> Fix them before the day comes.` : '<b>Nothing clashes this week.</b> Every road, crew and crane fits.'}</p></div>
        <div class="wlg"><span><i class="l-c"></i>Closed now</span><span><i class="l-p"></i>Approved</span><span><i class="l-w"></i>Waiting for your OK</span></div></div>
      <div class="kcs">${CL.map(card).join('')}</div>`;
  }

  // the week, one line per job: day columns, bars by the hour
  function week() {
    const cols = DAYS.map(d => `<button class="dh ${d.we ? 'we' : ''} ${S.day === d.k ? 'on' : ''}" data-day="${d.k}"><b>${d.lab || d.d}</b><span>${d.we ? d.n.slice(0, 2) : d.d + ' ' + d.n}</span>${open().some(c => c.day === d.k) ? `<em>${open().filter(c => c.day === d.k).length}</em>` : ''}</button>`).join('');
    const rows = JOBS.map(view).sort((x, y) => DAYS.findIndex(d => d.k === x.day) - DAYS.findIndex(d => d.k === y.day) || x.a - y.a).map(j => {
      const hot = inClash(j.id), sel = S.sel.k === 'job' && S.sel.id === j.id, mark = S.sel.k === 'clash' && (CL.find(c => c.id === S.sel.id) || {}).jobs.includes(j.id);
      const cells = DAYS.map(d => {
        if (d.k !== j.day) return `<span class="wcell ${d.we ? 'we' : ''} ${S.day === d.k ? 'on' : ''}"></span>`;
        const p = h => ((Math.max(H0, Math.min(H1, h)) - H0) / (H1 - H0) * 100).toFixed(2);
        const ext = j.ext ? `<i class="wbar ext" style="left:${p(j.b)}%;width:${p(j.ext) - p(j.b)}%"></i>` : '';
        const now = d.k === 'd0' ? `<i class="wnow" style="left:${p(NOW)}%"></i>` : '';
        return `<span class="wcell ${d.we ? 'we' : ''} ${S.day === d.k ? 'on' : ''}">${now}${ext}<i class="wbar s-${j.st} ${j.open ? 'open' : ''} ${j.moved ? 'mv' : ''}" style="left:${p(j.a)}%;width:${Math.max(4, p(j.b) - p(j.a))}%"></i>${hot.length ? `<i class="hot" style="left:${p(j.a)}%">${ic(I.warn, 11)}</i>` : ''}</span>`;
      }).join('');
      return `<button class="wrow ${sel ? 'sel' : ''} ${mark ? 'mark' : ''} ${hot.length ? 'has' : ''}" data-job="${j.id}">
        <span class="rl"><b>${j.t}</b><span><code>${j.road[0]} → ${j.road[1]}</code> · ${j.who}</span></span>${cells}</button>`;
    }).join('');
    return `<div class="wk"><div class="wrow hd"><span class="rl"><i>Job · road · who asked</i></span>${cols}</div><div class="rows">${rows}</div>
      <div class="ax"><span class="rl"></span><span class="ax-t">Each day runs 05:00 → 23:00 · <i class="nw"></i> now, 09:42</span></div></div>`;
  }

  // the chosen day on the map: every closure of that day, the clash roads marked
  function dayMap() {
    const js = JOBS.map(view).filter(j => j.day === S.day);
    const c = S.sel.k === 'clash' ? CL.find(x => x.id === S.sel.id) : null;
    const focus = c && c.day === S.day ? c.jobs : S.sel.k === 'job' ? [S.sel.id] : S.sel.k === 'day' ? js.map(j => j.id) : [];
    const col = { em: '#F04E4E', closed: '#F04E4E', planned: '#8E7CF6', wait: '#7C84A0' };
    let s = `<svg class="site" viewBox="-6 -7 72 54"><rect x="-6" y="-7" width="72" height="54" fill="#F4F6FA"/>`;
    for (const [n, x, y, w, h, cc, lx, ly] of [['BAZAN', -3.5, -3.5, 43.5, 23.5, '#3461FF', 20, -4.4], ['CAOL', 40, -3.5, 23.5, 47, '#22A565', 52, -4.4], ['GADIV', -3.5, 20, 43.5, 23.5, '#8E7CF6', 20, 45.6]])
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" fill="${cc}" fill-opacity=".045"/><text class="zl" x="${lx}" y="${ly}">${n}</text>`;
    for (let cc = 0; cc < 6; cc++) for (let r = 0; r < 4; r++) s += `<rect x="${cc * 10 + 1.6}" y="${r * 10 + 1.6}" width="6.8" height="6.8" rx=".7" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (let y = 0; y <= 40; y += 10) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.3"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="1.9"/>`;
    for (let x = 0; x <= 60; x += 10) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.3"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="1.9"/>`;
    // fire trucks: the station, and both ways north when they are the problem
    if (c && c.kind === 'fire' && c.day === S.day) {
      const ok = S.fixed[c.id];
      s += `<polyline points="25,30 30,30 30,0" fill="none" stroke="${ok ? '#22A565' : '#D62E2E'}" stroke-width=".7" stroke-dasharray=".2 1" stroke-linecap="round" opacity="${ok ? .35 : .5}"/>`;
      s += `<polyline points="25,30 20,30 20,20 30,20 30,0" fill="none" stroke="${ok ? '#22A565' : '#D62E2E'}" stroke-width=".7" stroke-dasharray=".2 1" stroke-linecap="round" opacity="${ok ? 1 : .5}"/>`;
    }
    s += `<g transform="translate(22.8 31.8)"><rect width="4.4" height="4.4" rx="1.1" fill="#22A565"/><g transform="translate(.7 .7) scale(.125)" stroke="#fff" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${I.truck}</g></g>`;
    s += `<g transform="translate(${M.GATE[0] - 2} ${M.GATE[1] - 2})"><circle cx="2" cy="2" r="2" fill="#3461FF" stroke="#fff" stroke-width=".35"/><path transform="translate(.9 .9) scale(.092)" d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z M3 7.5L12 12l9-4.5M12 12v9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></g><text class="gl3" x="${M.GATE[0]}" y="${M.GATE[1] + 4.2}">Gate 3 · gear</text>`;
    for (const j of js) {
      const a = M.node(j.road[0]), b = M.node(j.road[1]), f = focus.includes(j.id), dash = j.st === 'wait' || j.st === 'planned';
      // a job moved off this day by a fix is drawn on its new day only
      s += `<g class="mr" data-job="${j.id}" opacity="${focus.length && !f ? .45 : 1}">`;
      if (f) s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col[j.st]}" stroke-width="4" stroke-opacity=".22" stroke-linecap="round"/>`;
      s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="transparent" stroke-width="4"/><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col[j.st]}" stroke-width="${j.st === 'em' || j.st === 'closed' ? 1.9 : 1.5}" stroke-linecap="${dash ? 'butt' : 'round'}" ${dash ? 'stroke-dasharray="1 .7"' : ''}/>`;
      if (j.st === 'em') { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 2.6; s += `<circle cx="${mx}" cy="${my}" r="1.35" fill="#E03131" stroke="#fff" stroke-width=".3"/><text x="${mx}" y="${my + .55}" class="ex">!</text>`; }
      if (f) { const v = a[0] === b[0]; s += `<text x="${(a[0] + b[0]) / 2 + (v ? 2 : 0)}" y="${(a[1] + b[1]) / 2 + (v ? .5 : j.st === 'em' ? 3.4 : -1.8)}" class="ol ${v ? 'l' : ''}">#${j.no}</text>`; }
      s += '</g>';
    }
    return s + '</svg>';
  }

  // the right side: the day's map, then the clash or the job, with one next step
  function side() {
    const js = JOBS.map(view).filter(j => j.day === S.day);
    let body = '';
    if (S.sel.k === 'clash') {
      const c = CL.find(x => x.id === S.sel.id), f = S.fixed[c.id];
      const jrow = id => { const j = view(job(id)); return `<button class="wjm" data-job="${j.id}"><span class="dot s-${j.st}"></span><span><b>${j.t}</b><span><code>${j.road[0]} → ${j.road[1]}</code> · ${j.who} · ${j.moved ? `<i class="mvt">${j.when}</i>` : j.when}</span></span><span class="tg s-${j.st}">${ST[j.st][0]}</span></button>`; };
      body = `<div class="cd k-${c.kind} ${f ? 'fx' : ''}">
          <div class="cd-h"><span class="kc-i">${ic(f ? I.check : I[KIND[c.kind][1]], 18)}</span><span><i>${f ? 'Fixed' : 'Clash'} · ${KIND[c.kind][0]} · ${dayName(c.day)}</i><b>${c.t}</b></span></div>
          ${f ? '' : `<p>${c.d}</p>`}
          <div class="minis">${c.jobs.map(jrow).join('')}</div>
          <h5>Talk to</h5><div class="pps">${[...new Set([...c.jobs.map(id => job(id).who), ...(c.talk || [])])].map(n => person(n, c.move && job(c.move.id).who === n ? 'the job that moves' : n === 'Eli M.' ? 'books the crane' : '')).join('')}</div>
          ${f ? `<div class="okbox">${ic(I.check, 18)}<div><b>${c.approve ? 'Approved' : 'Message sent'}</b><span>${c.done}</span></div></div><button class="undo" data-act="undo">Undo</button>`
            : `<div class="d-a"><button class="b-pri big" data-act="fix">${ic(c.approve ? I.check : I.send, 17)}${c.fix}</button><a class="b-sec" href="approvals.html?req=${(job(c.jobs[c.jobs.length - 1]).req) || 'q1'}">Open the request</a></div>`}
        </div>`;
    } else if (S.sel.k === 'job') {
      const j = view(job(S.sel.id)), cs = inClash(j.id);
      body = `<div class="cd">
          <div class="cd-h"><span class="kc-i jb s-${j.st}">${ic(I.clock, 18)}</span><span><i>${ST[j.st][0]} · ${dayName(j.day)}</i><b>${j.t}</b></span></div>
          <dl><dt>Road</dt><dd><code>${j.road[0]} → ${j.road[1]}</code></dd><dt>When</dt><dd>${j.when}</dd><dt>Crew</dt><dd>${j.crew}</dd>${j.gear ? `<dt>Gear</dt><dd>${j.gear} · Eli books it after your OK</dd>` : ''}</dl>
          <h5>${j.st === 'em' ? 'Closed it' : 'Asked for it'}</h5><div class="pps">${person(j.who)}</div>
          ${j.st === 'em' ? tellBox() : ''}
          ${cs.length ? cs.map(c => `<button class="kc k-${c.kind} sm" data-clash="${c.id}"><span class="kc-i">${ic(I[KIND[c.kind][1]], 15)}</span><span class="kc-t"><i>Clash · ${KIND[c.kind][0]}</i><b>${c.t}</b></span></button>`).join('') : j.st === 'em' ? '' : `<div class="okbox">${ic(I.ok, 18)}<div><b>Nothing clashes</b><span>Fire trucks, the crew and the gear all fit.</span></div></div>`}
          ${j.st === 'wait' ? `<div class="d-a"><a class="b-sec" href="approvals.html?req=${j.req}">Open the request</a></div>` : ''}
        </div>`;
    } else {
      body = `<div class="cd"><div class="cd-h"><span class="kc-i jb">${ic(I.cal, 18)}</span><span><i>${dayName(S.day)}</i><b>${js.length ? `${js.length} road${js.length > 1 ? 's' : ''} closed this day` : 'No roads closed'}</b></span></div>
        <div class="minis">${js.map(j => `<button class="wjm" data-job="${j.id}"><span class="dot s-${j.st}"></span><span><b>${j.t}</b><span><code>${j.road[0]} → ${j.road[1]}</code> · ${j.when}</span></span><span class="tg s-${j.st}">${ST[j.st][0]}</span></button>`).join('') || '<p>A quiet day. Good time for work that needs a road.</p>'}</div></div>`;
    }
    return `<section class="glass wd">
      <div class="wd-h"><h4>${dayName(S.day)} on the map</h4><span>${js.length} closure${js.length === 1 ? '' : 's'}</span></div>
      <div class="mapbox">${dayMap()}</div>
      ${body}
    </section>`;
  }

  // emergencies only: a road closed because people are in danger goes to the whole plant, written for her, one tap
  function emBanner() {
    const e = EM(); if (!e) return '';
    return `<div class="emb ${S.told ? 'told' : ''}"><span class="emb-i">${ic(S.told ? I.check : I.warn, 17)}</span>
      <span class="emb-t"><b>${S.told ? 'Everyone knows' : 'Emergency now'} · ${e.t}</b><span>${S.told ? 'Sent 09:44 · Outlook to everyone, SMS to everyone on shift. When the road opens, they get “Open again”.' : `<code>${e.road[0]} → ${e.road[1]}</code> closed since 09:05. Not everyone knows yet.`}</span></span>
      ${S.told ? `<button class="emb-l" data-job="${e.id}">See it</button>` : `<button class="emb-b" data-act="compose">${ic(I.mega, 16)}Tell the whole plant</button>`}</div>`;
  }
  function tellBox() {
    return S.told ? `<div class="okbox">${ic(I.check, 18)}<div><b>The whole plant knows</b><span>Sent 09:44 · Outlook to everyone, SMS to everyone on shift.</span></div></div>`
      : `<div class="d-a"><button class="b-pri big danger" data-act="compose">${ic(I.mega, 17)}Tell the whole plant</button></div>`;
  }
  function compose() {
    if (!S.compose) return '';
    const e = EM();
    return `<div class="scrim" data-act="close"></div><div class="mail" role="dialog" aria-label="Message to the whole plant">
      <div class="mail-h"><b>${ic(I.mega, 18)}Message to the whole plant</b><button data-act="close" aria-label="Close">${ic(I.x, 18)}</button></div>
      <dl class="mail-f"><dt>From</dt><dd>Operations Center · Moran A.</dd><dt>To</dt><dd><span class="to">Everyone at Bazan Haifa</span><span class="to">Contractors on site today</span></dd><dt>How</dt><dd><span class="ch on">${ic(I.check, 13)}Outlook</span><span class="ch on">${ic(I.check, 13)}SMS to everyone on shift</span><span class="ch">Gate screens</span></dd>
      <dt>Subject</dt><dd><b>Road closed now: ${e.road[0]} → ${e.road[1]} · gas smell · keep away</b></dd></dl>
      <div class="mail-b"><p><b>What:</b> gas smell near ${e.road[0]}. The road ${e.road[0]} → ${e.road[1]} is closed now.</p><p><b>What to do:</b> keep away from the area. Drive around by B83 → B73.</p><p><b>Until when:</b> until the line is safe. You'll get a message when it's open again.</p><p class="sig">Operations Center · see it live on the map</p></div>
      <p class="mail-n">Written for you from the emergency report. Crews in the field don't read email on site, so it goes by SMS too.</p>
      <div class="d-a two"><button class="b-sec" data-act="close">Not now</button><button class="b-pri big danger" data-act="send">${ic(I.send, 17)}Send to everyone</button></div>
    </div>`;
  }
  function render() { root.innerHTML = `<div class="bg"></div>${topbar()}<main class="glass wp">${emBanner()}${clashes()}${week()}</main>${side()}${compose()}${S.toast ? `<div class="toast">${S.toast}</div>` : ''}`; }

  // ---------------- events ----------------
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-clash],[data-job],[data-day],[data-call],[data-msg]');
    S.toast = '';
    if (!el) return;
    if (el.dataset.call) { const p = P[el.dataset.call]; S.toast = `${ic(I.phone, 16)}Calling ${el.dataset.call} · ext. ${p[2]}`; }
    else if (el.dataset.msg) S.toast = `${ic(I.chat, 16)}A message to ${el.dataset.msg} opens in Teams, with this job linked`;
    else if (el.dataset.act === 'compose') S.compose = true;
    else if (el.dataset.act === 'close') S.compose = false;
    else if (el.dataset.act === 'send') { S.compose = false; S.told = true; }
    else if (el.dataset.clash) { const c = CL.find(x => x.id === el.dataset.clash); S.sel = { k: 'clash', id: c.id }; S.day = c.day; }
    else if (el.dataset.day) { S.day = el.dataset.day; S.sel = { k: 'day' }; }
    else if (el.dataset.job) { const j = view(job(el.dataset.job)); S.sel = { k: 'job', id: j.id }; S.day = j.day; }
    else if (el.dataset.act === 'fix') S.fixed[S.sel.id] = true;
    else if (el.dataset.act === 'undo') delete S.fixed[S.sel.id];
    else return;
    render();
  });

  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
