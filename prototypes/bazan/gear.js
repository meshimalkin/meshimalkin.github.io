/* Bazan Operations Center: "Gear" (work owner lens). Step 3 of "Ask to close a road".
   Based on Meshi's newer equipment screen (search, item table, quantity, priority, selected list, skip, review),
   made simpler for field workers:
   - a ready "road closure kit" (one tap) instead of picking the same 4 items every time
   - big categories instead of advanced search · +/- buttons instead of typing · stock shown on every item
   - one "needed by" time for the whole order instead of a priority per item
   - heavy machines are locked: they need a manager (David's permissions)
   - "Same as last time" replaces the "previous orders" tab
   Left: find gear · right: your list, where and when to pick it up, send. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  const CATS = [
    { id: 'road', l: 'Road and signs' }, { id: 'safe', l: 'Safety' }, { id: 'tool', l: 'Tools' }, { id: 'light', l: 'Light' }, { id: 'lift', l: 'Lifting' }
  ];
  const ITEMS = [
    { id: 'bar', cat: 'road', n: 'Road barrier', d: 'Plastic, 2 m, red and white', stock: 24, ic: 'barrier' },
    { id: 'cone', cat: 'road', n: 'Traffic cone', d: '75 cm, with reflector', stock: 120, ic: 'cone' },
    { id: 'sign', cat: 'road', n: '“Road closed” sign', d: 'On a stand', stock: 14, ic: 'sign' },
    { id: 'flash', cat: 'road', n: 'Flashing light', d: 'Battery, for barriers', stock: 9, ic: 'flash' },
    { id: 'gas', cat: 'safe', n: 'Gas detector', d: '4-gas, charged', stock: 2, ic: 'gas' },
    { id: 'harn', cat: 'safe', n: 'Fall harness', d: 'Full body, size M–XL', stock: 10, ic: 'harness' },
    { id: 'ext', cat: 'safe', n: 'Fire extinguisher', d: 'Powder, 6 kg', stock: 18, ic: 'ext' },
    { id: 'wrench', cat: 'tool', n: 'Pipe wrench set', d: '3 sizes', stock: 6, ic: 'wrench' },
    { id: 'torque', cat: 'tool', n: 'Torque wrench', d: '40–200 Nm', stock: 4, ic: 'wrench' },
    { id: 'spread', cat: 'tool', n: 'Flange spreader', d: 'Hydraulic', stock: 3, ic: 'wrench' },
    { id: 'lamp', cat: 'light', n: 'Work light', d: 'LED, on a stand', stock: 12, ic: 'lamp' },
    { id: 'tower', cat: 'light', n: 'Light tower', d: 'Diesel, 4 lamps', stock: 2, ic: 'tower', lock: true },
    { id: 'hoist', cat: 'lift', n: 'Chain hoist', d: '2 tons', stock: 5, ic: 'hoist' },
    { id: 'crane', cat: 'lift', n: 'Mobile crane', d: 'With driver', stock: 1, ic: 'crane', lock: true },
    { id: 'fork', cat: 'lift', n: 'Forklift', d: 'With driver', stock: 2, ic: 'crane', lock: true }
  ];
  const KIT = { bar: 2, cone: 8, sign: 2, flash: 2 };   // one road, two ends
  const LAST = { title: '#2406 Pipe leak near T-204', when: 'Mon 20/05', list: { bar: 2, cone: 8, sign: 2, gas: 1, wrench: 1, lamp: 2 } };

  const q = new URLSearchParams(location.search);
  const SHOP = q.get('step') === '3';   // gear.html?step=3 = step 3 of "Ask to close a road"; gear.html = "Your gear" (where my gear is now)
  const ss = k => { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const REQ = ss('bz-req') || { a: 'B10C', b: 'B10D', date: 'Thu 23/05' };
  const S = { cat: q.get('cat') || 'road', tab: 'all', cart: Object.assign({}, KIT, { gas: 1 }), kit: true, sent: false, ask: {} };
  const count = () => Object.values(S.cart).reduce((a, b) => a + b, 0);
  const lines = () => Object.keys(S.cart).filter(k => S.cart[k] > 0);

  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', jobs: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>', redo: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/>', kit: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18M11 12v2h2v-2"/>',
    // gear glyphs
    barrier: '<path d="M3 9h18v5H3z"/><path d="M7 9l-3 5M12 9l-3 5M17 9l-3 5M21 9l-3 5"/><path d="M5 14v6M19 14v6"/>',
    cone: '<path d="M9.5 4h5l3.5 14h-12z"/><path d="M4 20h16"/><path d="M8.3 10h7.4M7.4 14h9.2"/>',
    sign: '<rect x="4" y="3" width="16" height="11" rx="1.5"/><path d="M8 8.5h8"/><path d="M8 14l-2 7M16 14l2 7"/>',
    flash: '<path d="M8 21h8M9 21v-4h6v4"/><path d="M8 17a4 4 0 1 1 8 0z"/><path d="M12 3v2M5 6l1.5 1.5M19 6l-1.5 1.5"/>',
    gas: '<rect x="7" y="3" width="10" height="18" rx="2"/><rect x="9" y="6" width="6" height="5" rx="1"/><path d="M10 15h4M10 18h4"/>',
    harness: '<circle cx="12" cy="4.5" r="2"/><path d="M8 8l4 4 4-4M8 8v12M16 8v12M8 14h8"/>',
    ext: '<rect x="8" y="7" width="8" height="14" rx="3"/><path d="M12 7V4h3M10 4h2"/>',
    wrench: '<path d="M14.5 6.5a3.5 3.5 0 0 0 4 4L19 11l-7.5 7.5-2.5-2.5L16.5 8.5z"/><path d="M5 19l4-4"/>',
    lamp: '<path d="M8 4h8l-1 6H9z"/><path d="M12 10v8M8 21h8M12 18l-3 3M12 18l3 3"/>',
    tower: '<path d="M7 3h10v4H7z"/><path d="M12 7v10M8 21l4-4 4 4"/>', hoist: '<path d="M5 3h14"/><path d="M12 3v4"/><circle cx="12" cy="9" r="2"/><path d="M12 11v5M10 18a2 2 0 1 0 4 0v-2"/>',
    crane: '<path d="M4 21h8M6 21V5l12 3M6 5l4 4"/><path d="M18 8v6"/><path d="M16 16h4"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const item = id => ITEMS.find(x => x.id === id);

  function topbar() {
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html">${ic(I.map)}<span>Map</span></a><a href="jobs.html">${ic(I.jobs)}<span>My jobs</span><em class="work">3</em></a><a class="on">${ic(I.box)}<span>Gear</span></a><a href="alerts.html">${ic(I.bell)}<span>Alerts</span><em>2</em></a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av">DI</span><span class="u-t"><b>David Israeli</b><span>Work owner · CAOL</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }
  // where you are in "Ask to close a road"
  function steps() {
    const st = ['The road', 'When and why', 'Gear', 'Check and send'];
    const hr = ['request.html?step=1', 'request.html?step=2', 'gear.html?step=3', 'request.html?step=4'];
    return `<div class="glass flow"><span class="f-t">Ask to close a road · <code>${REQ.a && REQ.b ? REQ.a + ' → ' + REQ.b : 'no road yet'}</code> · ${REQ.date || ''}</span>
      <ol>${st.map((s, i) => `<li class="${i < 2 ? 'done' : i === 2 ? 'now' : ''}"><a href="${hr[i]}"><i>${i < 2 ? ic(I.check, 12) : i + 1}</i>${s}</a></li>`).join('')}</ol></div>`;
  }
  function stepper(id) {
    const n = S.cart[id] || 0, it = item(id);
    if (it.lock) return S.ask[id] ? `<span class="asked">${ic(I.check, 14)}Asked Moran</span>` : `<button class="ask" data-ask="${id}">${ic(I.lock, 14)}Ask manager</button>`;
    if (!n) return `<button class="add" data-inc="${id}">${ic(I.plus, 16)}Add</button>`;
    return `<span class="stp"><button data-dec="${id}" aria-label="Less">${ic(I.minus, 16)}</button><b>${n}</b><button data-inc="${id}" aria-label="More">${ic(I.plus, 16)}</button></span>`;
  }
  function finder() {
    const list = S.tab === 'last'
      ? `<div class="last glass-in"><div><b>${LAST.title}</b><span>${LAST.when} · ${Object.keys(LAST.list).length} kinds · ${Object.values(LAST.list).reduce((a, b) => a + b, 0)} items</span>
          <p>${Object.entries(LAST.list).map(([k, v]) => `${item(k).n} × ${v}`).join(' · ')}</p></div><button class="b-pri" data-act="reuse">${ic(I.redo, 16)}Use this list</button></div>`
      : ITEMS.filter(x => x.cat === S.cat).map(x => `<div class="gi ${S.cart[x.id] ? 'in' : ''} ${x.lock ? 'locked' : ''}">
          <span class="g-ic">${ic(I[x.ic], 26)}</span>
          <div class="g-t"><b>${x.n}</b><span>${x.d}</span></div>
          <span class="g-s ${x.stock <= 2 ? 'low' : ''}">${x.lock ? 'Needs a manager' : x.stock <= 2 ? `Only ${x.stock} left` : `${x.stock} in stock`}</span>
          ${stepper(x.id)}
        </div>`).join('');
    return `<main class="glass finder">
      <div class="h-row"><div><h1>What gear do you need?</h1><p>The warehouse gets it ready for you at Gate 3.</p></div></div>
      <div class="kit ${S.kit ? 'on' : ''}">
        <span class="k-ic">${ic(I.kit, 26)}</span>
        <div><b>Road closure kit</b><span>2 barriers · 8 cones · 2 “Road closed” signs · 2 flashing lights. Enough for one road, both ends.</span></div>
        ${S.kit ? `<span class="k-ok">${ic(I.check, 15)}Added</span>` : `<button class="b-pri" data-act="kit">${ic(I.plus, 16)}Add the kit</button>`}
      </div>
      <div class="bar-f">
        <div class="tabs"><button data-tab="all" class="${S.tab === 'all' ? 'on' : ''}">All gear</button><button data-tab="last" class="${S.tab === 'last' ? 'on' : ''}">Same as last time</button></div>
        <div class="srch">${ic(I.search, 16)}<span>Search gear</span></div>
      </div>
      ${S.tab === 'all' ? `<div class="cats">${CATS.map(c => `<button class="chip ${S.cat === c.id ? 'on' : ''}" data-cat="${c.id}">${c.l}</button>`).join('')}</div>` : ''}
      <div class="items">${list}</div>
    </main>`;
  }
  function cart() {
    if (S.sent) return `<aside class="glass cart"><div class="okbig">${ic(I.check, 34)}<h2>Request sent</h2><p>Moran A. checks it now. You get an alert when she answers. When the gear is ready, it waits for you at Gate 3.</p>
      <a class="b-pri big" href="jobs.html">See it in My jobs</a></div></aside>`;
    const L = lines();
    return `<aside class="glass cart">
      <div class="c-h"><h3>Your list</h3><span>${count()} items</span></div>
      <ul class="cl">${L.map(id => `<li><span class="c-ic">${ic(I[item(id).ic], 18)}</span><span class="c-n">${item(id).n}</span>
          <span class="stp sm"><button data-dec="${id}">${ic(I.minus, 14)}</button><b>${S.cart[id]}</b><button data-inc="${id}">${ic(I.plus, 14)}</button></span>
          <button class="rm" data-rm="${id}" aria-label="Remove">${ic(I.x, 14)}</button></li>`).join('')}
        ${Object.keys(S.ask).length ? Object.keys(S.ask).map(id => `<li class="wait"><span class="c-ic">${ic(I.lock, 16)}</span><span class="c-n">${item(id).n}<small>Waiting for Moran A.</small></span></li>`).join('') : ''}
        ${L.length ? '' : '<li class="empty">Nothing yet. Add the kit or pick gear on the left.</li>'}</ul>
      <div class="pick">
        <div><span class="p-ic">${ic(I.pin, 16)}</span><span><small>Pick up at</small><b>Gate 3 · warehouse</b></span></div>
        <div><span class="p-ic">${ic(I.clock, 16)}</span><span><small>Ready by</small><b>Wed 22/05 · 16:00</b></span><button class="lnk">Change</button></div>
      </div>
      <div class="d-a"><button class="b-pri big ${L.length ? '' : 'off'}" data-act="send">${ic(I.send, 17)}Next: check and send</button>
        <button class="b-sec" data-act="skip">I don't need gear</button></div>
      <p class="fine">After you send, your manager checks the request. Nothing is taken from the warehouse until she says OK.</p>
    </aside>`;
  }
  // "Your gear": the nav place. Where each order is now, and the one thing to do with it.
  function status() {
    const sent = ss('bz-sent');
    const row = (icn, t, sub, st, cls, a) => `<div class="go-r"><span class="g-ic ${cls}">${ic(I[icn], 24)}</span><div class="g-t"><b>${t}</b><span>${sub}</span></div><span class="go-st ${cls}">${st}</span>${a}</div>`;
    const G = [
      ['Ready at Gate 3', [row('pin', '#2431 Valve swap at polymer silos', '2 barriers · 8 cones · 2 signs · 2 flashing lights · Bay 3', 'Pick up before tomorrow 07:00', 'gn', '<a class="b-pri sm" href="jobs.html?job=j3">Open job</a>')]],
      ['On site · bring it back after the job', [row('barrier', '#2406 Pipe leak near T-204', '6 items · on site since 07:10', 'Back to Gate 3 after the job', 'or', '<a class="b-sec sm" href="jobs.html?job=j1">Open job</a>')]],
      ['Waiting for the manager’s OK', sent ? [row('clock', `#2443 ${sent.job || 'New road'} · ${sent.a} → ${sent.b}`, `${(sent.gear && sent.gear.count) || 0} items · ready by Wed 22/05 16:00`, 'Nothing taken yet', 'gy', '<span class="go-w">Moran A. checks it</span>')] : []],
      ['Back in stock', [row('check', '#2371 Drain cover replaced', 'All 9 items back · counted by Eli M.', 'Returned 14/05', 'dn', '')]]
    ];
    return `<main class="glass finder go">
      <div class="h-row"><div><h1>Your gear</h1><p>Gear for your jobs, and where it is now.</p></div><a class="b-pri big-l" href="request.html">${ic(I.plus, 16)}Order gear for a new road</a></div>
      <div class="go-l">${G.map(([h, rs]) => `<h4>${h}</h4>${rs.length ? rs.join('') : '<p class="go-none">Nothing waits for an OK now.</p>'}`).join('')}</div>
    </main>
    <aside class="glass cart go-side">
      <div class="c-h"><h3>Gate 3 · warehouse</h3></div>
      <div class="pick">
        <div><span class="p-ic">${ic(I.clock, 16)}</span><span><small>Open</small><b>Sun–Thu · 06:00–18:00</b></span><span></span></div>
        <div><span class="p-ic">${ic(I.pin, 16)}</span><span><small>Ask for</small><b>Eli Mizrahi · ext. 3310</b></span><span></span></div>
      </div>
      <h4 class="go-h">How it works</h4>
      <ol class="go-how"><li><b>You ask</b> for gear in step 3 of “Ask to close a road”.</li><li><b>Moran says OK.</b> Nothing leaves the warehouse before that.</li><li><b>Eli gets it ready</b> at Gate 3. You get an alert with the bay.</li><li><b>After the job</b> bring it back. Eli counts it. Missing items go on the job.</li></ol>
      <p class="fine">Heavy machines (crane, forklift, light tower) always need your manager.</p>
    </aside>`;
  }
  function render() { root.innerHTML = SHOP ? `<div class="bg"></div>${topbar()}${steps()}${finder()}${cart()}` : `<div class="bg"></div>${topbar()}${status()}`; }
  const toReq = () => {
    sessionStorage.setItem('bz-gear', JSON.stringify({ count: count(), kinds: lines().length, list: [S.kit ? 'Road closure kit' : null, ...lines().filter(k => !(S.kit && KIT[k])).map(k => item(k).n)].filter(Boolean).join(' + ') || 'No gear', ask: Object.keys(S.ask).map(k => item(k).n) }));
    location.href = 'request.html?step=4';
  };

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-inc],[data-dec],[data-rm],[data-cat],[data-tab],[data-act],[data-ask]');
    if (!el) return;
    const d = el.dataset;
    if (d.inc) S.cart[d.inc] = (S.cart[d.inc] || 0) + 1;
    else if (d.dec) { S.cart[d.dec] = Math.max(0, (S.cart[d.dec] || 0) - 1); if (!S.cart[d.dec]) delete S.cart[d.dec]; }
    else if (d.rm) delete S.cart[d.rm];
    else if (d.cat) S.cat = d.cat;
    else if (d.tab) S.tab = d.tab;
    else if (d.ask) S.ask[d.ask] = true;
    else if (d.act === 'kit') { for (const [k, v] of Object.entries(KIT)) S.cart[k] = Math.max(S.cart[k] || 0, v); S.kit = true; }
    else if (d.act === 'reuse') { S.cart = Object.assign({}, LAST.list); S.kit = true; S.tab = 'all'; }
    else if (d.act === 'send') { if (!lines().length) return; return toReq(); }
    else if (d.act === 'skip') { S.cart = {}; S.kit = false; S.ask = {}; return toReq(); }
    else return;
    if (!Object.keys(KIT).every(k => (S.cart[k] || 0) >= KIT[k])) S.kit = false;
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
