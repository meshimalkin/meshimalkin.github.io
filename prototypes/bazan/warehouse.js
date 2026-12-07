/* Bazan Operations Center: "Orders" (warehouse lens). The 4th user.
   Eli, at the Gate 3 counter, gets the gear that work owners asked for in "Ask to close a road".
   One question: "What do I prepare, for when?"
   Left = every order by its "Ready by" time (to prepare · at the gate · coming back) · right = the selected order and its one next step.
   Rules: heavy gear and any order the manager hasn't approved = "don't prepare yet" · "Ready" alerts the work owner ·
   after the job, the gear comes back and is counted. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  const GEAR = {
    bar: ['Road barrier', 'barrier'], cone: ['Traffic cone', 'cone'], sign: ['“Road closed” sign', 'sign'], flash: ['Flashing light', 'flash'],
    gas: ['Gas detector', 'gas'], wrench: ['Pipe wrench set', 'wrench'], lamp: ['Work light', 'lamp'], crane: ['Mobile crane, with driver', 'crane']
  };
  // items: [gear, how many, shelf, extra]
  const O = [
    { id: 'w1', no: '2428', title: 'Fence fix at north gate', who: 'Shimon K.', ini: 'SK', team: 'Maintenance', zone: 'BAZAN', road: 'B114 → B11A',
      by: 'Today 09:30', t: '09:30', left: '12 min late', state: 'late', bay: 'Bay 1', ok: 'Moran A. · Mon 16:20',
      items: [['bar', 4, 'A-01'], ['cone', 6, 'A-02'], ['sign', 1, 'A-04'], ['lamp', 2, 'C-02', { short: 1 }]] },
    { id: 'w2', no: '2429', title: 'Steam trap change, CAOL east', who: 'Ronen S.', ini: 'RS', team: 'Pump crew', zone: 'CAOL', road: 'B86 → B76',
      by: 'Today 12:30', t: '12:30', left: '2 h 48 min left', state: 'todo', bay: 'Bay 2', ok: 'Moran A. · Today 09:30', closes: 'The road closes at 13:00',
      items: [['bar', 2, 'A-01'], ['cone', 8, 'A-02'], ['sign', 2, 'A-04'], ['gas', 1, 'B-01', { out: true, swap: 'Single-gas detector (H₂S)' }], ['wrench', 1, 'D-03']] },
    { id: 'w3', no: '2433', title: 'Crane lift at aromatics unit', who: 'Avi C.', ini: 'AC', team: 'Lifting crew', zone: 'Gadiv', road: 'B81 → B91',
      by: 'Tomorrow 05:30', t: '05:30', day: 'Tomorrow', state: 'wait', bay: 'Yard',
      items: [['crane', 1, 'Yard', { heavy: true }], ['bar', 6, 'A-01'], ['sign', 2, 'A-04']] },
    { id: 'w4', no: '2435', title: 'Scaffolding at control room', who: 'Yossi P.', ini: 'YP', team: 'Electric team', zone: 'BAZAN', road: 'B11B → B11C',
      by: 'Sun 25/05 07:30', t: '07:30', day: 'Sun', state: 'wait', bay: 'Bay 1',
      items: [['bar', 4, 'A-01'], ['sign', 2, 'A-04']] },
    { id: 'w5', no: '2431', title: 'Valve swap at polymer silos', who: 'David I.', ini: 'DI', team: 'Pipe team 2', zone: 'CAOL', road: 'B10D → B914',
      by: 'Tomorrow 07:00', t: '07:00', day: 'Tomorrow', state: 'gate', bay: 'Bay 3', since: 'Ready since 07:58', ok: 'Moran A. · Sun 14:30',
      items: [['bar', 2, 'A-01'], ['cone', 8, 'A-02'], ['sign', 2, 'A-04'], ['flash', 2, 'A-05']] },
    { id: 'w6', no: '2402', title: 'Manhole cover fix', who: 'Gal R.', ini: 'GR', team: 'Contractor', zone: 'CAOL', road: 'B813 → B814',
      by: 'Today 09:20', t: '09:20', state: 'back', since: 'Job done 09:20 · Moran A. checks the road',
      items: [['bar', 2, 'A-01'], ['cone', 6, 'A-02'], ['sign', 1, 'A-04']] }
  ];

  const q = new URLSearchParams(location.search);
  const S = {
    sel: q.get('o') || 'w2', tab: 'prep',
    pick: { w1: [], w2: [true, true, true] },   // Ronen's order is half done
    told: {}, swap: {}, ret: { w6: [2, 4, 1] },           // Gal brought back 2 cones less
    msg: {}, now: '09:42'
  };
  const o = id => O.find(x => x.id === id);
  const TABS = [['prep', 'To prepare', x => ['late', 'todo', 'wait'].includes(x.state)], ['gate', 'At the gate', x => ['gate', 'picked'].includes(x.state)], ['back', 'Coming back', x => ['back', 'returned'].includes(x.state)]];
  const toDo = () => O.filter(x => x.state === 'late' || x.state === 'todo').length;

  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', right: '<path d="M9 6l6 6-6 6"/>', box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>',
    bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>', shelf: '<path d="M4 3v18M20 3v18M4 8h16M4 14h16M4 20h16"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', road: '<path d="M8 3L4 21M16 3l4 18M12 5v3M12 11v3M12 17v3"/>',
    warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', hand: '<path d="M7 11V6a1.5 1.5 0 0 1 3 0v5M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4a1.5 1.5 0 0 1 2.5-1.6L7 14"/>',
    back: '<path d="M9 14l-5-5 5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    barrier: '<path d="M3 9h18v5H3z"/><path d="M7 9l-3 5M12 9l-3 5M17 9l-3 5M21 9l-3 5"/><path d="M5 14v6M19 14v6"/>',
    cone: '<path d="M9.5 4h5l3.5 14h-12z"/><path d="M4 20h16"/><path d="M8.3 10h7.4M7.4 14h9.2"/>',
    sign: '<rect x="4" y="3" width="16" height="11" rx="1.5"/><path d="M8 8.5h8"/><path d="M8 14l-2 7M16 14l2 7"/>',
    flash: '<path d="M8 21h8M9 21v-4h6v4"/><path d="M8 17a4 4 0 1 1 8 0z"/><path d="M12 3v2M5 6l1.5 1.5M19 6l-1.5 1.5"/>',
    gas: '<rect x="7" y="3" width="10" height="18" rx="2"/><rect x="9" y="6" width="6" height="5" rx="1"/><path d="M10 15h4M10 18h4"/>',
    wrench: '<path d="M14.5 6.5a3.5 3.5 0 0 0 4 4L19 11l-7.5 7.5-2.5-2.5L16.5 8.5z"/><path d="M5 19l4-4"/>',
    lamp: '<path d="M8 4h8l-1 6H9z"/><path d="M12 10v8M8 21h8M12 18l-3 3M12 18l3 3"/>',
    crane: '<path d="M4 21h8M6 21V5l12 3M6 5l4 4"/><path d="M18 8v6"/><path d="M16 16h4"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  const picked = x => (S.pick[x.id] || []).filter(Boolean).length;
  const shortOf = x => x.items.find(it => it[3] && it[3].short);
  const outOf = x => x.items.find(it => it[3] && it[3].out);
  const canReady = x => picked(x) === x.items.length && (!shortOf(x) || S.told[x.id]) && (!outOf(x) || S.swap[x.id] === 'yes');
  const total = x => x.items.reduce((a, it) => a + it[1], 0);
  const ST = {
    late: ['Late', 'st-late'], todo: ['To prepare', 'st-todo'], wait: ['Waiting for OK', 'st-wait'], gate: ['At the gate', 'st-gate'],
    picked: ['Picked up', 'st-done'], back: ['Coming back', 'st-back'], returned: ['Back in stock', 'st-done']
  };

  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a class="on">${ic(I.box)}<span>Orders</span>${toDo() ? `<em class="work">${toDo()}</em>` : ''}</a><a>${ic(I.shelf)}<span>Stock</span></a><a>${ic(I.bell)}<span>Alerts</span><em>1</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av wh-av">EM</span><span class="u-t"><b>Eli Mizrahi</b><span>Warehouse · Gate 3</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }

  function row(x) {
    const [l, c] = ST[x.state];
    const p = x.state === 'late' || x.state === 'todo'
      ? `<span class="w-p"><span class="pb"><i style="width:${picked(x) / x.items.length * 100}%"></i></span><small>${picked(x)} of ${x.items.length} ready</small></span>`
      : `<span class="w-p"><small>${x.state === 'wait' ? 'Prepare after OK' : x.state === 'gate' ? x.bay + ' · ' + (x.since || '') : x.state === 'back' ? 'Count it when it comes' : x.since || ''}</small></span>`;
    return `<button class="wrow ${S.sel === x.id ? 'sel' : ''} k-${x.state}" data-sel="${x.id}">
      <span class="w-t"><b>${x.t}</b><small>${x.day || (x.state === 'back' ? 'Done' : 'Today')}</small></span>
      <span class="w-n"><b>${x.title}</b><span>#${x.no} · ${x.who} · ${x.items.length} kinds, ${total(x)} items</span></span>
      ${p}
      <span class="st ${c}">${x.state === 'late' ? ic(I.warn, 13) : ''}${l}</span>
      ${ic(I.right, 16)}
    </button>`;
  }
  function list() {
    const [, , f] = TABS.find(t => t[0] === S.tab);
    const L = O.filter(f);
    const groups = S.tab === 'prep'
      ? [['Late', L.filter(x => x.state === 'late')], ['Today', L.filter(x => x.state === 'todo')], ['Waiting for the manager’s OK · don’t prepare yet', L.filter(x => x.state === 'wait')]]
      : S.tab === 'gate' ? [['Waiting for pickup', L.filter(x => x.state === 'gate')], ['Picked up today', L.filter(x => x.state === 'picked')]]
        : [['Job done · gear comes back', L.filter(x => x.state === 'back')], ['Back in stock today', L.filter(x => x.state === 'returned')]];
    const n = st => O.filter(x => st.includes(x.state)).length;
    return `<main class="glass wl">
      <div class="h-row"><div><h1>Good morning, Eli</h1><p>${toDo() ? `${toDo()} order${toDo() > 1 ? 's' : ''} to prepare now${O.some(x => x.state === 'late') ? ' · <b class="lt">1 is late</b>' : ''}.` : 'Nothing to prepare now.'} It’s ${S.now}, Wed 22/05.</p></div>
        <div class="srch">${ic(I.search, 16)}<span>Order, name or road</span></div></div>
      <div class="w-sum">
        <div class="k-todo"><b>${toDo()}</b><span>To prepare</span></div>
        <div class="k-wait"><b>${n(['wait'])}</b><span>Waiting for OK</span></div>
        <div class="k-gate"><b>${n(['gate'])}</b><span>At the gate</span></div>
        <div class="k-back"><b>${n(['back'])}</b><span>Coming back</span></div>
      </div>
      <div class="tabs">${TABS.map(([id, l, f]) => `<button data-tab="${id}" class="${S.tab === id ? 'on' : ''}">${l}<em>${O.filter(f).length}</em></button>`).join('')}</div>
      <div class="wrows">${groups.filter(g => g[1].length).map(([h, xs]) => `<h4>${h}</h4>${xs.map(row).join('')}`).join('') || '<p class="none">Nothing here.</p>'}</div>
    </main>`;
  }

  function head(x) {
    const [l, c] = ST[x.state];
    return `<div class="sc-h"><span class="st ${c}">${l}</span><code>#${x.no}</code></div>
      <h2>${x.title}</h2>
      <div class="w-who"><span class="av sm">${x.ini}</span><span><b>${x.who}</b><small>${x.team} · ${x.zone}</small></span><button class="b-sec sm">${ic(I.phone, 15)}Call</button></div>`;
  }
  function facts(x) {
    return `<div class="wf">
      <div><span class="p-ic ${x.state === 'late' ? 'red' : ''}">${ic(I.clock, 16)}</span><span><small>Ready by</small><b>${x.by}</b></span><em class="${x.state === 'late' ? 'red' : ''}">${x.left || ''}</em></div>
      <div><span class="p-ic">${ic(I.pin, 16)}</span><span><small>Put it at</small><b>Gate 3 · ${x.bay}</b></span><em></em></div>
      <div><span class="p-ic">${ic(I.road, 16)}</span><span><small>For the road</small><b><code>${x.road}</code></b></span><em>${x.closes || ''}</em></div>
    </div>`;
  }
  function pickList(x, mode) {
    return `<ul class="w-list">${x.items.map((it, i) => {
      const [k, n, shelf, ex = {}] = it, g = GEAR[k], on = (S.pick[x.id] || [])[i];
      const out = ex.out && S.swap[x.id] !== 'yes', name = ex.out && S.swap[x.id] === 'yes' ? ex.swap : g[0];
      const note = out ? `<small class="warn">None left</small>` : ex.out ? `<small class="amber">Swapped · ${x.who.split(' ')[0]} said yes</small>` : ex.short ? `<small class="warn">Only ${n - ex.short} in stock · ${ex.short} short</small>` : ex.low ? `<small class="amber">${ex.low}</small>` : ex.heavy ? `<small class="pur">Book the driver after the OK</small>` : `<small>Shelf ${shelf}</small>`;
      const box = mode === 'pick' && out ? `<span class="w-cb lock">${ic(I.warn, 14)}</span>` : mode === 'pick' ? `<button class="w-cb ${on ? 'on' : ''}" data-pick="${i}" aria-label="Ready">${on ? ic(I.check, 18) : ''}</button>` : mode === 'wait' ? `<span class="w-cb lock">${ic(I.lock, 14)}</span>` : `<span class="w-cb on">${ic(I.check, 18)}</span>`;
      return `<li class="${on ? 'done' : ''}">${box}<span class="c-ic">${ic(I[g[1]], 18)}</span><span class="c-n">${name}${note}</span><b class="qty">× ${ex.short ? n - ex.short : n}${ex.short ? `<s>${n}</s>` : ''}</b></li>`;
    }).join('')}</ul>`;
  }

  function detail() {
    const x = o(S.sel);
    if (!x) return '<aside class="glass jd"></aside>';
    let body = '';
    if (x.state === 'late' || x.state === 'todo') {
      const sh = shortOf(x);
      body = `${facts(x)}
        <div class="g-h"><h4>Get it ready · ${picked(x)} of ${x.items.length}</h4><button class="lnk" data-act="all">All ready</button></div>
        ${pickList(x, 'pick')}
        ${sh ? (S.told[x.id]
          ? `<div class="okbox">${ic(I.check, 18)}<div><b>${x.who.split(' ')[0]} knows: ${sh[3].short} ${GEAR[sh[0]][0].toLowerCase()} short</b><span>He brings his own or takes it from the site.</span></div></div>`
          : `<div class="w-short">${ic(I.warn, 18)}<div><b>${sh[3].short} ${GEAR[sh[0]][0].toLowerCase()} short</b><span>Tell ${x.who.split(' ')[0]} before he comes, so he isn’t surprised at the gate.</span></div><button class="b-sec sm" data-act="tell">${ic(I.send, 14)}Tell ${x.who.split(' ')[0]}</button></div>`) : ''}
        ${outOf(x) ? (S.swap[x.id] === 'yes' ? '' : S.swap[x.id] === 'asked'
          ? `<div class="w-short amb">${ic(I.clock, 18)}<div><b>Waiting for ${x.who.split(' ')[0]}</b><span>He got: “No ${GEAR[outOf(x)[0]][0].toLowerCase()} left. Take a ${outOf(x)[3].swap.toLowerCase()} instead?”</span></div><button class="b-sec sm" data-act="swapyes">He said yes</button></div>`
          : `<div class="w-short">${ic(I.warn, 18)}<div><b>No ${GEAR[outOf(x)[0]][0].toLowerCase()} left</b><span>Offer what you have. ${x.who.split(' ')[0]} says yes with one tap.</span></div><button class="b-sec sm" data-act="swap">${ic(I.send, 14)}Offer a ${outOf(x)[3].swap.split(' (')[0].toLowerCase()}</button></div>`) : ''}
        <div class="d-a"><button class="b-pri big ${canReady(x) ? '' : 'off'}" data-act="ready">${ic(I.check, 17)}Ready for pickup</button></div>
        <p class="fine">${canReady(x) ? `${x.who} gets an alert: “Your gear waits at Gate 3, ${x.bay}.”` : picked(x) === x.items.length ? `Tell ${x.who.split(' ')[0]} what’s short first.` : outOf(x) && S.swap[x.id] !== 'yes' ? 'Offer a swap for what’s missing, then tick it.' : 'Tick each item when it’s on the cart.'} Approved by ${x.ok}.</p>`;
    } else if (x.state === 'wait') {
      body = `<div class="w-hold">${ic(I.lock, 18)}<div><b>Don’t prepare yet</b><span>Moran A. hasn’t said OK. You get an alert when she does. You see it now so you can plan.</span></div></div>
        ${facts(x)}<h4>What they asked for</h4>${pickList(x, 'wait')}`;
    } else if (x.state === 'gate') {
      body = `${facts(x)}<h4>On the cart · ${x.bay}</h4>${pickList(x, 'view')}
        <div class="d-a"><button class="b-pri big" data-act="picked">${ic(I.hand, 17)}${x.who.split(' ')[0]} picked it up</button></div>
        <p class="fine">Check his name at the gate. After this the gear is on his job until it comes back.</p>`;
    } else if (x.state === 'back') {
      const r = S.ret[x.id], miss = x.items.reduce((a, it, i) => a + Math.max(0, it[1] - r[i]), 0);
      body = `<div class="w-hold blue">${ic(I.back, 18)}<div><b>${x.since}</b><span>Count what comes back. Anything missing goes on the job, not on you.</span></div></div>
        <h4>Count it back</h4>
        <ul class="w-list rt">${x.items.map((it, i) => `<li><span class="c-ic">${ic(I[GEAR[it[0]][1]], 18)}</span><span class="c-n">${GEAR[it[0]][0]}<small>${r[i] < it[1] ? `<span class="warn">${it[1] - r[i]} missing</span>` : `Took ${it[1]}`}</small></span>
          <span class="stp sm"><button data-dec="${i}">${ic(I.minus, 14)}</button><b>${r[i]}</b><button data-inc="${i}">${ic(I.plus, 14)}</button></span><b class="qty">of ${it[1]}</b></li>`).join('')}</ul>
        <div class="d-a"><button class="b-pri big" data-act="returned">${ic(I.shelf, 17)}${miss ? `Back in stock · report ${miss} missing` : 'All back in stock'}</button></div>
        <p class="fine">${miss ? `Moran A. sees the missing items on job #${x.no}.` : 'Stock goes up now.'}</p>`;
    } else {
      body = `<div class="okbig">${ic(I.check, 34)}<h2>${S.msg[x.id] || 'Done'}</h2><p>${x.state === 'picked' ? `${x.who} has the gear. It comes back here when the job is done.` : x.miss ? `The shelves are up to date. ${x.miss} missing went to job #${x.no}; Moran A. sees it there.` : 'The shelves are up to date.'}</p><button class="lnk" data-act="undo">Undo</button></div>`;
    }
    return `<aside class="glass jd wd">${head(x)}${body}</aside>`;
  }

  function render() { root.innerHTML = `<div class="bg"></div>${topbar()}${list()}${detail()}`; }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-sel],[data-tab],[data-pick],[data-act],[data-inc],[data-dec]');
    if (!el) return;
    const d = el.dataset, x = o(S.sel);
    if (d.sel) S.sel = d.sel;
    else if (d.tab) { S.tab = d.tab; const f = TABS.find(t => t[0] === d.tab)[2], first = O.find(f); if (first) S.sel = first.id; }
    else if (d.pick) { const it = x.items[+d.pick]; if (it[3] && it[3].out && S.swap[x.id] !== 'yes') return; const a = S.pick[x.id] = S.pick[x.id] || []; a[+d.pick] = !a[+d.pick]; }
    else if (d.inc) S.ret[x.id][+d.inc] = Math.min(x.items[+d.inc][1], S.ret[x.id][+d.inc] + 1);
    else if (d.dec) S.ret[x.id][+d.dec] = Math.max(0, S.ret[x.id][+d.dec] - 1);
    else if (d.act === 'all') S.pick[x.id] = x.items.map(it => !(it[3] && it[3].out && S.swap[x.id] !== 'yes'));
    else if (d.act === 'tell') S.told[x.id] = true;
    else if (d.act === 'swap') S.swap[x.id] = 'asked';
    else if (d.act === 'swapyes') S.swap[x.id] = 'yes';
    else if (d.act === 'ready') { if (!canReady(x)) return; x.prev = x.state; x.state = 'gate'; x.since = 'Ready ' + S.now; x.left = ''; S.msg[x.id] = 'Ready'; S.tab = 'gate'; }
    else if (d.act === 'picked') { x.prev = x.state; x.state = 'picked'; x.since = 'Picked up ' + S.now; S.msg[x.id] = `Picked up by ${x.who}`; }
    else if (d.act === 'returned') { x.prev = x.state; const m = x.items.reduce((a, it, i) => a + Math.max(0, it[1] - S.ret[x.id][i]), 0); x.state = 'returned'; x.since = 'Back ' + S.now; S.msg[x.id] = 'Back in stock'; x.miss = m; }
    else if (d.act === 'undo') { if (x.prev) { x.state = x.prev; delete x.prev; S.tab = TABS.find(t => t[2](x))[0]; } }
    else return;
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
