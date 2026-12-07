/* Bazan Operations Center: work owner on the phone (David, in the field).
   One question: "What do I do next, right here on the road?"
   Phone 1: my jobs, the next action first · Phone 2: the job you tapped, with its one action
   (the job is done + photo · I need more time · add what's missing · I picked up the gear).
   Poor signal: what you send waits on the phone and goes out when you're back online. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };

  const JOBS = [
    { id: 'j1', no: '2406', t: 'Pipe leak near T-204', road: ['B105', 'B95'], st: 'closed', tone: 'urgent', tag: 'Being fixed',
      card: 'Finish the job by 14:00', cd: 'Then tell Moran, so she can open the road.', time: '4 h 18 min left', when: 'Closed until today 14:00' },
    { id: 'j2', no: '2419', t: 'Lighting check, west gate road', road: ['B104', 'B94'], st: 'ghost', tone: 'problem', tag: 'Sent back',
      card: 'Request #2419 was sent back', cd: 'Moran needs a lighting plan. Add it and send again.', time: 'Sent back 08:15', when: 'Wanted Thu 23/05 · 18:00–23:00' },
    { id: 'j3', no: '2431', t: 'Valve swap at polymer silos', road: ['B10D', 'B914'], st: 'planned', tone: 'info', tag: 'Gear ready',
      card: 'Pick up your gear', cd: 'Gate 3 · Bay 3. The road closes tomorrow 07:00.', time: 'Before 07:00 tomorrow', when: 'Closes tomorrow 07:00–12:00' }
  ];
  const GEAR = [['Road barrier', 2], ['Traffic cone', 8], ['“Road closed” sign', 2], ['Flashing light', 2]];
  const EXT = ['+1 hour', '+2 hours', 'Until 18:00'];
  const WHY = ['Need a part', 'Job is bigger', 'Waiting for another team', 'Weather'];

  // emergency: close first, ask after. The road nearest to David is picked for him (phone location).
  const EMG = { no: '2444', roads: [[['B10C', 'B10D'], '30 m'], [['B913', 'B914'], '60 m'], [['B10C', 'B913'], '90 m']] };
  const WHAT = ['Leak', 'Gas smell', 'Fire or smoke', 'Road is blocked'];
  const WHO = ['Just me', 'My crew', 'Fire team is here'];

  // the live map on the phone: same roads and colours as the desktop map
  // the map is shared by every phone (phone-map.js); these are David's roads
  const M = window.BzMap, YOU = [57, 13], JOB = { c1: 'j1', j3: 'j3', j2: 'j2' };
  const GEARS = [
    { id: 'j3', t: 'Valve swap at polymer silos', st: 'Ready at Gate 3 · Bay 3', d: 'Pick up before 07:00 tomorrow', tone: 'info' },
    { id: 'j1', t: 'Pipe leak near T-204', st: 'With you · 4 items', d: 'Bring it back to Gate 3 after the job', tone: 'with' },
    { id: 'j2', t: 'Lighting check, west gate road', st: 'Not ready yet', d: 'Eli prepares it after Moran says yes', tone: 'mute' }
  ];

  const S = { tab: 'jobs', road: 'c1', vb: { cx: 53, cy: 22, w: 30 }, hint: true, moved: false, rep: {}, sel: 'j1', view: 'job', photo: false, clear: false, note: false, ext: null, why: null, offline: false, queued: false, done: {}, plan: false, em: { what: null, road: 0, who: null } };
  const job = () => JOBS.find(j => j.id === S.sel);

  const I = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', back: '<path d="M15 6l-6 6 6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V5.5a1.5 1.5 0 0 1 3 0V13M17 10a1.5 1.5 0 0 1 3 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L8 15"/>',
    me: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', mapi: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', more: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/><path d="M18 3l3 3"/>',
    sendBack: '<path d="M10 8L6 12l4 4"/><path d="M6 12h8a4 4 0 0 1 0 8h-1"/>', box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', nosig: '<path d="M3 3l18 18"/><path d="M5 18h.01M9 14v4M13 10v8M17 6v6"/>', hard: '<path d="M4 18h16"/><path d="M6 18v-3a6 6 0 0 1 12 0v3"/><path d="M10 9V6h4v3"/>', note: '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const COL = { closed: '#F04E4E', planned: '#8E7CF6', ghost: '#7C84A0', pick: '#F04E4E', fixed: '#FF8A3D' };

  function map(j) {
    const a = node(j.road[0]), b = node(j.road[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const you = j.you ? `<circle cx="${a[0] + 3.2}" cy="${a[1] + 2.4}" r="1.6" fill="rgba(52,97,255,.18)"/><circle cx="${a[0] + 3.2}" cy="${a[1] + 2.4}" r=".75" fill="#3461FF" stroke="#fff" stroke-width=".3"/>` : '';
    let s = `<svg class="pmap f" viewBox="${mx - 17} ${my - 9} 34 18" preserveAspectRatio="xMidYMid slice"><rect x="-20" y="-20" width="110" height="90" fill="#F4F6FA"/>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.6}" y="${YS[r] + 1.6}" width="6.8" height="6.8" rx=".7" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.3"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="1.9"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.3"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="1.9"/>`;
    const dash = ['planned', 'ghost', 'pick'].includes(j.st) ? ` stroke-dasharray="1 .7"` : '';
    s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${COL[j.st]}" stroke-width="${j.st === 'closed' ? 1.9 : 1.4}" stroke-linecap="${dash ? 'butt' : 'round'}"${dash}/>`;
    if (j.st === 'closed') for (const p of [a, b]) s += `<circle cx="${p[0] + (b[0] - a[0]) * (p === a ? .14 : -.14)}" cy="${p[1] + (b[1] - a[1]) * (p === a ? .14 : -.14)}" r=".7" fill="#FF8A3D" stroke="#fff" stroke-width=".25"/>`;
    s += `<text x="${a[0]}" y="${a[1] + 3.2}" dx="${a[0] === b[0] ? 2 : 0}" class="mn">${j.road[0]}</text><text x="${b[0]}" y="${b[1] + 3.2}" dx="${a[0] === b[0] ? 2 : 0}" class="mn">${j.road[1]}</text>`;
    return s + you + '</svg>';
  }
  const status = () => `<div class="sb"><b>9:42</b><span class="isl"></span><span class="sig ${S.offline ? 'off' : ''}">${S.offline ? ic(I.nosig, 14) : '<i></i><i></i><i></i><i></i>'}</span></div>`;
  const left = () => JOBS.filter(j => !S.done[j.id]).length;

  // ---------- the map tab: drag to move, pinch or +/− to zoom, tap a road ----------
  const mapTab = () => M.tab({ lens: 'owner', sel: S.road, you: YOU, emg: true }, S);
  function gearTab() {
    return `<div class="ph-b"><h2>Your gear</h2><p class="op-sub">Pick up and bring back at Gate 3</p>
      <div class="op-cards">${GEARS.map(g => `<button class="op-card tone-${g.tone} ${S.sel === g.id ? 'sel' : ''}" data-gear="${g.id}">
        <span class="op-ic">${ic(g.tone === 'with' ? I.check : I.box, 20)}</span>
        <span class="op-t"><b>${g.st}</b><span>${g.t}</span><em>${ic(I.clock, 13)}${g.d}</em></span>${ic(I.chev, 16)}</button>`).join('')}</div>
      <button class="op-gate wb" data-act="gate-map">${ic(I.pin, 18)}<span><b>Gate 3 · open 06:00–18:00</b><small>Next to the fire station</small></span><span class="pm-sm">Map</span></button>
    </div>`;
  }
  const tabBar = () => M.tabBar([['jobs', 'My jobs', 'list'], ['map', 'Map', 'map'], ['gear', 'Gear', 'box']], S.tab);

  function phoneList() {
    if (S.tab !== 'jobs') return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>${S.tab === 'map' ? 'Plant roads · live' : 'Operations Center'}</b><span class="av">DI</span></div>
      ${S.tab === 'map' ? mapTab() : gearTab()}${tabBar()}</div></div>`;
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Operations Center</b><span class="av">DI</span></div>
      <div class="ph-b">
        <h2>Good morning, David</h2>
        <p class="op-sub">${left() ? `${left()} thing${left() > 1 ? 's' : ''} to do today` : 'Nothing to do now. Nice work.'}</p>
        ${S.offline ? `<div class="op-off">${ic(I.nosig, 16)}<span><b>No signal</b> · You can still work. We send it when you’re back online.</span></div>` : ''}
        <div class="op-cards">${JOBS.map(j => S.done[j.id] ? '' : `<button class="op-card tone-${j.tone} ${S.sel === j.id ? 'sel' : ''}" data-sel="${j.id}">
          <span class="op-ic">${ic(j.tone === 'urgent' ? I.flag : j.tone === 'problem' ? I.sendBack : I.box, 20)}</span>
          <span class="op-t"><b>${j.card}</b><span>${j.cd}</span><em>${ic(I.clock, 13)}${j.time}</em></span>${ic(I.chev, 16)}</button>`).join('')}
          ${Object.keys(S.done).length ? `<p class="op-done">${ic(I.check, 14)}${Object.keys(S.done).length} done today</p>` : ''}
        </div>
      </div>
      <div class="op-foot">
        <a class="ph-sub op-ask" href="request.html">${ic(I.plus, 18)}Ask to close a road</a>
        <button class="op-emg ${S.sel === 'emg' ? 'sel' : ''}" data-act="emg">${ic(I.warn, 15)}Emergency? Close a road now</button>
      </div>${tabBar()}
    </div></div>`;
  }

  // what one button sends: on a phone with no signal it waits in the outbox
  const sent = (title, text) => S.queued
    ? `<div class="op-ok wait"><h3>Saved on your phone</h3><p>It goes to Moran when you’re back online.</p><button class="op-lnk" data-act="online">I’m back online (demo)</button></div>`
    : `<div class="op-ok"><h3>${title}</h3><p>${text}</p><button class="op-lnk" data-act="next">Back to my jobs</button></div>`;

  function emgBody() {
    const [road, far] = EMG.roads[S.em.road];
    if (S.view === 'sent') {
      if (S.queued) return `<div class="op-ok wait"><h3>No signal. Not sent yet.</h3><p>Tell the control room by radio now.</p><button class="op-lnk" data-act="online">I’m back online (demo)</button></div>`;
      return `<div class="op-ok emg"><h3>The road is closed</h3><p>Everyone sees it on the map. Moran confirms after.</p></div>
        <div class="mapw">${map({ road, st: 'closed' })}</div>
        <p class="op-next"><b>Next:</b> put up barriers when it’s safe.</p>`;
    }
    return `<div class="op-emh">${ic(I.warn, 18)}<span><b>Someone hurt?</b> Call the control room first.</span></div>
      <h4>What’s happening?</h4><div class="op-chips">${WHAT.map(x => `<button class="${S.em.what === x ? 'on' : ''}" data-what="${x}">${x}</button>`).join('')}</div>
      <h4>Which road?</h4><div class="mapw em">${map({ road, st: 'pick', you: true })}</div>
      <div class="op-near">${ic(I.pin, 16)}<span><b><code>${road[0]} → ${road[1]}</code></b> · ${S.em.road ? 'you picked it' : 'nearest to you'} · ${far}</span><button data-act="road">Change</button></div>
      <h4>Who’s on site?</h4><div class="op-chips">${WHO.map(x => `<button class="${S.em.who === x ? 'on' : ''}" data-who="${x}">${x}</button>`).join('')}</div>`;
  }
  const emgFoot = () => S.view === 'sent'
    ? `<div class="op-foot">${S.queued ? '' : `<button class="op-sec" data-act="undo-emg">Closed by mistake? Undo · 2 min</button>`}<button class="op-lnk" data-act="back">Back to my jobs</button></div>`
    : `<div class="op-foot"><button class="ph-sub emg ${S.em.what && S.em.who ? '' : 'off'}" data-act="send-emg">${ic(I.warn, 18)}Close the road now</button><button class="op-lnk" data-act="back">Cancel</button></div>`;

  function roadBody() {
    if (S.road === 'gate') return `<span class="tagp k-gear">Gear pickup</span><h2>Gate 3</h2><p class="when">${ic(I.clock, 15)}Open 06:00–18:00 · next to the fire station</p>
      <div class="op-gate">${ic(I.box, 18)}<span><b>Your gear is ready · Bay 3</b><small>#2431 Valve swap · 4 items</small></span></div>
      <div class="pm-go"><b>Pick it up</b><p>Say your name at the counter. Eli has it ready.</p></div>`;
    const r = M.road(S.road), tag = r.st === 'ghost' ? ['back', 'Waiting for OK · yours'] : M.TAG[r.st];
    return `${r.em ? `<span class="tagp k-closed">Emergency · closed</span>` : `<span class="tagp k-${tag[0]}">${tag[1]}</span>`}<h2>${r.t}</h2><p class="when">${ic(I.clock, 15)}${r.s}</p>
      <div class="mapw">${map({ road: r.road, st: r.st })}</div>
      <div class="pm-go"><b>How to drive</b><p>${r.go}</p></div>`;
  }
  function roadFoot() {
    if (S.road === 'gate') return `<div class="op-foot"><button class="ph-sub" data-tab="gear">${ic(I.box, 18)}See my gear</button></div>`;
    const r = M.road(S.road);
    if (JOB[r.id]) return `<div class="op-foot"><button class="ph-sub" data-open="${JOB[r.id]}">${ic(I.chev, 18)}Open my job</button></div>`;
    return `<div class="op-foot"><button class="op-sec ${S.rep[r.id] ? 'on' : ''}" data-act="report">${S.rep[r.id] ? `${ic(I.check, 18)}Sent to the owner and Moran` : `${ic(I.flag, 18)}The map is wrong here`}</button></div>`;
  }
  function gearBody() {
    if (S.sel === 'j1') return S.view === 'sent' ? '' : `<span class="tagp k-ok">With you</span><h2>Pipe leak near T-204</h2><p class="when">${ic(I.clock, 15)}Picked up today 07:05</p>
      <ul class="op-gear">${GEAR.map(([n, q]) => `<li><span>${n}</span><b>× ${q}</b></li>`).join('')}</ul>
      <div class="pm-go"><b>After the job</b><p>Bring it back to Gate 3. Eli counts it with you.</p></div>`;
    if (S.sel === 'j2') return `<span class="tagp k-back">Not ready yet</span><h2>Lighting check, west gate road</h2>
      <div class="pm-go"><b>Why</b><p>Eli prepares the gear only after Moran says yes. Your request was sent back.</p></div>`;
    return null;
  }

  function body() {
    if (S.sel === 'emg') return emgBody();
    if (S.tab === 'map') return roadBody();
    if (S.tab === 'gear') { const g = gearBody(); if (g !== null) return g; }
    const j = job();
    if (j.id === 'j1') {
      if (S.view === 'sent') return sent('Sent to Moran', 'She checks the road and opens it.');
      if (S.view === 'asked') return sent('Asked Moran for more time', 'Until she answers, finish by 14:00.');
      if (S.view === 'done') return `<h3 class="op-h">The job is done</h3><p class="op-p">Two quick things, then Moran can open the road.</p>
        <button class="op-photo ${S.photo ? 'has' : ''}" data-act="photo">${S.photo ? `<span class="ph-img"></span><span><b>Photo of the road</b><small>Taken 09:44 · tap to take again</small></span>` : `${ic(I.cam, 26)}<span><b>Take a photo of the road</b><small>Show it’s clear, from one end</small></span>`}</button>
        <button class="op-tick ${S.clear ? 'on' : ''}" data-act="clear"><span class="bx">${S.clear ? ic(I.check, 18) : ''}</span>Barriers and cones are off the road</button>
        <button class="op-tick note ${S.note ? 'on' : ''}" data-act="note">${ic(I.note, 18)}${S.note ? '“Replaced 2 m of pipe. Area is dry.”' : 'Add a note (not a must)'}</button>`;
      if (S.view === 'more') return `<h3 class="op-h">I need more time</h3><p class="op-p">Moran decides. Until then the road stays closed until 14:00.</p>
        <h4>Until when?</h4><div class="op-chips">${EXT.map(x => `<button class="${S.ext === x ? 'on' : ''}" data-ext="${x}">${x}</button>`).join('')}</div>
        <h4>Why?</h4><div class="op-chips">${WHY.map(x => `<button class="${S.why === x ? 'on' : ''}" data-why="${x}">${x}</button>`).join('')}</div>`;
      return `<span class="tagp k-closed">${j.tag}</span><h2>${j.t}</h2><p class="when">${ic(I.clock, 15)}${j.when} · <b class="op-left">4 h 18 min left</b></p>
        <div class="mapw big">${map(j)}</div>
        <dl><dt>${ic(I.pin, 15)}Road</dt><dd><code>B105 → B95</code> · CAOL</dd><dt>${ic(I.hard, 15)}Crew</dt><dd>Pipe team 2 · 4 people</dd></dl>`;
    }
    if (j.id === 'j2') {
      if (S.view === 'sent') return sent('Sent to Moran again', 'Her answer comes to Alerts.');
      return `<span class="tagp k-back">${j.tag}</span><h2>${j.t}</h2><p class="when">${ic(I.clock, 15)}${j.when}</p>
        <div class="op-note"><span class="av sm">MA</span><div><b>Moran A. · 08:15</b><p>The work goes into the night. Add a lighting plan for the road, then send it again.</p></div></div>
        <button class="op-photo ${S.plan ? 'has' : ''}" data-act="plan">${S.plan ? `<span class="ph-img doc"></span><span><b>Lighting plan added</b><small>Photo · 09:45 · tap to change</small></span>` : `${ic(I.cam, 26)}<span><b>Add the lighting plan</b><small>Take a photo of the paper, or pick a file</small></span>`}</button>`;
    }
    if (S.view === 'sent') return sent('The gear is with you', 'The road closes tomorrow at 07:00.');
    return `<span class="tagp k-gear">${j.tag}</span><h2>${j.t}</h2><p class="when">${ic(I.clock, 15)}${j.when}</p>
      <button class="op-gate wb" data-act="gate-map">${ic(I.pin, 18)}<span><b>Gate 3 · Bay 3</b><small>Ready since 07:58 · say your name at the gate</small></span><span class="pm-sm">Map</span></button>
      <ul class="op-gear">${GEAR.map(([n, q]) => `<li><span>${n}</span><b>× ${q}</b></li>`).join('')}</ul>`;
  }
  function foot() {
    if (S.sel === 'emg') return emgFoot();
    if (S.tab === 'map') return roadFoot();
    if (S.tab === 'gear' && S.sel === 'j1') return `<div class="op-foot"><button class="op-sec" data-act="gate-map">${ic(I.pin, 18)}Show Gate 3 on the map</button></div>`;
    if (S.tab === 'gear' && S.sel === 'j2') return `<div class="op-foot"><button class="ph-sub" data-open="j2">${ic(I.chev, 18)}Fix the request</button></div>`;
    const j = job();
    if (S.view === 'sent' || S.view === 'asked') return '';
    if (j.id === 'j1') {
      if (S.view === 'done') return `<div class="op-foot"><button class="ph-sub ${S.photo && S.clear ? '' : 'off'}" data-act="send-done">${ic(I.send, 18)}Send to Moran A.</button><button class="op-lnk" data-act="cancel">Not yet</button></div>`;
      if (S.view === 'more') return `<div class="op-foot"><button class="ph-sub ${S.ext && S.why ? '' : 'off'}" data-act="send-more">${ic(I.send, 18)}Ask Moran</button><button class="op-lnk" data-act="cancel">Cancel</button></div>`;
      return `<div class="op-foot"><button class="ph-sub" data-act="done">${ic(I.flag, 18)}The job is done</button><button class="op-sec" data-act="more">${ic(I.more, 18)}I need more time</button></div>`;
    }
    if (j.id === 'j2') return `<div class="op-foot"><button class="ph-sub ${S.plan ? '' : 'off'}" data-act="send-again">${ic(I.send, 18)}Send again</button></div>`;
    return `<div class="op-foot"><button class="ph-sub" data-act="picked">${ic(I.check, 18)}I picked up the gear</button></div>`;
  }
  function phoneDetail() {
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top"><button class="op-bk" data-act="back">${ic(I.back, 20)}</button><b class="${S.sel === 'emg' ? 'op-emt' : ''}">${S.sel === 'emg' ? (S.view === 'sent' && !S.queued ? `Emergency · #${EMG.no}` : 'Emergency') : S.tab === 'map' ? (S.road === 'gate' ? 'Gate 3' : 'Road') : S.tab === 'gear' ? 'Gear' : `#${job().no}`}</b><span></span></div>
      <div class="ph-b">${S.offline && !S.queued ? `<div class="op-off">${ic(I.nosig, 16)}<span><b>No signal</b> · Sending waits until you’re back online.</span></div>` : ''}${body()}</div>
      ${foot()}
    </div></div>`;
  }

  function render() {
    root.innerHTML = `<div class="bg"></div>
      <section class="cap">
        <span class="lens">${ic(I.hard, 15)}Work owner · phone</span>
        <h1>Job, map, gear. In his pocket.</h1>
        <p>David is out in the plant, not at a desk. Three tabs: what to do next, where the roads are closed, and where his gear is.</p>
        <ul><li><b>The next action first.</b> The most urgent job is on top, with the time left.</li>
          <li><b>Finish a job with a photo.</b> One photo and one tick, and Moran can open the road.</li>
          <li><b>Emergency in three taps.</b> What, where (the road nearest to you is picked) and close. The manager confirms after.</li>
          <li><b>A map for one thumb.</b> Drag to move, +/− to zoom, “me” to find yourself. Tap a road to see how to drive around.</li>
          <li><b>Gear and Gate 3.</b> Ready, with you, or not yet. Gate 3 is one tap away on the map.</li>
          <li><b>Poor signal is fine.</b> What you send waits and goes out when you’re back online.</li></ul>
        <button class="op-sw ${S.offline ? 'on' : ''}" data-act="offline"><span class="tg"><i></i></span>Try it with no signal</button>
        <a class="dk" href="jobs.html">See My jobs on desktop ${ic(I.chev, 14)}</a>
      </section>
      <div class="ph-row">${phoneList()}${phoneDetail()}</div>`;
    wireMap();
  }

  function wireMap() { M.wire(root, S, id => { S.road = id; if (S.sel === 'emg') S.sel = 'j1'; reset(); render(); }); }

  const reset = () => Object.assign(S, { view: 'job', photo: false, clear: false, note: false, ext: null, why: null, queued: false, em: { what: null, road: 0, who: null } });
  const finish = view => { S.view = view; S.queued = S.offline; if (!S.offline && view === 'sent') S.done[S.sel] = true; };

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-sel],[data-act],[data-ext],[data-why],[data-what],[data-who],[data-tab],[data-open],[data-gear]');
    if (!el) return;
    const d = el.dataset;
    if (d.sel) { S.sel = d.sel; reset(); }
    else if (d.tab) { S.tab = d.tab; if (S.sel === 'emg') S.sel = 'j1'; if (d.tab === 'gear') S.sel = 'j3'; reset(); }
    else if (d.open) { S.tab = 'jobs'; S.sel = d.open; reset(); }
    else if (d.gear) { S.sel = d.gear; reset(); }
    else if (d.ext) S.ext = d.ext;
    else if (d.why) S.why = d.why;
    else if (d.what) S.em.what = d.what;
    else if (d.who) S.em.who = d.who;
    else if (M.act(d.act, S, YOU)) { /* map buttons */ }
    else switch (d.act) {
      case 'done': S.view = 'done'; break;
      case 'more': S.view = 'more'; break;
      case 'cancel': S.view = 'job'; break;
      case 'photo': S.photo = true; break;
      case 'clear': S.clear = !S.clear; break;
      case 'note': S.note = !S.note; break;
      case 'plan': S.plan = true; break;
      case 'send-done': if (!(S.photo && S.clear)) return; finish('sent'); break;
      case 'send-more': if (!(S.ext && S.why)) return; finish('asked'); break;
      case 'send-again': if (!S.plan) return; finish('sent'); break;
      case 'picked': finish('sent'); break;
      case 'offline': S.offline = !S.offline; break;
      case 'online': S.offline = false; S.queued = false; if (S.view === 'sent' && S.sel !== 'emg') S.done[S.sel] = true; break;
      case 'back': if (S.sel === 'emg') S.sel = 'j1'; reset(); break;
      case 'emg': S.sel = 'emg'; reset(); break;
      case 'report': S.rep[S.road] = true; break;
      case 'gate-map': S.tab = 'map'; S.road = 'gate'; S.vb = { cx: M.GATE[0], cy: M.GATE[1] - 4, w: 30 }; if (S.sel === 'emg') S.sel = 'j1'; reset(); break;
      case 'road': S.em.road = (S.em.road + 1) % EMG.roads.length; break;
      case 'send-emg': if (!(S.em.what && S.em.who)) return; S.view = 'sent'; S.queued = S.offline; break;
      case 'undo-emg': S.view = 'job'; break;
      case 'next': { const n = JOBS.find(j => !S.done[j.id] && j.id !== S.sel) || JOBS.find(j => !S.done[j.id]); if (n) S.sel = n.id; reset(); break; }
      default: return;
    }
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  // deep link: owner-phone.html#emergency opens the emergency flow (#emergency-filled: a filled example, for the case study)
  if (location.hash === '#map') S.tab = 'map';
  if (location.hash === '#gear') { S.tab = 'gear'; S.sel = 'j3'; }
  if (location.hash.startsWith('#emergency')) { S.sel = 'emg'; if (location.hash === '#emergency-filled') Object.assign(S.em, { what: 'Gas smell', who: 'My crew' }); }
  fit(); render();
})();
