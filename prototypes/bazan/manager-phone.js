/* Bazan Operations Center: manager on the phone (Moran, out in the plant).
   One question: "What can't wait until I'm at my desk?"
   Phone 1: what can't wait (emergency, more time, a finished job) + what waits for the computer.
   Phone 2: the item you tapped, with one-tap answers.
   Trade-off, on purpose: asking to close a road needs the site map and the fire check, so it is decided on the computer only. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };

  // same requests as Approvals on the desktop (same numbers, same people)
  const NOW = [
    { id: 'q0', no: '2441', kind: 'emerg', tag: 'Emergency · closed now', t: 'Gas smell near B84', who: 'Kobi L.', team: 'Operations · shift B', road: ['B84', 'B85'], st: 'closed',
      card: 'Emergency: Gas smell near B84', cd: 'Kobi L. closed B84 → B85. Keep it closed?', time: 'Closed 37 min ago', tone: 'problem', icon: 'warn',
      when: 'Closed since 09:05 by Kobi L.', why: 'Gas smell near the drain. The crew checks the line.',
      checks: [['ok', 'Barriers are up', 'Photo from Kobi · 09:12'], ['ok', 'Fire trucks can still get everywhere', 'No change']],
      yes: ['OK, keep it closed', 'The road stays closed', 'Kobi tells you when it’s safe.'],
      nope: ['It’s not needed, open it', 'The road is open', 'Kobi gets a message now.'] },
    { id: 'q5', no: '2406', kind: 'more', tag: 'Asks for more time', t: 'Pipe leak near T-204', who: 'David I.', team: 'Pipe team 2', road: ['B105', 'B95'], st: 'closed',
      card: 'David I. asks for 2 more hours', cd: 'Pipe leak near T-204. Until 16:00 instead of 14:00.', time: 'Asked 5 min ago', tone: 'urgent', icon: 'clock',
      when: 'Until 16:00 (was 14:00)', why: 'The new valve arrives at 13:30. Two more hours to fit it.',
      checks: [['ok', 'Fire trucks can still get everywhere', 'No change'], ['ok', 'Nothing else needs this road today', '']],
      yes: ['Give time until 16:00', 'David has until 16:00', 'Everyone sees it on the map.'],
      nope: ['No, finish by 14:00', 'David finishes by 14:00', 'He gets a message now.'] },
    { id: 'q2', no: '2402', kind: 'done', tag: 'Job done · open the road', t: 'Manhole cover fix', who: 'Gal R.', team: 'Contractor', road: ['B813', 'B814'], st: 'closed',
      card: 'Manhole cover fix is done', cd: 'Gal R. sent a photo. Open B813 → B814?', time: 'Waiting 22 min', tone: 'done', icon: 'check',
      when: 'Closed since 06:00 · done 09:20', why: 'Gal is a contractor with no user. He reported from the SMS link David sent him.',
      checks: [['ok', 'Barriers and cones are off the road', 'Reported by Gal R.'], ['ok', 'Photo of the road', 'Taken 09:18']], photo: true,
      yes: ['Open the road', 'The road is open', 'Everyone sees it on the map.'],
      nope: ['Not yet', 'The road stays closed', 'Gal gets an SMS: not done yet.'] }
  ];
  // asks to close a road: decided on the computer, with the site map and the fire check
  const DESK = [
    { id: 'q1', no: '2433', t: 'Crane lift at aromatics unit', who: 'Avi C.', road: ['B81', 'B91'], when: 'Tomorrow 06:00–10:00', note: 'Waiting 2 h 05 min · Yaron L. sees it too' },
    { id: 'q3', no: '2435', t: 'Scaffolding at control room', who: 'Yossi P.', road: ['B11B', 'B11C'], when: 'Sun 25/05 · 08:00–16:00', note: 'Waiting 40 min' },
    { id: 'q6', no: '2439', t: 'Pipe rack repair, west', who: 'Dana K.', road: ['B83', 'B92'], when: 'Tomorrow 07:00–11:00', note: 'Fire trucks would be blocked', blk: true },
    { id: 'q4', no: '2437', t: 'Pump check near solvent tanks', who: 'Ronen S.', road: ['B913', 'B813'], when: 'Today 13:00–15:00', note: 'Waiting 15 min' }
  ];

  const M = window.BzMap;
  const S = { tab: 'now', road: 'c5', vb: { cx: 16, cy: 27, w: 30 }, hint: true, moved: false, sel: 'q0', done: {}, remind: {} };
  const item = () => NOW.find(x => x.id === S.sel) || DESK.find(x => x.id === S.sel);
  const isDesk = () => DESK.some(x => x.id === S.sel);

  const I = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', back: '<path d="M15 6l-6 6 6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', block: '<circle cx="12" cy="12" r="9"/><path d="M6 6l12 12"/>',
    desk: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    open: '<path d="M7 11V7a5 5 0 0 1 9.6-2"/><rect x="4" y="11" width="16" height="10" rx="2"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const COL = { closed: '#F04E4E', ghost: '#7C84A0', planned: '#8E7CF6', fixed: '#FF8A3D' };

  function map(road, st) {
    const a = node(road[0]), b = node(road[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    let s = `<svg class="pmap f" viewBox="${mx - 17} ${my - 9} 34 18" preserveAspectRatio="xMidYMid slice"><rect x="-20" y="-20" width="110" height="90" fill="#F4F6FA"/>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.6}" y="${YS[r] + 1.6}" width="6.8" height="6.8" rx=".7" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.3"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="1.9"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.3"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="1.9"/>`;
    const dash = st === 'planned' || st === 'ghost' ? ` stroke-dasharray="1 .7"` : '';
    s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${COL[st]}" stroke-width="${st === 'closed' ? 1.9 : 1.4}" stroke-linecap="round"${dash}/>`;
    if (st === 'closed') for (const p of [a, b]) s += `<circle cx="${p[0] + (b[0] - a[0]) * (p === a ? .14 : -.14)}" cy="${p[1] + (b[1] - a[1]) * (p === a ? .14 : -.14)}" r=".7" fill="#FF8A3D" stroke="#fff" stroke-width=".25"/>`;
    s += `<text x="${a[0]}" y="${a[1] + 3.2}" dx="${a[0] === b[0] ? 2 : 0}" class="mn">${road[0]}</text><text x="${b[0]}" y="${b[1] + 3.2}" dx="${a[0] === b[0] ? 2 : 0}" class="mn">${road[1]}</text>`;
    return s + '</svg>';
  }
  const status = () => `<div class="sb"><b>9:42</b><span class="isl"></span><span class="sig"><i></i><i></i><i></i><i></i></span></div>`;
  const left = () => NOW.filter(x => !S.done[x.id]);

  const tabBar = () => M.tabBar([['now', 'Now', 'now', left().length || ''], ['map', 'Map', 'map']], S.tab);
  function roadBody() {
    const r = M.road(S.road);
    if (S.road === 'gate') return `<span class="tagp k-gear">Gear pickup</span><h2>Gate 3</h2><p class="when">${ic(I.clock, 15)}Open 06:00–18:00 · Eli M.</p><div class="mp-why"><b>Today</b>2 orders to prepare · 1 is late</div>`;
    const tag = r.em ? ['closed', 'Emergency · closed'] : r.st === 'ghost' ? ['back', 'You sent it back · 08:15'] : M.TAG[r.st];
    return `<span class="tagp k-${tag[0]}">${tag[1]}</span><h2>${r.t}</h2><p class="when">${ic(I.clock, 15)}${r.s}</p>
      <div class="mapw">${map(r.road, r.st)}</div>
      <div class="mp-why"><b>${r.who}</b>${r.go}</div>`;
  }
  function roadFoot() {
    if (S.road === 'c5' && !S.done.q0) return `<div class="op-foot"><button class="ph-sub mgr-p" data-open="q0">${ic(I.check, 18)}Decide now</button></div>`;
    return '';
  }

  function phoneList() {
    const l = left();
    if (S.tab === 'map') return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Plant roads · live</b><span class="av">MA</span></div>
      ${M.tab({ lens: 'manager', sel: S.road }, S)}${tabBar()}</div></div>`;
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Operations Center</b><span class="av">MA</span></div>
      <div class="ph-b">
        <h2>Hi Moran</h2>
        <p class="op-sub">${l.length ? `${l.length} thing${l.length > 1 ? 's' : ''} can’t wait` : 'Nothing can’t wait. Nice.'}</p>
        <div class="op-cards">${l.map(x => `<button class="op-card tone-${x.tone} ${S.sel === x.id ? 'sel' : ''}" data-sel="${x.id}">
          <span class="op-ic">${ic(I[x.icon], 20)}</span>
          <span class="op-t"><b>${x.card}</b><span>${x.cd}</span><em>${ic(I.clock, 13)}${x.time}</em></span>${ic(I.chev, 16)}</button>`).join('')}
          ${Object.keys(S.done).length ? `<p class="op-done">${ic(I.check, 14)}${Object.keys(S.done).length} answered from the phone</p>` : ''}
        </div>
        <h4>Waits for your computer · ${DESK.length}</h4>
        <div class="mp-desk">${DESK.map(x => `<button class="mp-row ${S.sel === x.id ? 'sel' : ''}" data-sel="${x.id}"><span><b>${x.t}</b><small class="${x.blk ? 'blk' : ''}">${x.blk ? '' : `${x.who} · `}${x.note}</small></span>${ic(I.desk, 16)}</button>`).join('')}</div>
      </div>${tabBar()}
    </div></div>`;
  }

  const checks = x => `<ul class="mp-chk">${x.checks.map(([k, a, b]) => `<li class="${k}">${ic(k === 'ok' ? I.check : k === 'block' ? I.block : k === 'warn' ? I.warn : I.info, 18)}<span>${a}</span></li>`).join('')}</ul>`;

  function body() {
    const x = item();
    if (isDesk()) return `<span class="tagp k-close">Asks to close a road</span><h2>${x.t}</h2><p class="when">${ic(I.clock, 15)}${x.when}</p>
      <div class="mapw">${map(x.road, 'ghost')}</div>
      <dl><dt>${ic(I.user, 15)}Asked by</dt><dd>${x.who}</dd><dt>${ic(I.pin, 15)}Road</dt><dd><code>${x.road[0]} → ${x.road[1]}</code></dd></dl>
      <div class="mp-deskbox">${ic(I.desk, 22)}<b>Decide this on your computer</b><p>${x.blk ? 'Fire trucks would be blocked. Pick another time on the site map.' : 'You need the site map and the fire check.'}</p></div>`;
    const d = S.done[x.id];
    if (d) { const r = x[d === 'yes' ? 'yes' : 'nope']; return `<div class="op-ok"><h3>${r[1]}</h3><p>${r[2]}</p><button class="op-lnk" data-act="next">${left().length ? 'Next' : 'Back to the list'}</button></div>`; }
    return `<span class="tagp k-${x.kind}">${x.tag}</span><h2>${x.t}</h2><p class="when">${ic(I.clock, 15)}${x.when}</p>
      <div class="mapw">${map(x.road, x.st)}</div>
      <div class="mp-why"><b>${x.who} · ${x.team}</b>${x.why}</div>
      ${checks(x)}`;
  }
  function foot() {
    const x = item();
    if (isDesk()) return `<div class="op-foot"><button class="op-sec" data-act="remind">${S.remind[x.id] ? `${ic(I.check, 18)}We’ll remind you at your desk` : `${ic(I.bell, 18)}Remind me at my desk`}</button></div>`;
    if (S.done[x.id]) return '';
    return `<div class="op-foot"><button class="ph-sub ${x.kind === 'done' ? 'ok' : 'mgr-p'}" data-act="yes">${ic(x.kind === 'done' ? I.open : x.kind === 'more' ? I.clock : I.check, 18)}${x.yes[0]}</button><button class="op-sec" data-act="nope">${x.nope[0]}</button></div>`;
  }
  function phoneDetail() {
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top"><button class="op-bk" data-act="back">${ic(I.back, 20)}</button><b>${S.tab === 'map' ? (S.road === 'gate' ? 'Gate 3' : 'Road') : `#${item().no}`}</b><span></span></div>
      <div class="ph-b">${S.tab === 'map' ? roadBody() : body()}</div>
      ${S.tab === 'map' ? roadFoot() : foot()}
    </div></div>`;
  }

  function render() {
    root.innerHTML = `<div class="bg"></div>
      <section class="cap">
        <span class="lens">${ic(I.user, 15)}Manager · phone</span>
        <h1>Only what can’t wait.</h1>
        <p>Moran is out in the plant too. The phone shows her what can’t wait for her desk, and lets her answer in one tap.</p>
        <ul><li><b>Emergencies first.</b> A road closed without asking: keep it closed, or open it.</li>
          <li><b>One-tap answers.</b> More time, or a finished job with its photo.</li>
          <li><b>Closing a road waits for the computer, on purpose.</b> Saying yes needs the site map and the fire check. The phone only reminds her.</li>
          <li><b>The same live map.</b> The emergency shows on it, one tap from the decision.</li></ul>
        <a class="dk" href="approvals.html">See Approvals on desktop ${ic(I.chev, 14)}</a>
      </section>
      <div class="ph-row">${phoneList()}${phoneDetail()}</div>`;
    M.wire(root, S, id => { S.road = id; render(); });
  }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-sel],[data-act],[data-tab],[data-open]');
    if (!el) return;
    const d = el.dataset;
    if (d.sel) S.sel = d.sel;
    else if (d.tab) S.tab = d.tab;
    else if (d.open) { S.tab = 'now'; S.sel = d.open; }
    else if (M.act(d.act, S)) { /* map buttons */ }
    else switch (d.act) {
      case 'yes': S.done[S.sel] = 'yes'; break;
      case 'nope': S.done[S.sel] = 'nope'; break;
      case 'remind': S.remind[S.sel] = !S.remind[S.sel]; break;
      case 'back': case 'next': { const n = left()[0]; S.sel = n ? n.id : S.sel; break; }
      default: return;
    }
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  if (location.hash === '#map') S.tab = 'map';
  fit(); render();
})();
