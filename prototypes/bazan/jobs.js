/* Bazan Operations Center: "My jobs" (work owner lens).
   The map is the shared screen; personal work lives here.
   Top: what to do now (most urgent first) · left: all my jobs with where each one is · right: the selected job.
   Copy rule: plain, short instructions for hands-on field workers. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  // ---------------- data ----------------
  // the 6 steps every job goes through (request status, owner + manager only)
  const STEPS = ['You asked', 'Manager OK', 'Gear', 'Work', 'Manager check', 'Road open'];
  const JOBS = [
    { id: 'j1', no: '2406', title: 'Pipe leak near T-204', road: ['B105', 'B95'], zone: 'CAOL', step: 3, state: 'work', tone: 'urgent',
      status: 'Being fixed', sub: 'Road closed until today 14:00', map: 'closed',
      rows: [['Road', '<code>B105 → B95</code>'], ['Closed until', 'Today 14:00'], ['Why', 'Leak on the cooling line'], ['How', 'Closed as an emergency · Moran OK’d it after, 06:02'], ['Crew', 'Pipe team 2 · 4 people'], ['Gear', '6 items · all on site']],
      times: ['Mon 05:48', '06:02', '06:40', 'since 07:10', '', ''] },
    { id: 'j2', no: '2419', title: 'Lighting check, west gate road', road: ['B104', 'B94'], zone: 'BAZAN', step: 0, state: 'back', tone: 'problem',
      status: 'Sent back', sub: 'Add a lighting plan and send again', map: 'ghost',
      note: { who: 'Moran A.', role: 'Manager', when: 'Today 08:15', text: 'The work goes into the night. Add a lighting plan for the road, then send it again.' },
      rows: [['Road', '<code>B104 → B94</code>'], ['Wanted', 'Thu 23/05 · 18:00–23:00'], ['Why', 'Street lights out on the west gate road'], ['Crew', 'Electric team · 3 people']],
      times: ['Today 07:30', '', '', '', '', ''] },
    { id: 'j3', no: '2431', title: 'Valve swap at polymer silos', road: ['B10D', 'B914'], zone: 'CAOL', step: 2, state: 'gear', tone: 'info',
      status: 'Gear ready', sub: 'Road closes tomorrow 07:00–12:00', map: 'planned',
      gear: [['Road barrier', 2], ['Traffic cones', 8], ['“Road closed” sign', 2], ['Flashing light', 2]],
      rows: [['Road', '<code>B10D → B914</code>'], ['Closed', 'Tomorrow 07:00–12:00'], ['Why', 'Old valve on silo line 3'], ['Crew', 'Pipe team 2 · 3 people']],
      times: ['Sun 10:12', 'Sun 14:30', 'ready', '', '', ''] }
  ];
  const DONE = [
    { no: '2371', title: 'Drain cover replaced', road: ['B913', 'B813'], when: 'Opened 14/05' },
    { no: '2350', title: 'Pump seal change', road: ['B86', 'B76'], when: 'Opened 02/05' },
    { no: '2322', title: 'Cable tray repair', road: ['B10C', 'B10D'], when: 'Opened 21/04' }
  ];
  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };

  const q = new URLSearchParams(location.search);
  const S = { sel: q.get('job') || 'j1', tab: 'open', user: false, done: {}, picked: false, plan: false, more: false, moreT: '16:00', moreW: '', asked: false, cancel: 0, hand: 0, to: '' };

  // ---------------- icons ----------------
  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', jobs: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    flagDone: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/><path d="M14.5 17.5l2 2 4-4"/>',
    sendBack: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12l-3 3 3 3M9 15h6"/>',
    gear: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/><path d="M7.5 5.2l9 4.5"/>',
    send: '<path d="M4 12l16-8-6 16-3-7z"/>', upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  // ---------------- parts ----------------
  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html">${ic(I.map)}<span>Map</span></a><a class="on">${ic(I.jobs)}<span>My jobs</span><em class="work">${todo().length}</em></a><a href="gear.html">${ic(I.box)}<span>Gear</span></a><a href="alerts.html">${ic(I.bell)}<span>Alerts</span><em>2</em></a></nav>
      <span class="grow"></span>
      <button class="glass user" data-act="user"><span class="av">DI</span><span class="u-t"><b>David Israeli</b><span>Work owner · CAOL</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }
  // what to do now: one card per job that is waiting on David, most urgent first
  function todo() {
    const L = [];
    if (!S.done.j1) L.push({ job: 'j1', tone: 'urgent', icon: I.flagDone, t: 'Finish the job by 14:00', d: 'When the pipe is fixed, tap “Job done”.', time: '4 h 18 min left', b: 'Job done', act: 'j1-done' });
    if (!S.done.j2) L.push({ job: 'j2', tone: 'problem', icon: I.sendBack, t: 'Request #2419 was sent back', d: 'Your manager needs a lighting plan. Add it and send again.', time: 'Sent back 08:15', b: 'Fix it', act: 'open' });
    if (!S.done.j3) L.push({ job: 'j3', tone: 'info', icon: I.gear, t: 'Pick up gear for tomorrow', d: '4 items are ready at Gate 3.', time: 'Before 07:00 tomorrow', b: 'See list', act: 'open' });
    return L;
  }
  function now() {
    const L = todo();
    return `<section class="now">
      <div class="h-row"><div><h1>Good morning, David</h1><p>${L.length ? `You have <b>${L.length} thing${L.length > 1 ? 's' : ''}</b> to do today.` : 'Nothing to do right now. Good job.'}</p></div>
        <a class="cta sm" href="request.html">${ic(I.plus)}Ask to close a road</a></div>
      <div class="cards">${L.map(c => `<article class="glass card tone-${c.tone} ${S.sel === c.job ? 'sel' : ''}" data-job="${c.job}">
          <span class="c-ic">${ic(c.icon, 30)}</span>
          <b>${c.t}</b><span class="c-d">${c.d}</span>
          <div class="c-f"><span class="c-t">${ic(I.clock, 14)}${c.time}</span><button class="${c.tone === 'urgent' ? 'pri' : ''}" data-act="${c.act}" data-job="${c.job}">${c.b}</button></div>
        </article>`).join('')}
        ${L.length ? '' : `<article class="glass card empty-card">${ic(I.check, 30)}<b>All done for today</b></article>`}</div>
    </section>`;
  }
  function cur(j) {
    if (j.id === 'j1' && S.done.j1) return { step: 4, state: 'check', status: 'Manager check', sub: 'Waiting for Moran A.' };
    if (j.id === 'j2' && S.done.j2) return { step: 1, state: 'check', status: 'Waiting for OK', sub: 'Sent again just now' };
    if (j.id === 'j3' && S.done.j3) return { step: 3, state: 'gear', status: 'Ready to start', sub: 'Road closes tomorrow 07:00' };
    return { step: j.step, state: j.state, status: j.status, sub: j.sub };
  }
  const bar = (step, state) => `<span class="bar">${STEPS.map((_, i) => `<i class="${i < step ? 'done' : i === step ? 'cur k-' + state : ''}"></i>`).join('')}</span>`;
  function list() {
    const open = JOBS.map(j => `<button class="jrow ${S.sel === j.id ? 'sel' : ''}" data-job="${j.id}">
        <span class="j-t"><b>${j.title}</b><span><code>#${j.no}</code> · <code>${j.road[0]} → ${j.road[1]}</code> · ${j.zone}</span></span>
        <span class="j-p">${bar(cur(j).step, cur(j).state)}<span class="j-s"><b class="st st-${cur(j).state}">${cur(j).status}</b> · ${cur(j).sub}</span></span>
        ${ic(I.arrow, 16)}</button>`).join('');
    const done = DONE.map(j => `<div class="jrow done"><span class="j-t"><b>${j.title}</b><span><code>#${j.no}</code> · <code>${j.road[0]} → ${j.road[1]}</code></span></span><span class="j-p">${bar(6)}<span class="j-s"><b class="st st-open">Road open</b> · ${j.when}</span></span></div>`).join('');
    return `<section class="glass list">
      <div class="h-row"><h3>Your jobs</h3><div class="tabs"><button data-tab="open" class="${S.tab === 'open' ? 'on' : ''}">Open <em>${JOBS.length}</em></button><button data-tab="done" class="${S.tab === 'done' ? 'on' : ''}">Done <em>${DONE.length}</em></button></div></div>
      <div class="steps-h"><span></span><span>${STEPS.map(s => `<i>${s}</i>`).join('')}</span></div>
      ${S.tab === 'open' ? open : done}
    </section>`;
  }
  // a small top-down map of the job's road: where it is, without leaving the page
  function miniMap(j) {
    const a = node(j.road[0]), b = node(j.road[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const vb = [mx - 24, my - 10, 48, 20];
    let s = `<svg class="mini" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid slice">`;
    s += `<rect x="-20" y="-20" width="100" height="80" fill="#F4F6FA"/>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.6}" y="${YS[r] + 1.6}" width="6.8" height="6.8" rx=".8" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.4"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="2"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.4"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="2"/>`;
    const col = { closed: '#F04E4E', planned: '#8E7CF6', ghost: '#7C84A0' }[j.map];
    const dash = j.map === 'closed' ? '' : 'stroke-dasharray="1.2 .8"';
    s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="2" ${dash} stroke-linecap="round" opacity="${j.map === 'ghost' ? .7 : 1}"/>`;
    for (const p of [a, b]) s += `<circle cx="${p[0]}" cy="${p[1]}" r="1.05" fill="#fff" stroke="${col}" stroke-width=".35"/>`;
    s += `<text x="${a[0]}" y="${a[1] - 1.8}" class="mn">${j.road[0]}</text><text x="${b[0]}" y="${b[1] + 3}" class="mn">${j.road[1]}</text>`;
    s += '</svg>';
    return `<div class="mini-w">${s}<span class="m-tag st-${j.state}">${j.map === 'closed' ? 'Closed now' : j.map === 'planned' ? 'Closes tomorrow' : 'Not on the map yet'}</span><a class="m-go" href="index.html">${ic(I.pin, 14)}See on the map</a></div>`;
  }
  function detail() {
    const j = JOBS.find(x => x.id === S.sel);
    const fin = j.id === 'j1' && S.done.j1, sent = j.id === 'j2' && S.done.j2, picked = j.id === 'j3' && S.done.j3;
    const c = cur(j), step = sent ? 1 : picked ? 3 : c.step;
    const steps = STEPS.map((s, i) => {
      const cls = i < step ? 'done' : i === step ? (j.state === 'back' && !sent ? 'back' : picked ? 'next' : 'now') : 'next';
      const label = i === 0 && j.state === 'back' ? (sent ? 'You sent it again' : 'Sent back · add a lighting plan') : i === 1 && j.state === 'back' && sent ? 'Waiting for the manager' : s;
      return `<li class="s-${cls}"><i></i><span>${label}</span><time>${i === 4 && fin ? 'waiting' : (j.times[i] || '')}</time></li>`;
    }).join('');
    let act = '';
    if (j.id === 'j1') act = fin
      ? `<div class="okbox">${ic(I.check, 18)}<div><b>Sent to Moran A.</b><span>She checks the road and opens it. You don't need to do anything.</span></div></div>`
      : S.asked ? `<div class="okbox amb">${ic(I.clock, 18)}<div><b>Asked Moran for time until ${S.moreT}</b><span>Until she answers, the map says “Closed until 14:00”. You get an alert.</span></div></div>
         <div class="d-a"><button class="b-pri big" data-act="j1-done">${ic(I.flagDone, 18)}The job is done</button></div>`
      : S.more ? `<div class="more"><b>Until when?</b>
          <div class="chips">${['15:00', '16:00', '18:00'].map(t => `<button class="chip ${S.moreT === t ? 'on' : ''}" data-more-t="${t}">${t === '18:00' ? 'Until 18:00' : `+${parseInt(t) - 14} h · ${t}`}</button>`).join('')}</div>
          <b>Why?</b>
          <div class="chips">${['Waiting for a part', 'Bigger than we thought', 'Weather'].map(w => `<button class="chip ${S.moreW === w ? 'on' : ''}" data-more-w="${w}">${w}</button>`).join('')}</div>
          <div class="d-a two"><button class="b-sec" data-act="more-x">Cancel</button><button class="b-pri big ${S.moreW ? '' : 'off'}" data-act="more-send">${ic(I.send, 16)}Ask Moran</button></div></div>`
      : `<div class="d-a"><button class="b-pri big" data-act="j1-done">${ic(I.flagDone, 18)}The job is done</button><button class="b-sec" data-act="more">${ic(I.clock, 15)}I need more time</button></div>`;
    if (j.id === 'j2' && S.cancel === 2) act = `<div class="okbox bk">${ic(I.check, 18)}<div><b>Request cancelled</b><span>The road won’t close. Moran A. sees it in her list. You find it under Done.</span></div></div>`;
    else if (j.id === 'j2' && S.cancel === 1) act = `<div class="more"><b>Cancel #2419?</b><span class="mute">The road won’t close and the gear order stops. You can ask again later.</span>
          <div class="d-a two"><button class="b-sec" data-act="cancel-x">Keep it</button><button class="b-pri big danger" data-act="cancel-ok">Cancel the request</button></div></div>`;
    else if (j.id === 'j2') act = sent
      ? `<div class="okbox">${ic(I.check, 18)}<div><b>Sent again</b><span>Moran A. will answer here and in Alerts.</span></div></div>`
      : `<div class="note"><span class="av sm">MA</span><div><b>${j.note.who} · ${j.note.role}</b><time>${j.note.when}</time><p>${j.note.text}</p></div></div>
         <button class="drop ${S.plan ? 'has' : ''}" data-act="plan">${S.plan ? `${ic(I.file, 18)}<span><b>lighting-plan-B104.pdf</b><span>Added · tap to change</span></span>${ic(I.check, 16)}` : `${ic(I.upload, 20)}<span><b>Add the lighting plan</b><span>Photo or file</span></span>`}</button>
         <div class="d-a"><button class="b-pri big ${S.plan ? '' : 'off'}" data-act="j2-send">${ic(I.send, 17)}Send again</button><button class="lnk red" data-act="cancel">Cancel this request</button></div>`;
    if (j.id === 'j3') act = `<div class="gear"><div class="g-h"><b>Pick up at Gate 3</b><span>Before 07:00 tomorrow</span></div>
        <ul>${j.gear.map(([n, q]) => `<li><span>${n}</span><b>× ${q}</b></li>`).join('')}</ul></div>
        ${picked ? `<div class="okbox">${ic(I.check, 18)}<div><b>Gear picked up</b><span>Tomorrow at 07:00 the road closes. Put up the barriers first.</span></div></div>` : `<div class="d-a"><button class="b-pri big" data-act="j3-picked">${ic(I.check, 18)}I picked up the gear</button></div>`}`;
    return `<aside class="glass jd">
      <div class="sc-h"><span class="st st-${c.state}">${c.status}</span><code>#${j.no}</code></div>
      <h2>${j.title}</h2>
      ${miniMap(j)}
      ${act}
      ${S.hand === 2 && S.handJob === j.id ? `<div class="okbox">${ic(I.check, 18)}<div><b>${S.to} owns it now</b><span>He got a message with everything. You see it under Done.</span></div></div>`
        : S.hand === 1 && S.handJob === j.id ? `<div class="more"><b>Hand it over to</b><div class="chips">${['Ronen S.', 'Yossi P.', 'Night shift lead'].map(n => `<button class="chip ${S.to === n ? 'on' : ''}" data-to="${n}">${n}</button>`).join('')}</div>
          <div class="d-a two"><button class="b-sec" data-act="hand-x">Cancel</button><button class="b-pri big ${S.to ? '' : 'off'}" data-act="hand-ok">Hand over</button></div></div>`
        : `<button class="handb" data-act="hand">${ic(I.arrow, 14)}End of your shift? Hand this job over</button>`}
      <h4>Where your job is</h4><ol class="tl">${steps}</ol>
      <dl>${j.rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    </aside>`;
  }
  function render() {
    root.innerHTML = `<div class="bg"></div>${topbar()}<main class="jm">${now()}${list()}</main>${detail()}`;
  }

  // ---------------- events ----------------
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-job],[data-tab],[data-more-t],[data-more-w],[data-to]');
    if (!el) return;
    const a = el.dataset.act, dd = el.dataset;
    if (dd.moreT) { S.moreT = dd.moreT; return render(); }
    if (dd.moreW) { S.moreW = dd.moreW; return render(); }
    if (dd.to) { S.to = dd.to; return render(); }
    if (a === 'more') S.more = true;
    else if (a === 'more-x') S.more = false;
    else if (a === 'more-send') { if (!S.moreW) return; S.asked = true; S.more = false; }
    else if (a === 'cancel') S.cancel = 1;
    else if (a === 'cancel-x') S.cancel = 0;
    else if (a === 'cancel-ok') S.cancel = 2;
    else if (a === 'hand') { S.hand = 1; S.handJob = S.sel; S.to = ''; }
    else if (a === 'hand-x') S.hand = 0;
    else if (a === 'hand-ok') { if (!S.to) return; S.hand = 2; } else
    if (a === 'j1-done') { S.done.j1 = true; S.sel = 'j1'; }
    else if (a === 'plan') S.plan = !S.plan;
    else if (a === 'j2-send') { if (!S.plan) return; S.done.j2 = true; }
    else if (a === 'j3-picked') S.done.j3 = true;
    else if (el.dataset.tab) S.tab = el.dataset.tab;
    else if (el.dataset.job) S.sel = el.dataset.job;
    else return;
    render();
  });

  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
