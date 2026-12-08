/* Bazan Operations Center: "Approvals" (manager lens).
   Same map, same statuses, different job: decide fast and safely.
   Left: the queue (oldest first) · right: the selected request with its map context, the safety checks and the decision.
   Copy rule: plain, short instructions. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  // ---------------- data ----------------
  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };
  const FIRE = [25, 34];   // fire station (Gadiv, south)

  // kind: close = asks to close a road · done = job finished, open the road
  const Q = [
    { id: 'q0', no: '2441', kind: 'emerg', title: 'Gas smell near B84', who: 'Kobi L.', ini: 'KL', team: 'Operations · shift B', zone: 'Gadiv', road: ['B84', 'B85'],
      when: 'Closed now · since 09:05', wait: '37 min', why: 'Gas smell near the drain. The crew checks the line.', photoAt: '09:12',
      checks: [['ok', 'Barriers are up', 'Photo from Kobi · 09:12'], ['ok', 'Fire trucks can still get everywhere', 'No change'], ['info', 'Closed first, asked after', 'It was an emergency. Say if it stays closed.']],
      also: [], fire: 'ok', photo: true,
      warn: { now: true, why: 'Gas smell, people in danger', subj: 'Road closed now: B84 → B85 · gas smell · keep away', what: 'Gas smell near B84. The road B84 → B85 is closed now.', todo: 'Keep away from the area. Drive around by B83 → B73.', until: 'Until the line is safe. You’ll get a message when it’s open again.' } },
    { id: 'q1', no: '2433', kind: 'close', title: 'Crane lift at aromatics unit', who: 'Avi C.', ini: 'AC', team: 'Lifting crew', zone: 'Gadiv', road: ['B81', 'B91'],
      when: 'Tomorrow 06:00–10:00', wait: '2 h 05 min', why: 'Lift a new heat exchanger into the aromatics unit',
      checks: [
        ['warn', 'Fire trucks can still get everywhere', 'The way north is closed. Trucks go around by B83 → B92. About 1 min more to BAZAN.'],
        ['info', 'One more road closed at the same time', '#2431 Valve swap, B10D → B914 (CAOL), 07:00–12:00. Far from this one.'],
        ['ok', 'Gear is ordered', 'Crane, 6 barriers, 2 signs'],
        ['ok', 'Lift plan is attached', 'lift-plan-2433.pdf']
      ],
      also: [{ road: ['B10D', 'B914'], label: '#2431' }], fire: 'detour',
      warn: { why: 'A crane lifts over the road', subj: 'Tomorrow 06:00–10:00: road B81 → B91 closed · crane lift · keep away', what: 'A crane lifts a heat exchanger over the road B81 → B91, tomorrow 06:00–10:00.', todo: 'Keep away from the lift. Drive around by B83 → B92.', until: 'Until 10:00. You’ll get a message when it’s open again.' } },
    { id: 'q6', no: '2439', kind: 'close', title: 'Pipe rack repair, west', who: 'Dana K.', ini: 'DK', team: 'Mechanical team', zone: 'Gadiv', road: ['B83', 'B92'],
      when: 'Tomorrow 07:00–11:00', wait: '30 min', why: 'Replace two rusty supports on the pipe rack',
      checks: [['block', 'Fire trucks can’t reach BAZAN in time', 'With #2433 (B81 → B91) closed then too, both ways north are shut. Trucks need 6 min. The limit is 4.'], ['ok', 'Gear is ordered', '4 barriers, 2 signs']],
      also: [{ road: ['B81', 'B91'], label: '#2433' }], fire: 'blocked' },
    { id: 'q2', no: '2402', kind: 'done', title: 'Manhole cover fix', who: 'Gal R.', ini: 'GR', team: 'Contractor', zone: 'CAOL', road: ['B813', 'B814'],
      when: 'Closed since 06:00', wait: '22 min', why: 'Broken manhole cover in the road',
      checks: [
        ['ok', 'Gal says the job is done', 'Today 09:20'],
        ['info', 'Gal is a contractor', 'He has no user. He reported from the SMS link David sent him.'],
        ['ok', 'Barriers and cones are off the road', 'Reported by Gal R.'],
        ['ok', 'Photo of the road', 'Taken 09:18']
      ], also: [], fire: 'ok', photo: true },
    { id: 'q3', no: '2435', kind: 'close', title: 'Scaffolding at control room', who: 'Yossi P.', ini: 'YP', team: 'Electric team', zone: 'BAZAN', road: ['B11B', 'B11C'],
      when: 'Sun 26/05 · 08:00–16:00', wait: '40 min', why: 'Scaffolding for work on the control room roof',
      checks: [['ok', 'Fire trucks can still get everywhere', 'No change'], ['ok', 'No other road closed then', ''], ['ok', 'Gear is ordered', '4 barriers, 2 signs']],
      also: [], fire: 'ok' },
    { id: 'q4', no: '2437', kind: 'close', title: 'Pump check near solvent tanks', who: 'Ronen S.', ini: 'RS', team: 'Pump crew', zone: 'Gadiv', road: ['B913', 'B813'],
      when: 'Today 13:00–15:00', wait: '15 min', why: 'Yearly check of the transfer pump',
      checks: [['ok', 'Fire trucks can still get everywhere', 'No change'], ['info', 'One more road closed at the same time', 'Pipe leak near T-204, B105 → B95, until 14:00 (David I.)'], ['ok', 'Gear is ordered', '2 barriers, 4 cones']],
      also: [{ road: ['B105', 'B95'], label: 'T-204', closed: true }], fire: 'ok' }
  ];
  Q.push({ id: 'q5', no: '2406', kind: 'more', title: 'Pipe leak near T-204', who: 'David I.', ini: 'DI', team: 'Pipe team 2', zone: 'CAOL', road: ['B105', 'B95'],
    when: 'Until 16:00 (was 14:00)', wait: '5 min', why: 'The new valve arrives at 13:30. Two more hours to fit it.',
    checks: [['ok', 'Fire trucks can still get everywhere', 'No change'], ['ok', 'Nothing else needs this road today', ''], ['ok', 'The crew is on site', '4 people since 07:10']], also: [], fire: 'ok' });
  const EXT = { 'Kobi L.': '4412', 'Avi C.': '3368', 'Dana K.': '2241', 'Gal R.': '', 'Yossi P.': '2875', 'Ronen S.': '3290', 'David I.': '3317' };
  const ASK = { emerg: 'Closed by', close: 'Asked by', done: 'Reported by', more: 'Asked by' };
  const mins = w => { const h = /(\d+) h/.exec(w), m = /(\d+) min/.exec(w); return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0); };
  Q.sort((x, y) => (y.kind === 'emerg') - (x.kind === 'emerg') || mins(y.wait) - mins(x.wait));
  const WAITING = [{ no: '2419', title: 'Lighting check, west gate road', who: 'David I.', note: 'Sent back 08:15 · waiting for a lighting plan' }];
  const REASONS = { close: ['Fire truck access', 'Pick another time', 'Add a safety plan', 'Too many roads closed'], done: ['Road is not clear yet', 'Barriers still on the road', 'Send a better photo'], emerg: ['Not an emergency, ask the normal way', 'Barriers are missing'], more: ['Other work needs the road', 'Finish by 14:00'] };
  const KIND = { close: ['Asks to close a road', 'st-gear', 'Asks to close'], done: ['Job done · check and open', 'st-check', 'Job done · open the road'], emerg: ['Emergency · closed now', 'st-back', 'Emergency · closed now'], more: ['Asks for more time', 'st-work', 'More time'] };

  const q = new URLSearchParams(location.search);
  const S = { sel: q.get('req') || 'q1', dec: {}, back: false, reasons: [], away: false, warned: {}, compose: q.has('warn'), when: 'before', toast: '' };

  // ---------------- icons ----------------
  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.01"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
    back: '<path d="M9 14l-5-5 5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', open: '<path d="M4 12h16"/><path d="M14 6l6 6-6 6"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    photo: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>', hist: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/><path d="M12 8v4l3 2"/>', block: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>', away: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/><path d="M18 3l3 3-3 3"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', chat: '<path d="M4 5h16v11H9l-5 4z"/>', mega: '<path d="M3 10v4h3l7 5V5L6 10z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const left = () => Q.filter(r => !S.dec[r.id]).length;

  // ---------------- parts ----------------
  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html#manager">${ic(I.map)}<span>Map</span></a><a class="on">${ic(I.inbox)}<span>Approvals</span>${left() ? `<em class="work">${left()}</em>` : ''}</a><a href="plan.html">${ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>')}<span>Week plan</span><em>3</em></a><a href="history.html">${ic(I.hist)}<span>History</span></a><a>${ic(I.bell)}<span>Alerts</span><em>1</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av mgr-av">MA</span><span class="u-t"><b>Moran A.</b><span>Manager · CAOL + Gadiv</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }
  function queue() {
    const row = r => {
      const d = S.dec[r.id], warn = r.checks.some(c => c[0] === 'warn');
      return `<button class="qrow ${S.sel === r.id ? 'sel' : ''} ${d ? 'decided' : ''}" data-req="${r.id}">
        <span class="av sm q-av">${r.ini}</span>
        <span class="q-t"><b>${r.title}</b><span class="q-by">${ASK[r.kind]} <b>${r.who}</b> · ${r.team}</span><span><code>${r.road[0]} → ${r.road[1]}</code> · ${r.when}</span>
          <span class="q-m">${d ? `<i class="q-d d-${d}">${ic(d === 'back' ? I.back : I.check, 12)}${d === 'ok' ? (r.kind === 'emerg' ? 'Stays closed' : r.kind === 'more' ? 'More time given' : 'Approved') : d === 'open' ? 'Road opened' : 'Sent back'}</i>` : `<i class="q-k k-${r.kind}">${KIND[r.kind][2]}</i>${r.fire === 'blocked' ? `<i class="q-w blk">${ic(I.block, 12)}Fire trucks blocked</i>` : warn ? `<i class="q-w">${ic(I.warn, 12)}Check fire access</i>` : ''}${r.id === 'q1' && !S.away ? `<i class="q-up">Over 2 h · Yaron L. sees it too</i>` : ''}`}</span></span>
        <span class="q-wait">${d ? '' : `${ic(I.clock, 12)}${r.wait}`}</span>
      </button>`;
    };
    return `<main class="qcol">
      <div class="now"><div class="now-r"><h1>Good morning, Moran</h1><button class="away-b ${S.away ? 'on' : ''}" data-act="away">${ic(I.away, 15)}${S.away ? 'You’re away' : 'I’m away'}</button></div><p>${left() ? `<b>${left()} request${left() > 1 ? 's' : ''}</b> wait for you. Emergencies first, then the oldest.` : 'All requests are answered. Nice.'}</p>
        ${S.away ? `<div class="away">${ic(I.away, 16)}<span><b>Yaron L. answers for you until tomorrow 07:00.</b> People see his name. You get a summary when you’re back.</span></div>` : ''}</div>
      <section class="glass qlist">
        ${Q.some(r => r.kind === 'emerg') ? `<h4 class="em">Emergency · already closed</h4>${Q.filter(r => r.kind === 'emerg').map(row).join('')}` : ''}<h4 class="mt0">Waiting for you</h4>${Q.filter(r => r.kind !== 'emerg').map(row).join('')}
        <h4 class="mt">Waiting for others</h4>
        ${WAITING.map(w => `<div class="qrow other"><span class="av sm q-av">DI</span><span class="q-t"><b>${w.title}</b><span>${w.who} · ${w.note}</span></span></div>`).join('')}
      </section>
    </main>`;
  }
  // the whole site, top-down: this request, what else is closed then, and the fire trucks' way
  function siteMap(r) {
    const seg = (rd, col, w, dash = '', op = 1) => { const a = node(rd[0]), b = node(rd[1]); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="${w}" ${dash} stroke-linecap="round" opacity="${op}"/>`; };
    let s = `<svg class="site" viewBox="-6 -6 72 52">`;
    s += `<rect x="-6" y="-6" width="72" height="52" fill="#F4F6FA"/>`;
    s += `<rect x="-3" y="-3" width="43" height="23" rx="1" fill="#3461FF" opacity=".03"/><rect x="40" y="-3" width="23" height="46" rx="1" fill="#22A565" opacity=".035"/><rect x="-3" y="20" width="43" height="23" rx="1" fill="#8E7CF6" opacity=".04"/>`;
    for (let c = 0; c < 6; c++) for (let rr = 0; rr < 4; rr++) {
      const hl = (r.id === 'q1' && c === 2 && rr === 2);
      s += `<rect x="${XS[c] + 1.6}" y="${YS[rr] + 1.6}" width="6.8" height="6.8" rx=".7" fill="${hl ? '#E8EDFF' : '#fff'}" stroke="${hl ? '#3461FF' : '#E1E5EE'}" stroke-width="${hl ? .25 : .12}"/>`;
    }
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.3"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="1.9"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.3"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="1.9"/>`;
    s += `<text x="18" y="-3.6" class="zl">BAZAN</text><text x="51.5" y="-3.6" class="zl">CAOL</text><text x="18" y="44.6" class="zl">GADIV</text>`;
    // fire trucks
    if (r.fire === 'detour') {
      s += `<polyline points="25,30 30,30 30,0" fill="none" stroke="#22A565" stroke-width=".55" stroke-dasharray=".2 .9" stroke-linecap="round" opacity=".35"/>`;
      s += `<polyline points="25,30 20,30 20,20 30,20 30,0" fill="none" stroke="#22A565" stroke-width=".7" stroke-dasharray=".2 1" stroke-linecap="round"/>`;
      s += `<path d="M29.2 2.4 L30 0.9 L30.8 2.4" fill="none" stroke="#22A565" stroke-width=".45" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    s += `<g transform="translate(${FIRE[0] - 2.2} ${FIRE[1] - 2.2})"><rect width="4.4" height="4.4" rx="1.1" fill="#22A565"/><g transform="translate(.7 .7) scale(.125)" stroke="#fff" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${I.truck}</g></g>`;
    // other roads closed at the same time
    for (const o of r.also) { s += seg(o.road, o.closed ? '#F04E4E' : '#8E7CF6', 1.6, o.closed ? '' : 'stroke-dasharray="1 .7"'); const a = node(o.road[0]), b = node(o.road[1]); s += `<text x="${(a[0] + b[0]) / 2 + 2.2}" y="${(a[1] + b[1]) / 2 + .5}" class="ol">${o.label}</text>`; }
    // this request
    const a = node(r.road[0]), b = node(r.road[1]);
    s += seg(r.road, '#3461FF', 3.6, '', .16) + seg(r.road, '#3461FF', 1.9);
    if (r.fire === 'blocked') s += `<g transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2})"><circle r="1.6" fill="#fff" stroke="#D62E2E" stroke-width=".35"/><path d="M-.7 -.7 L.7 .7 M.7 -.7 L-.7 .7" stroke="#D62E2E" stroke-width=".35" stroke-linecap="round"/></g>`;
    if (r.fire === 'detour') s += `<g transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2})"><circle r="1.5" fill="#fff" stroke="#E5670E" stroke-width=".3"/><path d="M-.7 -.7 L.7 .7 M.7 -.7 L-.7 .7" stroke="#E5670E" stroke-width=".32" stroke-linecap="round"/></g>`;
    for (const p of [a, b]) s += `<circle cx="${p[0]}" cy="${p[1]}" r="1" fill="#fff" stroke="#3461FF" stroke-width=".35"/>`;
    const lx = a[0] === b[0] ? 1.8 : 0, ly = a[0] === b[0] ? 0 : -1.8;
    s += `<text x="${a[0] + lx}" y="${a[1] + ly - (lx ? -.5 : 0)}" class="mn ${lx ? 'l' : ''}">${r.road[0]}</text><text x="${b[0] + lx}" y="${b[1] + (lx ? .5 : 3)}" class="mn ${lx ? 'l' : ''}">${r.road[1]}</text>`;
    return s + '</svg>';
  }
  function decision(r) {
    const d = S.dec[r.id];
    if (d === 'ok') return `<div class="okbox">${ic(I.check, 18)}<div><b>${r.kind === 'emerg' ? 'It stays closed' : r.kind === 'more' ? 'More time given' : 'Approved'}</b><span>${r.kind === 'emerg' ? `${r.who} gets a message. When the line is safe, he says “the job is done” and you open the road.` : r.kind === 'more' ? `${r.who} has until 16:00. The map shows “Closed until 16:00” for everyone.` : `${r.who} gets a message now. The road shows on the map as “Coming up”.`}</span></div></div><button class="undo" data-act="undo">Undo</button>`;
    if (d === 'open') return `<div class="okbox">${ic(I.check, 18)}<div><b>The road is open</b><span>Everyone sees it on the map as “Reopened” for 24 h. ${r.who} gets a message.</span></div></div><button class="undo" data-act="undo">Undo</button>`;
    if (d === 'back') return `<div class="okbox bk">${ic(I.back, 18)}<div><b>Sent back to ${r.who}</b><span>${S.reasons.join(' · ') || 'With your note'}. It comes back to you when it's fixed.</span></div></div><button class="undo" data-act="undo">Undo</button>`;
    if (S.back) return `<div class="sb"><b>Why are you sending it back?</b>
        <div class="chips">${REASONS[r.kind].map(x => `<button class="chip ${S.reasons.includes(x) ? 'on' : ''}" data-reason="${x}">${x}</button>`).join('')}</div>
        <div class="txt">${S.reasons.includes('Fire truck access') && Q.find(x => x.id === S.sel).fire === 'blocked' ? 'Both ways north are closed then. Can you do it after 10:00, when #2433 is done?' : S.reasons.includes('Fire truck access') ? 'Trucks lose the fast way north. Can the crane stand off the road, or start after 08:00 when the second fire team is on site?' : '<span>Write a short note for ' + r.who + ' (optional)</span>'}</div>
        <div class="d-a two"><button class="b-sec" data-act="cancel">Cancel</button><button class="b-pri big danger ${S.reasons.length ? '' : 'off'}" data-act="send-back">${ic(I.back, 17)}${r.kind === 'done' ? 'Send to' : 'Send back to'} ${r.who}</button></div></div>`;
    if (r.fire === 'blocked') return `<div class="blockbox">${ic(I.block, 20)}<div><b>You can’t approve this</b><span>Fire trucks must reach every unit in 4 min. Ask for another time, after #2433 ends at 10:00.</span></div></div>
      <div class="d-a"><button class="b-pri big danger" data-act="sb">${ic(I.back, 17)}Send back: pick another time</button><button class="b-sec off" disabled>${ic(I.check, 15)}Approve</button></div>`;
    if (r.kind === 'emerg') return `<div class="d-a"><button class="b-pri big" data-act="approve">${ic(I.check, 18)}OK, keep it closed</button><button class="b-sec" data-act="sb">${ic(I.back, 15)}It’s not needed</button></div>`;
    if (r.kind === 'more') return `<div class="d-a"><button class="b-pri big" data-act="approve">${ic(I.clock, 18)}Give time until 16:00</button><button class="b-sec" data-act="sb">${ic(I.back, 15)}No, finish by 14:00</button></div>`;
    if (r.kind === 'done') return `<div class="d-a"><button class="b-pri big" data-act="open">${ic(I.open, 18)}Open the road</button><button class="b-sec" data-act="sb">Not yet, send to ${r.who}</button></div>`;
    return `<div class="d-a"><button class="b-pri big" data-act="approve">${ic(I.check, 18)}Approve</button><button class="b-sec" data-act="sb">${ic(I.back, 15)}Send back</button></div>`;
  }
  // a dangerous closure: tell the whole plant before it happens (an emergency: now)
  function warnBox(r) {
    if (!r.warn || S.dec[r.id] === 'back') return '';
    const w = S.warned[r.id];
    if (w) return `<div class="wb-box sent">${ic(I.check, 18)}<div><b>${w === 'now' ? 'The whole plant knows' : 'The plant gets a heads-up'}</b><span>${w === 'now' ? 'Sent 09:44 · Outlook to everyone, SMS to everyone on shift.' : w === 'before' ? 'Goes out today at 14:00 · Outlook to everyone, SMS to everyone on shift.' : 'Goes out tomorrow at 05:30 · Outlook to everyone, SMS to everyone on shift.'}</span></div></div>`;
    return `<div class="wb-box"><span class="wb-i">${ic(I.warn, 16)}</span><div><b>${r.warn.now ? 'Dangerous right now' : 'A dangerous closure'}</b><span>${r.warn.why}. ${r.warn.now ? 'Not everyone knows yet.' : 'Tell everyone before it closes.'}</span></div>
      <button class="wb-b" data-act="compose">${ic(I.mega, 15)}${r.warn.now ? 'Tell the whole plant' : 'Warn the plant ahead'}</button></div>`;
  }
  function compose() {
    const r = Q.find(x => x.id === S.sel);
    if (!S.compose || !r.warn) return '';
    const w = r.warn, ok = S.dec[r.id] === 'ok' || r.kind === 'emerg';
    const when = [['now', 'Now'], ['before', 'Today 14:00 · the day before'], ['early', 'Tomorrow 05:30']];
    return `<div class="scrim" data-act="close"></div><div class="mail" role="dialog" aria-label="Message to the whole plant">
      <div class="mail-h"><b>${ic(I.mega, 18)}${w.now ? 'Message to the whole plant' : 'Heads-up to the whole plant'}</b><button data-act="close" aria-label="Close">${ic(I.x, 18)}</button></div>
      <dl class="mail-f"><dt>From</dt><dd>Operations Center · Moran A.</dd><dt>To</dt><dd><span class="to">Everyone at Bazan Haifa</span><span class="to">Contractors on site</span></dd><dt>How</dt><dd><span class="ch on">${ic(I.check, 13)}Outlook</span><span class="ch on">${ic(I.check, 13)}SMS to everyone on shift</span><span class="ch">Gate screens</span></dd>
      ${w.now ? '' : `<dt>When</dt><dd>${when.map(([k, l]) => `<button class="ch ${S.when === k ? 'on' : ''}" data-when="${k}">${S.when === k ? ic(I.check, 13) : ''}${l}</button>`).join('')}</dd>`}
      <dt>Subject</dt><dd><b>${w.subj}</b></dd></dl>
      <div class="mail-b"><p><b>What:</b> ${w.what}</p><p><b>What to do:</b> ${w.todo}</p><p><b>Until when:</b> ${w.until}</p><p class="sig">Operations Center · see it live on the map</p></div>
      <p class="mail-n">Written for you from the request. Crews in the field don't read email on site, so it goes by SMS too.${ok ? '' : ' You haven’t approved it yet: this approves it and sends the heads-up.'}</p>
      <div class="d-a two"><button class="b-sec" data-act="close">Not now</button><button class="b-pri big danger" data-act="send-warn">${ic(I.send, 17)}${w.now ? 'Send to everyone' : ok ? (S.when === 'now' ? 'Send to everyone' : 'Schedule it') : 'Approve and warn the plant'}</button></div>
    </div>`;
  }
  function detail() {
    const r = Q.find(x => x.id === S.sel);
    const cic = { ok: I.check, warn: I.warn, info: I.info, block: I.block };
    return `<section class="glass rd">
      <div class="rd-h">
        <div><div class="sc-h"><span class="st ${KIND[r.kind][1]}">${KIND[r.kind][0]}</span><code>#${r.no}</code></div>
          <h2>${r.title}</h2>
          <p class="by"><span class="av sm q-av">${r.ini}</span><span>${ASK[r.kind]} <b>${r.who}</b> · ${r.team}${EXT[r.who] ? ` · ext. ${EXT[r.who]}` : ' · reach him by SMS'}</span><button class="pp-b" data-call="${r.who}" aria-label="Call ${r.who}">${ic(I.phone, 15)}</button><button class="pp-b" data-msg="${r.who}" aria-label="Message ${r.who}">${ic(I.chat, 15)}</button><span class="sep"></span>${ic(I.clock, 14)}Waiting ${r.wait}</p></div>
      </div>
      <div class="rd-g">
        <div class="mapbox">${siteMap(r)}
          <div class="mlg"><span><i class="l-req"></i>This road</span>${r.also.length ? `<span><i class="l-also ${r.also[0].closed ? 'c' : ''}"></i>Also closed then</span>` : ''}${r.fire === 'detour' ? '<span><i class="l-fire"></i>Fire trucks, way around</span>' : '<span><i class="l-st"></i>Fire station</span>'}</div>
          <dl><dt>Road</dt><dd><code>${r.road[0]} → ${r.road[1]}</code></dd><dt>When</dt><dd>${r.when}</dd><dt>Why</dt><dd>${r.why}</dd></dl>
        </div>
        <div class="side">
          <h4>Safety check</h4>
          <ul class="checks">${r.checks.map(([k, t, d]) => `<li class="c-${k}"><span class="ck">${ic(cic[k], 16)}</span><div><b>${t}</b>${d ? `<span>${d}</span>` : ''}</div></li>`).join('')}</ul>
          ${r.photo ? `<div class="photo">${ic(I.photo, 22)}<span>Road ${r.road[0]} → ${r.road[1]} · ${r.photoAt || '09:18'}</span></div>` : ''}
          <div class="dec">${decision(r)}</div>
          ${warnBox(r)}
        </div>
      </div>
    </section>`;
  }
  function render() { root.innerHTML = `<div class="bg"></div>${topbar()}${queue()}${detail()}${compose()}${S.toast ? `<div class="toast">${S.toast}</div>` : ''}`; }

  // ---------------- events ----------------
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-req],[data-reason],[data-call],[data-msg],[data-when]');
    if (!el) return;
    S.toast = '';
    const a = el.dataset.act, r = S.sel;
    const next = () => { const n = Q.find(x => !S.dec[x.id]); return n ? n.id : r; };
    if (el.dataset.call) S.toast = `${ic(I.phone, 16)}${EXT[el.dataset.call] ? `Calling ${el.dataset.call} · ext. ${EXT[el.dataset.call]}` : `${el.dataset.call} has no plant phone. An SMS opens instead`}`;
    else if (el.dataset.msg) S.toast = `${ic(I.chat, 16)}A message to ${el.dataset.msg} opens in Teams, with this request linked`;
    else if (el.dataset.when) S.when = el.dataset.when;
    else if (a === 'compose') { S.compose = true; S.when = 'before'; }
    else if (a === 'close') S.compose = false;
    else if (a === 'send-warn') { const x = Q.find(y => y.id === r); S.warned[r] = x.warn.now ? 'now' : S.when; if (x.kind !== 'emerg' && !S.dec[r]) S.dec[r] = 'ok'; S.compose = false; }
    else if (el.dataset.req) { S.sel = el.dataset.req; S.back = false; S.reasons = []; }
    else if (el.dataset.reason) { const x = el.dataset.reason; S.reasons = S.reasons.includes(x) ? S.reasons.filter(y => y !== x) : [...S.reasons, x]; }
    else if (a === 'approve') S.dec[r] = 'ok';
    else if (a === 'open') S.dec[r] = 'open';
    else if (a === 'sb') { S.back = true; const f = Q.find(x => x.id === r).fire; S.reasons = f === 'detour' || f === 'blocked' ? ['Fire truck access'] : []; }
    else if (a === 'away') S.away = !S.away;
    else if (a === 'cancel') { S.back = false; S.reasons = []; }
    else if (a === 'send-back') { if (!S.reasons.length) return; S.dec[r] = 'back'; S.back = false; }
    else if (a === 'undo') { delete S.dec[r]; S.reasons = []; }
    else return;
    render();
  });

  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
