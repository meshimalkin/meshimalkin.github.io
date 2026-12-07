/* Bazan Operations Center: "Ask to close a road" (work owner lens). The whole request in 4 steps:
   1 The road (pick it on a top-down map, or close it now in an emergency) → 2 When and why → 3 Gear (gear.html?step=3) → 4 Check and send.
   State lives in sessionStorage ('bz-req'; gear writes 'bz-gear'), so every step and the gear page show the same request.
   The old signature (sign → modal → confirm again) is replaced by one line: "I'm responsible for this road while it's closed". */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');
  const q = new URLSearchParams(location.search);
  const STEP = ['1', '2', '4'].includes(q.get('step')) ? +q.get('step') : 1;

  // the plant road grid (same as the other screens)
  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const ALL = NAMES.flat();
  const rc = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [r, c]; };
  const pt = n => { const [r, c] = rc(n); return [XS[c], YS[r]]; };
  const zoneOf = n => { const [r, c] = rc(n); return c <= 2 ? 'BAZAN' : r <= 2 ? 'CAOL' : 'Gadiv'; };
  // every junction between two picked points on one straight road
  function path(a, b) {
    if (!a || !b) return [];
    const [r1, c1] = rc(a), [r2, c2] = rc(b);
    if (r1 === r2) { const out = []; for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) out.push(NAMES[r1][c]); return c1 > c2 ? out.reverse() : out; }
    if (c1 === c2) { const out = []; for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) out.push(NAMES[r][c1]); return r1 > r2 ? out.reverse() : out; }
    return null;   // not on one road
  }
  // roads already closed or coming up (the same ones as on the map)
  const CL = [
    { p: ['B105', 'B95'], k: 'closed', no: '2406', t: 'Pipe leak near T-204', who: 'your job', when: 'closed now, until today 14:00', date: 'Wed 22/05', from: '05:48', to: '14:00' },
    { p: ['B10D', 'B914'], k: 'planned', no: '2431', t: 'Valve swap', who: 'your job', when: 'closes Thu 23/05 07:00–12:00', date: 'Thu 23/05', from: '07:00', to: '12:00' }
  ];
  const DEF = { a: 'B10C', b: 'B10D', date: 'Thu 23/05', from: '06:00', to: '12:00', job: 'Cable tray repair', crew: 'mine', plan: false, sent: false };
  const load = () => { try { return Object.assign({}, DEF, JSON.parse(sessionStorage.getItem('bz-req') || '{}')); } catch (e) { return Object.assign({}, DEF); } };
  let R = load();
  if (R.sent && STEP === 1) { R = Object.assign({}, DEF); sessionStorage.removeItem('bz-gear'); }   // a sent request starts a fresh one
  const save = () => sessionStorage.setItem('bz-req', JSON.stringify(R));
  const gear = (() => { try { return JSON.parse(sessionStorage.getItem('bz-gear') || 'null'); } catch (e) { return null; } })();
  const S = { emg: q.get('emg') === '1', what: null, ecrew: 'mine', photo: false, closed: false, ok: false, srch: '', picking: null };

  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', jobs: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    send: '<path d="M4 12l16-8-6 16-3-7z"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    fire: '<path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 2.5 2.5 3 4 .5-2.5 0-5 0-7z"/>', truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 18h14v3H5zM12 3v2M4.5 6l1.4 1.4M19.5 6l-1.4 1.4"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    team: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.5A5 5 0 0 1 21 19"/>', file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    road: '<path d="M8 3L4 21M16 3l4 18M12 5v3M12 11v3M12 17v3"/>', moon: '<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const hm = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const P = () => path(R.a, R.b);
  const night = () => hm(R.to) > hm('18:00');

  // what the request runs into: other closures on the same junctions, fire-truck access
  function hits(withTime) {
    const p = P() || [];
    return CL.filter(c => c.p.some(n => p.includes(n)) || p.length && path(c.p[0], c.p[1]).some(n => p.includes(n)))
      .filter(c => !withTime || (c.date === R.date && hm(c.from) < hm(R.to) && hm(R.from) < hm(c.to)))
      .map(c => ({ c, n: (path(c.p[0], c.p[1]) || c.p).filter(n => p.includes(n)) }));
  }
  const fireWay = () => { const p = P() || []; return p.length > 1 && p.every(n => rc(n)[1] === 3); };   // the fire trucks' fast way north is the B71 – B101 road

  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html">${ic(I.map)}<span>Map</span></a><a href="jobs.html">${ic(I.jobs)}<span>My jobs</span><em class="work">3</em></a><a href="gear.html">${ic(I.box)}<span>Gear</span></a><a href="alerts.html">${ic(I.bell)}<span>Alerts</span><em>2</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av">DI</span><span class="u-t"><b>David Israeli</b><span>Work owner · CAOL</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }
  const roadTxt = () => P() ? `${R.a} → ${R.b}` : 'no road yet';
  function steps() {
    if (S.emg) return `<div class="glass flow emg"><span class="f-t">${ic(I.siren, 16)}Emergency · close a road now</span><a class="lnk" href="request.html" data-act="calm">Not an emergency? Ask the normal way</a></div>`;
    const st = [['The road', 'request.html?step=1'], ['When and why', 'request.html?step=2'], ['Gear', 'gear.html?step=3'], ['Check and send', 'request.html?step=4']];
    return `<div class="glass flow"><span class="f-t">Ask to close a road · <code>${roadTxt()}</code> · ${R.date}</span>
      <ol>${st.map(([s, h], i) => `<li class="${i + 1 < STEP ? 'done' : i + 1 === STEP ? 'now' : ''}"><a href="${h}"><i>${i + 1 < STEP ? ic(I.check, 12) : i + 1}</i>${s}</a></li>`).join('')}</ol></div>`;
  }

  // ---------- the top-down map ----------
  function bigMap() {
    const p = P() || [], col = S.emg ? '#F04E4E' : '#3461FF';
    let s = `<svg class="rmap" viewBox="-7 -7 74 54" preserveAspectRatio="xMidYMid meet">`;
    s += `<rect x="-7" y="-7" width="74" height="54" fill="#F4F6FA"/>`;
    // zones
    s += `<rect x="-4.5" y="-4.5" width="29" height="49" rx="2" fill="rgba(52,97,255,.035)"/><rect x="25.5" y="-4.5" width="39" height="29" rx="2" fill="rgba(34,165,101,.04)"/><rect x="25.5" y="25.5" width="39" height="19" rx="2" fill="rgba(142,124,246,.05)"/>`;
    s += `<text class="zl" x="10" y="-5.3">BAZAN</text><text class="zl" x="45" y="-5.3">CAOL</text><text class="zl" x="45" y="46.3">GADIV</text>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.9}" y="${YS[r] + 1.9}" width="6.2" height="6.2" rx=".9" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    s += `<g class="fst"><rect x="11.6" y="31.6" width="6.8" height="6.8" rx=".9" fill="#FFF1F1" stroke="#F3B4B4" stroke-width=".15"/><text x="15" y="35.4">Fire</text><text x="15" y="37">station</text></g>`;
    for (const y of YS) s += `<line x1="-1.5" y1="${y}" x2="61.5" y2="${y}" stroke="#DDE2EC" stroke-width="2.4"/><line x1="-1.5" y1="${y}" x2="61.5" y2="${y}" stroke="#fff" stroke-width="2"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1.5" x2="${x}" y2="41.5" stroke="#DDE2EC" stroke-width="2.4"/><line x1="${x}" y1="-1.5" x2="${x}" y2="41.5" stroke="#fff" stroke-width="2"/>`;
    // the fire trucks' fast way north (dotted, quiet)
    s += `<line x1="30" y1="40" x2="30" y2="10" stroke="#22A565" stroke-width=".35" stroke-dasharray=".5 .7" opacity=".7"/>`;
    for (const c of CL) {
      const [a, b] = [pt(c.p[0]), pt(c.p[1])], cc = c.k === 'closed' ? '#F04E4E' : '#8E7CF6';
      s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${cc}" stroke-width="1.9" stroke-linecap="round" ${c.k === 'planned' ? 'stroke-dasharray="1.2 .8"' : ''}/>`;
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const w = c.k === 'closed' ? 7.6 : 9.6, tx = m[0] > 52 ? m[0] - 1.6 - w : m[0] + 1.6;   // keep the tag inside the map
      s += `<g class="ctag"><rect x="${tx}" y="${m[1] - 1.4}" width="${w}" height="2.8" rx="1.4" fill="#fff" stroke="${cc}" stroke-width=".15"/><text x="${tx + .7}" y="${m[1] + .42}" fill="${cc}">${c.k === 'closed' ? 'Closed now' : 'Coming up #' + c.no}</text></g>`;
    }
    if (p.length > 1) { const [a, b] = [pt(p[0]), pt(p[p.length - 1])]; s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="2.4" stroke-linecap="round" opacity=".95"/>`; }
    for (const n of ALL) {
      const [x, y] = pt(n), sel = n === R.a || n === R.b, on = p.includes(n);
      s += `<g class="nd ${sel ? 'sel' : ''}" data-node="${n}"><circle cx="${x}" cy="${y}" r="2.6" fill="transparent"/>
        <circle cx="${x}" cy="${y}" r="${sel ? 1.45 : on ? 1 : .8}" fill="${sel ? col : '#fff'}" stroke="${on || sel ? col : '#9AA0B8'}" stroke-width="${sel ? .4 : .3}"/>
        <text x="${x + 1.5}" y="${y - 1.4}" class="mn ${sel ? 'on' : ''}">${n}</text></g>`;
    }
    return s + '</svg>';
  }
  function hintRows(withTime) {
    const p = P(); const L = [];
    if (p === null) return `<div class="chk warn">${ic(I.warn, 16)}<div><b>These two points aren't on one road</b><span>Pick two points on the same straight road.</span></div></div>`;
    if (!p.length) return `<div class="chk info">${ic(I.info, 16)}<div><b>Tap the first point of the road</b><span>Then tap where the closed part ends.</span></div></div>`;
    for (const h of hits(withTime)) L.push(['warn', `${h.n.join(', ')} is also on #${h.c.no} ${h.c.t}`, `${h.c.when.charAt(0).toUpperCase() + h.c.when.slice(1)} · ${h.c.who}. ${h.c.who === 'your job' ? 'You can do both jobs in one closure.' : 'Moran A. will see both.'}`]);
    L.push(fireWay() ? ['warn', 'This is the fire trucks’ fast way north', 'Moran A. checks a way around before she says OK. Expect questions.'] : ['ok', 'Fire trucks can still get everywhere', 'Your road is not on their fast way.']);
    return L.map(([k, b, s]) => `<div class="chk ${k}">${ic(k === 'ok' ? I.check : I.warn, 16)}<div><b>${b}</b><span>${s}</span></div></div>`).join('');
  }

  // ---------- step 1 ----------
  function step1() {
    const p = P();
    const left = `<main class="glass finder rq">
      <div class="h-row"><div><h1>${S.emg ? 'Which road do you close now?' : 'Which road do you need to close?'}</h1><p>Tap where the closed part starts, then where it ends.</p></div>
        <div class="srch in">${ic(I.search, 16)}<input id="srch" placeholder="Road code, like B10C" value="${S.srch}" autocomplete="off"><div class="sr" id="sr"></div></div></div>
      <div class="map-w">${bigMap()}
        <div class="m-leg"><span><i class="l-cl"></i>Closed</span><span><i class="l-pl"></i>Coming up</span><span><i class="l-me" style="background:${S.emg ? '#F04E4E' : '#3461FF'}"></i>Your road</span><span><i class="l-fire"></i>Fire trucks’ fast way</span></div>
        ${p && p.length ? `<button class="m-clear" data-act="clear">${ic(I.x, 14)}Pick again</button>` : ''}
      </div>
    </main>`;
    let right;
    if (S.closed) right = `<aside class="glass cart"><div class="okbig red">${ic(I.siren, 34)}<h2>The road is closed on the map now</h2>
        <p><b>${R.a} → ${R.b}</b> shows red for everyone. Moran A. checks it after. <b>Put up barriers first</b>, then do the job.</p>
        <a class="b-pri big" href="index.html">See it on the map</a><a class="lnk" href="jobs.html">It’s in My jobs too</a></div></aside>`;
    else if (S.emg) right = `<aside class="glass cart rq-side">
        <div class="pick-road emg">${ic(I.road, 18)}<div><small>Road to close now</small><b>${p && p.length > 1 ? `<code>${R.a} → ${R.b}</code> · ${zoneOf(R.a)}` : 'Tap it on the map'}</b></div></div>
        <h4>What happened?</h4>
        <div class="big-chips">${[['leak', 'Leak'], ['fire', 'Fire'], ['spill', 'Spill'], ['other', 'Something else']].map(([k, l]) => `<button class="bc ${S.what === k ? 'on' : ''}" data-what="${k}">${l}</button>`).join('')}</div>
        <h4>Who is on site?</h4>
        <div class="seg3">${[['mine', 'My team'], ['fire', 'Fire team'], ['other', 'Other']].map(([k, l]) => `<button class="${S.ecrew === k ? 'on' : ''}" data-ecrew="${k}">${l}</button>`).join('')}</div>
        <button class="drop ${S.photo ? 'has' : ''}" data-act="photo">${ic(S.photo ? I.check : I.cam, 20)}<span><b>${S.photo ? 'Photo added' : 'Add a photo'}</b><span>${S.photo ? 'road-now.jpg' : 'If you can. Not needed to close.'}</span></span></button>
        <div class="d-a"><button class="b-pri big danger ${p && p.length > 1 && S.what ? '' : 'off'}" data-act="close-now">${ic(I.siren, 17)}Close the road now</button>
          <button class="b-sec" data-act="calm">Back</button></div>
        <p class="fine">The road turns red on the map at once. No gear step. Moran A. gets an alert and checks it after.</p>
      </aside>`;
    else right = `<aside class="glass cart rq-side">
        <div class="pick-road">${ic(I.road, 18)}<div><small>Your road</small><b>${p && p.length > 1 ? `<code>${R.a} → ${R.b}</code> · ${zoneOf(R.a)} · ${p.length - 1} part${p.length > 2 ? 's' : ''}` : R.a && !R.b ? `<code>${R.a} → …</code> tap the end` : 'Tap it on the map'}</b></div></div>
        <h4>What the system sees</h4>
        <div class="chks">${hintRows(false)}</div>
        <div class="d-a"><a class="b-pri big ${p && p.length > 1 ? '' : 'off'}" href="request.html?step=2">Next: when and why ${ic(I.next, 16)}</a></div>
        <div class="emg-card"><span class="e-ic">${ic(I.siren, 22)}</span><div><b>It’s an emergency — close it now</b><span>Leak, fire or spill? Close the road first. Your manager checks it after.</span></div>
          <button class="b-red" data-act="emg">Close now</button></div>
      </aside>`;
    return left + right;
  }

  // ---------- step 2 ----------
  const DATES = ['Wed 22/05', 'Thu 23/05', 'Fri 24/05', 'Sun 26/05', 'Mon 27/05'];
  const FROM = ['06:00', '07:00', '08:00', '10:00', '13:00', '18:00'];
  const TO = ['10:00', '12:00', '14:00', '16:00', '20:00', '23:00'];
  function step2() {
    const bad = hm(R.to) <= hm(R.from);
    const crewNote = { mine: 'Pipe team 2 · 4 people. They see the job in their app.', other: 'Pick the team. Their lead gets the job in the app.', contractor: 'They get a link by SMS to report “job done”. No app, no user needed.' }[R.crew];
    const left = `<main class="glass finder rq form">
      <div><h1>When, and what’s the job?</h1><p>The road closes only in this time. Pick the times; you can change them until Moran says OK.</p></div>
      <section><h4>Day</h4><div class="big-chips">${DATES.map(d => `<button class="bc ${R.date === d ? 'on' : ''}" data-date="${d}">${d === 'Wed 22/05' ? 'Today' : d === 'Thu 23/05' ? 'Tomorrow' : d.split(' ')[0]}<small>${d.split(' ')[1]}</small></button>`).join('')}</div></section>
      <section class="two"><div><h4>Road closes at</h4><div class="big-chips t">${FROM.map(t => `<button class="bc ${R.from === t ? 'on' : ''}" data-from="${t}">${t}</button>`).join('')}</div></div>
        <div><h4>Road opens at</h4><div class="big-chips t">${TO.map(t => `<button class="bc ${R.to === t ? 'on' : ''} ${hm(t) <= hm(R.from) ? 'dim' : ''}" data-to="${t}">${t}</button>`).join('')}</div></div></section>
      ${bad ? `<div class="chk warn">${ic(I.warn, 16)}<div><b>The road opens before it closes</b><span>Pick a later time to open.</span></div></div>` : ''}
      <section><h4>What’s the job?</h4><input class="txt" id="job" value="${R.job.replace(/"/g, '&quot;')}" placeholder="Like: cable tray repair" maxlength="60"></section>
      <section><h4>Who does the job?</h4><div class="seg3">${[['mine', 'My team'], ['other', 'Another team'], ['contractor', 'Contractor']].map(([k, l]) => `<button class="${R.crew === k ? 'on' : ''}" data-crew="${k}">${l}</button>`).join('')}</div><p class="cnote">${ic(R.crew === 'contractor' ? I.send : I.team, 15)}${crewNote}</p></section>
      <section><h4>Plan or photo ${night() ? '<em class="req">needed</em>' : '<em>if you have one</em>'}</h4>
        ${night() ? `<div class="chk warn">${ic(I.moon, 16)}<div><b>Night work needs a lighting plan</b><span>The job runs after 18:00. Without a plan Moran sends it back (like #2419).</span></div></div>` : ''}
        <button class="drop ${R.plan ? 'has' : ''}" data-act="plan">${ic(R.plan ? I.check : I.file, 20)}<span><b>${R.plan ? 'Plan added' : night() ? 'Add the lighting plan' : 'Add a plan or photo'}</b><span>${R.plan ? 'work-plan.pdf · tap to remove' : 'Photo or file'}</span></span></button></section>
    </main>`;
    const ok = !bad && R.job.trim() && (!night() || R.plan);
    const right = `<aside class="glass cart rq-side">
      <div class="pick-road">${ic(I.road, 18)}<div><small>Your road</small><b><code>${roadTxt()}</code> · ${P() && P().length ? zoneOf(R.a) : ''}</b></div><a class="lnk" href="request.html?step=1">Change</a></div>
      <div class="pick"><div><span class="p-ic">${ic(I.clock, 16)}</span><span><small>Closed</small><b>${R.date} · ${R.from}–${R.to}</b></span><span></span></div>
        <div><span class="p-ic">${ic(I.team, 16)}</span><span><small>Job</small><b id="jobv">${R.job || '—'}</b></span><span></span></div></div>
      <h4>What the system sees</h4><div class="chks">${hintRows(true)}</div>
      <div class="d-a"><a class="b-pri big ${ok ? '' : 'off'}" href="gear.html?step=3" id="nx">Next: gear ${ic(I.next, 16)}</a><a class="b-sec" href="request.html?step=1">${ic(I.back, 16)}Back</a></div>
      <p class="fine" id="nxf">${ok ? 'Next you pick the gear. The warehouse gets it ready at Gate 3.' : bad ? 'Fix the times first.' : !R.job.trim() ? 'Say in a few words what the job is.' : 'Add the lighting plan first.'}</p>
    </aside>`;
    return left + right;
  }

  // ---------- step 4 ----------
  function step4() {
    if (R.sent) return `<main class="glass finder rq sentv"><div class="okbig">${ic(I.check, 40)}<h2>Sent to Moran A.</h2>
        <p>She usually answers within 2 h. You’ll see the answer in My jobs and in Alerts. Until then the road shows grey on the map, only for you and her.</p>
        <div class="ok-row"><a class="b-pri big" href="jobs.html">Go to My jobs</a><a class="b-sec big" href="index.html">See the map</a></div>
        <p class="fine">Request #2443 · ${R.a} → ${R.b} · ${R.date} ${R.from}–${R.to} · responsible: David Israeli, ${R.at || '09:42'}</p>
        <button class="lnk" data-act="new">Ask for another road</button></div></main>`;
    const g = gear || { count: 15, kinds: 5, list: 'Road closure kit + gas detector', ask: [] };
    const tl = hits(true);
    const checks = [
      fireWay() ? ['warn', 'Fire trucks need a way around', 'This road is their fast way north. Moran A. checks the way around.'] : ['ok', 'Fire trucks can still get everywhere', 'Your road is not on their fast way.'],
      tl.length ? ['info', `One more road closed at the same time`, tl.map(h => `#${h.c.no} ${h.c.t}, ${h.c.p[0]} → ${h.c.p[1]}, ${h.c.from}–${h.c.to} (${h.c.who}).`).join(' ')] : ['ok', 'No other road closed at the same time', ''],
      g.count ? ['ok', `Gear is ordered · ${g.count} items`, g.ask && g.ask.length ? `${g.list}. ${g.ask.join(', ')} waits for Moran A.` : g.list] : ['info', 'No gear', 'You said you don’t need gear.'],
      night() ? (R.plan ? ['ok', 'Lighting plan is attached', 'work-plan.pdf'] : ['warn', 'No lighting plan', 'Night work. Moran will send it back.']) : (R.plan ? ['ok', 'Plan is attached', 'work-plan.pdf'] : ['info', 'No plan attached', 'Not needed for day work.'])
    ];
    const card = (t, h, body) => `<div class="sumc"><div class="s-h"><b>${t}</b><a class="lnk" href="${h}">Change</a></div>${body}</div>`;
    const left = `<main class="glass finder rq">
      <div><h1>Check and send</h1><p>This is what Moran A. gets. Change anything before you send.</p></div>
      <div class="sums">
        ${card('1 · The road', 'request.html?step=1', `<p><code>${roadTxt()}</code> · ${P() && P().length ? zoneOf(R.a) : ''}</p>`)}
        ${card('2 · When and why', 'request.html?step=2', `<p>${R.date} · ${R.from}–${R.to}<br>${R.job}<br>${R.crew === 'mine' ? 'My team · Pipe team 2' : R.crew === 'contractor' ? 'Contractor · gets an SMS link' : 'Another team'}${R.plan ? ' · plan attached' : ''}</p>`)}
        ${card('3 · Gear', 'gear.html?step=3', g.count ? `<p>${g.count} items · ${g.kinds} kinds<br>${g.list}<br>Ready by ${R.date === 'Wed 22/05' ? 'today' : 'Wed 22/05'} 16:00 · Gate 3</p>` : '<p>No gear</p>')}
      </div>
      <h4>Safety check · done for you</h4>
      <div class="chks wide">${checks.map(([k, b, s]) => `<div class="chk ${k}">${ic(k === 'ok' ? I.check : k === 'warn' ? I.warn : I.info, 16)}<div><b>${b}</b>${s ? `<span>${s}</span>` : ''}</div></div>`).join('')}</div>
      <h4>What happens next</h4>
      <ol class="nxt">${[['Moran A. says OK', 'usually within 2 h'], ['Eli gets the gear ready', g.count ? 'Gate 3, by Wed 22/05 16:00' : 'no gear'], ['You pick it up', 'Gate 3 · you get an alert'], ['The road closes', `${R.date} ${R.from}`], ['You say “the job is done”', 'with a photo'], ['Moran opens the road', 'everyone sees it on the map']].map(([b, s], i) => `<li><i>${i + 1}</i><b>${b}</b><span>${s}</span></li>`).join('')}</ol>
    </main>`;
    const right = `<aside class="glass cart rq-side">
      <div class="mini-r">${bigMap()}</div>
      <h4>Before you send</h4>
      <button class="resp ${S.ok ? 'on' : ''}" data-act="ok"><span class="rb">${S.ok ? ic(I.check, 18) : ''}</span><span><b>I’m responsible for this road while it’s closed</b><small>We save your name and the time: David Israeli · 09:42</small></span></button>
      <div class="d-a"><button class="b-pri big ${S.ok ? '' : 'off'}" data-act="send">${ic(I.send, 17)}Send to Moran A.</button><a class="b-sec" href="gear.html?step=3">${ic(I.back, 16)}Back</a></div>
      <p class="fine">Nothing closes and nothing leaves the warehouse until Moran A. says OK.</p>
    </aside>`;
    return left + right;
  }

  function render() {
    root.innerHTML = `<div class="bg"></div>${topbar()}${steps()}${STEP === 1 ? step1() : STEP === 2 ? step2() : step4()}`;
    root.classList.toggle('rq-emg', S.emg);
    const sr = document.getElementById('srch');
    if (sr) sr.addEventListener('input', e => { S.srch = e.target.value; results(); });
    const jb = document.getElementById('job');
    if (jb) jb.addEventListener('input', e => {
      R.job = e.target.value; save();
      const v = document.getElementById('jobv'); if (v) v.textContent = R.job || '—';
      const ok = hm(R.to) > hm(R.from) && R.job.trim() && (!night() || R.plan);
      document.getElementById('nx').classList.toggle('off', !ok);
      document.getElementById('nxf').textContent = ok ? 'Next you pick the gear. The warehouse gets it ready at Gate 3.' : !R.job.trim() ? 'Say in a few words what the job is.' : 'Add the lighting plan first.';
    });
  }
  function results() {
    const box = document.getElementById('sr'); if (!box) return;
    const v = S.srch.trim().toUpperCase();
    const m = v ? ALL.filter(n => n.includes(v)).slice(0, 6) : [];
    box.innerHTML = m.map(n => `<button data-node="${n}">${n}<small>${zoneOf(n)}</small></button>`).join('');
    box.classList.toggle('on', !!m.length);
  }
  function pickNode(n) {
    if (!R.a || (R.a && R.b)) { R.a = n; R.b = null; }
    else if (n === R.a) { R.a = null; }
    else R.b = n;
    S.srch = ''; save(); render();
  }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-node],[data-act],[data-what],[data-ecrew],[data-date],[data-from],[data-to],[data-crew]');
    if (!el) return;
    const d = el.dataset;
    if (el.classList.contains('off')) { e.preventDefault(); return; }
    if (d.node) return pickNode(d.node);
    if (d.what) S.what = d.what;
    else if (d.ecrew) S.ecrew = d.ecrew;
    else if (d.date) R.date = d.date;
    else if (d.from) { R.from = d.from; if (hm(R.to) <= hm(R.from)) R.to = TO.find(t => hm(t) > hm(R.from)) || R.to; }
    else if (d.to) R.to = d.to;
    else if (d.crew) R.crew = d.crew;
    else if (d.act === 'clear') { R.a = null; R.b = null; }
    else if (d.act === 'emg') S.emg = true;
    else if (d.act === 'calm') { e.preventDefault(); S.emg = false; }
    else if (d.act === 'photo') S.photo = !S.photo;
    else if (d.act === 'plan') R.plan = !R.plan;
    else if (d.act === 'close-now') {
      S.closed = true;
      sessionStorage.setItem('bz-emg', JSON.stringify({ a: R.a, b: R.b, what: S.what, crew: S.ecrew, at: '09:42' }));
    }
    else if (d.act === 'ok') S.ok = !S.ok;
    else if (d.act === 'send') { R.sent = true; R.at = '09:42'; sessionStorage.setItem('bz-sent', JSON.stringify(Object.assign({}, R, { gear: gear || { count: 15, kinds: 5 } }))); }
    else if (d.act === 'new') { sessionStorage.removeItem('bz-req'); sessionStorage.removeItem('bz-gear'); location.href = 'request.html'; return; }
    else return;
    save(); render();
  });

  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
