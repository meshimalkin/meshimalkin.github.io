/* Bazan Operations Center: warehouse on the phone (Eli, walking the shelves).
   One question: "What do I take from which shelf?"
   The counter computer stays the place for orders, the gate and counting back.
   The phone only carries the pick list to the shelves: sorted by shelf, tap to tick, short or out of stock handled right there. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  // same orders as warehouse.html (#2428 late, #2429 half picked, #2433 and #2435 wait for the manager)
  const O = [
    { id: 'w1', no: '2428', t: 'Fence fix at north gate', who: 'Shimon K.', by: '09:30', late: true, bay: 'Bay 1',
      items: [['A-01', 'Road barrier', 4], ['A-02', 'Traffic cone', 6], ['A-04', '“Road closed” sign', 1], ['C-02', 'Work light', 2, { short: 1 }]] },
    { id: 'w2', no: '2429', t: 'Steam trap change', who: 'Ronen S.', by: '12:30', bay: 'Bay 2',
      items: [['A-01', 'Road barrier', 2], ['A-02', 'Traffic cone', 8], ['A-04', '“Road closed” sign', 2], ['B-01', 'Gas detector', 1, { out: 'Single-gas detector (H₂S)' }], ['D-03', 'Pipe wrench set', 1]] }
  ];
  const WAIT = [['2433', 'Crane lift at aromatics unit', 'Tomorrow 05:30'], ['2435', 'Scaffolding at control room', 'Sun 07:30']];

  const M = window.BzMap, YOU = [37, 31.5];
  const S = { tab: 'pick', road: 'gate', vb: { cx: 30, cy: 27, w: 30 }, hint: true, moved: false, sel: 'w2', got: { w1: [], w2: [0, 1, 2] }, ask: {}, ready: {} };
  const ord = () => O.find(x => x.id === S.sel);
  const key = (o, i) => o.id + i;
  const isGot = (o, i) => S.got[o.id].includes(i);
  const doneCount = o => o.items.filter((_, i) => isGot(o, i)).length;

  const I = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', back: '<path d="M15 6l-6 6 6 6"/>', chev: '<path d="M9 6l6 6-6 6"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    shelf: '<path d="M4 3v18M20 3v18M4 8h16M4 14h16M4 20h16"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const status = () => `<div class="sb"><b>9:42</b><span class="isl"></span><span class="sig"><i></i><i></i><i></i><i></i></span></div>`;

  const tabBar = () => M.tabBar([['pick', 'Pick list', 'pick', O.filter(o => !S.ready[o.id]).length || ''], ['map', 'Map', 'map']], S.tab);
  function roadBody() {
    if (S.road === 'gate') return `<span class="tagp k-gear">You are here</span><h2>Gate 3 · Warehouse</h2><p class="when">${ic(I.clock, 15)}Open 06:00–18:00</p>
      <div class="mp-why"><b>Pickups today</b>Shimon K. · Bay 1 (late) · Ronen S. · Bay 2 by 12:30</div>`;
    const r = M.road(S.road), tag = r.em ? ['closed', 'Emergency · closed'] : M.TAG[r.st];
    return `<span class="tagp k-${tag[0]}">${tag[1]}</span><h2>${r.t}</h2><p class="when">${ic(I.clock, 15)}${r.s}</p>
      <div class="mp-why"><b>How to drive</b>${r.go}</div>`;
  }

  function phoneList() {
    const open = O.filter(o => !S.ready[o.id]);
    if (S.tab === 'map') return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Plant roads · live</b><span class="av">EM</span></div>
      ${M.tab({ lens: 'warehouse', sel: S.road, you: YOU }, S)}${tabBar()}</div></div>`;
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Gate 3 · Warehouse</b><span class="av">EM</span></div>
      <div class="ph-b">
        <h2>Hi Eli</h2>
        <p class="op-sub">${open.length ? `${open.length} order${open.length > 1 ? 's' : ''} to prepare` : 'All orders are ready.'}</p>
        <div class="op-cards">${open.map(o => `<button class="op-card tone-${o.late ? 'problem' : 'wh'} ${S.sel === o.id ? 'sel' : ''}" data-sel="${o.id}">
          <span class="op-ic">${ic(o.late ? I.clock : I.box, 20)}</span>
          <span class="op-t"><b>${o.t}</b><span>${o.who} · ${o.bay}</span><em>${ic(I.clock, 13)}${o.late ? `Ready by ${o.by} · late` : `Ready by ${o.by}`} · ${doneCount(o)} of ${o.items.length}</em></span>${ic(I.chev, 16)}</button>`).join('')}
          ${Object.keys(S.ready).length ? `<p class="op-done">${ic(I.check, 14)}${Object.keys(S.ready).length} ready for pickup</p>` : ''}
        </div>
        <h4>Don’t prepare yet · waiting for OK</h4>
        <div class="mp-desk">${WAIT.map(([n, t, w]) => `<div class="mp-row"><span><b>${t}</b><small>#${n} · ${w}</small></span>${ic(I.lock, 16)}</div>`).join('')}</div>
      </div>${tabBar()}
    </div></div>`;
  }

  function row(o, it, i) {
    const [shelf, name, qty, x = {}] = it, got = isGot(o, i), k = key(o, i);
    let note = '';
    if (x.short && !got) note = S.ask[k] ? `<span class="wp-n ok">${o.who.split(' ')[0]} knows: ${x.short} short</span>` : `<span class="wp-n">Only ${qty - x.short} on the shelf</span><button class="wp-a" data-ask="${i}">Tell ${o.who.split(' ')[0]}</button>`;
    if (x.out && !got) note = S.ask[k] === 'yes' ? '' : S.ask[k] ? `<span class="wp-n wait">Asked ${o.who.split(' ')[0]} about the swap</span><button class="wp-a" data-yes="${i}">He said yes (demo)</button>` : `<span class="wp-n">Out of stock</span><button class="wp-a" data-ask="${i}">Offer a swap</button>`;
    const label = x.out && S.ask[k] === 'yes' ? x.out : name;
    const can = !(x.out && S.ask[k] !== 'yes') && !(x.short && !S.ask[k]);
    return `<li class="wp-r ${got ? 'got' : ''} ${note ? 'has-n' : ''}">
      <code>${shelf}</code><span class="wp-t"><b>${label}</b>${note ? `<span class="wp-nr">${note}</span>` : ''}</span>
      <span class="wp-q">× ${x.short && S.ask[k] ? qty - x.short : qty}</span>
      <button class="wp-x ${can ? '' : 'off'}" data-got="${i}" aria-label="Picked">${got ? ic(I.check, 22) : ''}</button></li>`;
  }

  function body() {
    const o = ord();
    if (S.ready[o.id]) return `<div class="op-ok"><h3>${o.who.split(' ')[0]} knows it’s ready</h3><p>${o.bay}, Gate 3.</p><button class="op-lnk" data-act="next">${O.some(x => !S.ready[x.id]) ? 'Next order' : 'Back to the list'}</button></div>`;
    const n = doneCount(o);
    return `<h2>${o.t}</h2><p class="when">${ic(I.clock, 15)}Ready by ${o.by}${o.late ? ' · <b class="wp-late">late</b>' : ''} · ${o.bay}</p>
      <div class="wp-pr"><i style="width:${n / o.items.length * 100}%"></i></div><p class="wp-c">${n} of ${o.items.length} picked · by shelf, A to D</p>
      <ul class="wp-l">${o.items.map((it, i) => row(o, it, i)).join('')}</ul>`;
  }
  function foot() {
    const o = ord();
    if (S.ready[o.id]) return '';
    const all = doneCount(o) === o.items.length;
    return `<div class="op-foot"><button class="ph-sub wh ${all ? '' : 'off'}" data-act="ready">${ic(I.bell, 18)}Ready for pickup · tell ${o.who.split(' ')[0]}</button></div>`;
  }
  function phoneDetail() {
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top"><button class="op-bk" data-act="back">${ic(I.back, 20)}</button><b>${S.tab === 'map' ? (S.road === 'gate' ? 'Gate 3' : 'Road') : `#${ord().no}`}</b><span></span></div>
      <div class="ph-b">${S.tab === 'map' ? roadBody() : body()}</div>${S.tab === 'map' ? '' : foot()}
    </div></div>`;
  }

  function render() {
    root.innerHTML = `<div class="bg"></div>
      <section class="cap">
        <span class="lens">${ic(I.shelf, 15)}Warehouse · phone</span>
        <h1>The list walks with him.</h1>
        <p>Eli works at the counter computer. But picking happens at the shelves, so only the pick list goes on his phone.</p>
        <ul><li><b>Sorted by shelf.</b> One walk, A to D.</li>
          <li><b>Tap to tick.</b> Big rows, made for gloves.</li>
          <li><b>Short or out of stock?</b> Tell the work owner, or offer a swap, from the shelf.</li>
          <li><b>The same live map.</b> When a crew calls, he sees which roads are closed.</li>
          <li><b>Everything else stays at the counter.</b> The gate and counting back.</li></ul>
        <a class="dk" href="warehouse.html">See Orders on desktop ${ic(I.chev, 14)}</a>
      </section>
      <div class="ph-row">${phoneList()}${phoneDetail()}</div>`;
    M.wire(root, S, id => { S.road = id; render(); });
  }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-sel],[data-act],[data-got],[data-ask],[data-yes],[data-tab]');
    if (!el) return;
    const d = el.dataset, o = ord();
    if (d.sel) S.sel = d.sel;
    else if (d.tab) S.tab = d.tab;
    else if (M.act(d.act, S, YOU)) { /* map buttons */ }
    else if (d.got !== undefined) { if (el.classList.contains('off')) return; const i = +d.got, g = S.got[o.id]; g.includes(i) ? g.splice(g.indexOf(i), 1) : g.push(i); }
    else if (d.ask !== undefined) S.ask[key(o, +d.ask)] = true;
    else if (d.yes !== undefined) { S.ask[key(o, +d.yes)] = 'yes'; }
    else switch (d.act) {
      case 'ready': if (doneCount(o) !== o.items.length) return; S.ready[o.id] = true; break;
      case 'back': case 'next': { const n = O.find(x => !S.ready[x.id]); if (n) S.sel = n.id; break; }
      default: return;
    }
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  if (location.hash === '#map') S.tab = 'map';
  fit(); render();
})();
