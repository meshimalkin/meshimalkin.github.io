/* Bazan Operations Center: viewer lens on the phone (inside the portal app).
   Any employee, read only. One question: "What's closed, and can I drive there?"
   Phone 1: the roads list + a small map · Phone 2: the road you tapped, with what to do. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  const XS = [0, 10, 20, 30, 40, 50, 60], YS = [0, 10, 20, 30, 40];
  const NAMES = [['B114', 'B11A', 'B11B', 'B11C', 'B11D', 'B11E', 'B115'], ['B104', 'B10A', 'B103', 'B101', 'B10C', 'B10D', 'B105'], ['B94', 'B93', 'B92', 'B91', 'B913', 'B914', 'B95'], ['B84', 'B85', 'B83', 'B81', 'B813', 'B814', 'B86'], ['B74', 'B75', 'B73', 'B71', 'B713', 'B714', 'B76']];
  const node = n => { for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) if (NAMES[r][c] === n) return [XS[c], YS[r]]; };
  const WORKS = [
    { id: 'c1', st: 'closed', t: 'Pipe leak near T-204', road: ['B105', 'B95'], zone: 'CAOL', when: 'now', s: 'Closed until today 14:00', near: 'Next to tank T-204', who: 'Pipe team 2' },
    { id: 'c2', st: 'fixed', t: 'Street lights fixed', road: ['B103', 'B101'], zone: 'BAZAN', when: 'now', s: 'Open again since yesterday 17:20', near: 'Next to the FCC unit', who: 'Electric team' },
    { id: 'c4', st: 'planned', t: 'Tank cleaning prep', road: ['B11D', 'B11E'], zone: 'CAOL', when: 'today', s: 'Closes today 20:00–23:00', near: 'North fence, by the steam cracker', who: 'Tank crew' },
    { id: 'c5', st: 'closed', t: 'Gas smell near B84', road: ['B84', 'B85'], zone: 'Gadiv', when: 'now', s: 'Closed now · since 09:05 · emergency', near: 'West side, by the warehouse', who: 'Operations' },
    { id: 'c3', st: 'planned', t: 'Road resurfacing', road: ['B74', 'B75'], zone: 'Gadiv', when: 'week', s: 'Closes Wed 26/05 · all day', near: 'West side, by the warehouse', who: 'Contractor' }
  ];
  const LBL = { closed: 'Closed', planned: 'Coming up', fixed: 'Open again' };
  const DO = {
    closed: ['Do not drive through <code>{r}</code>.', 'Take another road and follow the signs on site.'],
    planned: ['You can drive here now.', 'At that time the road is closed. Plan another way.'],
    fixed: ['The road is open. Drive as usual.', 'Drive slowly: the crew may still be packing up.']
  };
  const M = window.BzMap, YOU = [15, 33];
  const S = { tab: 'map', vb: { cx: 13, cy: 28, w: 32 }, hint: true, moved: false, time: 'now', sel: 'c5', sub: false, open: false };
  // a road from the shared map that isn't in this list yet (e.g. tomorrow's closure)
  const pick = id => WORKS.find(x => x.id === id) || (r => r && { id, st: r.st, t: r.t, road: r.road, s: r.s, near: '', zone: '', who: r.who })(M.road(id));
  const vis = c => S.time === 'week' || (S.time === 'today' ? c.when !== 'week' : c.when === 'now');

  const I = {
    back: '<path d="M15 6l-6 6 6 6"/>', refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/>', chev: '<path d="M9 6l6 6-6 6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    closed: '<path d="M9.5 6h5l3 11h-11z"/><path d="M5 18h14"/><path d="M8.6 11.5h6.8"/>', planned: '<rect x="7" y="8" width="10" height="9" rx="1.5"/><path d="M7 11h10M10 6.5v3M14 6.5v3"/>', fixed: '<path d="M6.5 12.5l3.8 3.8L17.5 8.5"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const COL = { closed: '#F04E4E', planned: '#8E7CF6', fixed: '#FF8A3D' };

  function map(focus) {
    let vb = '-4 -5 68 50';
    if (focus) { const a = node(focus.road[0]), b = node(focus.road[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; vb = `${mx - 17} ${my - 9} 34 18`; }
    let s = `<svg class="pmap ${focus ? 'f' : ''}" viewBox="${vb}" preserveAspectRatio="xMidYMid ${focus ? 'slice' : 'meet'}"><rect x="-20" y="-20" width="110" height="90" fill="#F4F6FA"/>`;
    for (let c = 0; c < 6; c++) for (let r = 0; r < 4; r++) s += `<rect x="${XS[c] + 1.6}" y="${YS[r] + 1.6}" width="6.8" height="6.8" rx=".7" fill="#fff" stroke="#E1E5EE" stroke-width=".12"/>`;
    for (const y of YS) s += `<line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#DDE2EC" stroke-width="2.3"/><line x1="-1" y1="${y}" x2="61" y2="${y}" stroke="#fff" stroke-width="1.9"/>`;
    for (const x of XS) s += `<line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#DDE2EC" stroke-width="2.3"/><line x1="${x}" y1="-1" x2="${x}" y2="41" stroke="#fff" stroke-width="1.9"/>`;
    if (!focus) s += `<text x="18" y="-2.2" class="zl">BAZAN</text><text x="51" y="-2.2" class="zl">CAOL</text><text x="18" y="44" class="zl">GADIV</text>`;
    for (const c of WORKS.filter(vis)) {
      const a = node(c.road[0]), b = node(c.road[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, sel = focus && focus.id === c.id;
      if (c.st === 'closed') s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${COL.closed}" stroke-width="1.9" stroke-linecap="round"/>` + [a, b].map(p => `<circle cx="${p[0] + (b[0] - a[0]) * (p === a ? .14 : -.14)}" cy="${p[1] + (b[1] - a[1]) * (p === a ? .14 : -.14)}" r=".55" fill="#FF5A1F" stroke="#fff" stroke-width=".2"/>`).join('');
      if (c.st === 'planned') s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${COL.planned}" stroke-width="1.4" stroke-dasharray="1 .7"/>`;
      if (c.st === 'fixed' && sel) s += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${COL.fixed}" stroke-width="1.9" opacity=".3"/>`;
      const r = focus ? 1.5 : 2.1;
      s += `<g transform="translate(${mx} ${my - (focus ? 2.4 : 3.2)})"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" rx="${r * .35}" fill="${COL[c.st]}"/><g transform="translate(${-r * .72} ${-r * .72}) scale(${r * .06})" stroke="#fff" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${I[c.st]}</g></g>`;
    }
    if (focus) { const a = node(focus.road[0]), b = node(focus.road[1]); s += `<text x="${a[0]}" y="${a[1] + (a[0] === b[0] ? 0 : 3.2)}" dx="${a[0] === b[0] ? 1.6 : 0}" class="mn">${focus.road[0]}</text><text x="${b[0]}" y="${b[1] + 3.2}" dx="${a[0] === b[0] ? 1.6 : 0}" class="mn">${focus.road[1]}</text>`; }
    return s + '</svg>';
  }
  const status = () => `<div class="sb"><b>9:42</b><span class="isl"></span><span class="sig"><i></i><i></i><i></i><i></i></span></div>`;
  const tabBar = () => M.tabBar([['map', 'Map', 'map'], ['list', 'List', 'list']], S.tab);
  function phoneList() {
    const L = WORKS.filter(vis), n = st => L.filter(c => c.st === st).length;
    if (S.tab === 'map') return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Plant roads · live</b><span class="av pv-av">NL</span></div>
      ${M.tab({ lens: 'viewer', sel: S.sel, you: YOU }, S)}${tabBar()}</div></div>`;
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.menu, 20)}<b>Employee portal</b><span class="av pv-av">NL</span></div>
      <div class="ph-b">
        <h2>Plant roads</h2>
        <p class="ph-upd"><i></i>Live · updated 09:42 <button>${ic(I.refresh, 14)}</button></p>
        <div class="seg">${[['now', 'Now'], ['today', 'Today'], ['week', 'This week']].map(([v, l]) => `<button class="${S.time === v ? 'on' : ''}" data-time="${v}">${l}</button>`).join('')}</div>
        <div class="cnt"><span class="${n('closed') ? '' : 'mute'}"><b>${n('closed')}</b>Closed</span><span class="${n('planned') ? '' : 'mute'}"><b>${n('planned')}</b>Coming up</span><span class="${n('fixed') ? '' : 'mute'}"><b>${n('fixed')}</b>Open again</span></div>
        <div class="cards">${L.map(c => `<button class="pc ${S.sel === c.id ? 'sel' : ''}" data-id="${c.id}"><span class="pc-i k-${c.st}">${ic(I[c.st], 16)}</span><span class="pc-t"><b>${c.t}</b><span><code>${c.road[0]} → ${c.road[1]}</code> · ${c.s}</span></span>${ic(I.chev, 16)}</button>`).join('')}</div>
      </div>
      <button class="ph-sub ${S.sub ? 'on' : ''}" data-act="sub">${ic(S.sub ? I.check : I.bell, 18)}${S.sub ? 'You get a message when a road closes' : 'Tell me when a road closes'}</button>
      ${tabBar()}
    </div></div>`;
  }
  function phoneDetail() {
    if (S.sel === 'gate') return `<div class="phone"><div class="scr">${status()}<div class="ph-top">${ic(I.back, 20)}<b>Plant roads</b><span></span></div>
      <div class="ph-b"><span class="tagp k-planned" style="background:#3461FF">Gate 3</span><h2>Gear pickup</h2><p class="when">${ic(I.clock, 15)}Open 06:00–18:00</p>
      <div class="do k-planned"><b>What to do</b><ul><li>This is where work crews pick up gear.</li><li>Nothing to do here if you’re just driving.</li></ul></div></div></div></div>`;
    const c = pick(S.sel);
    const d = DO[c.st].map(x => x.replace('{r}', `${c.road[0]} → ${c.road[1]}`));
    return `<div class="phone"><div class="scr">${status()}
      <div class="ph-top">${ic(I.back, 20)}<b>Plant roads</b><span></span></div>
      <div class="ph-b">
        <span class="tagp k-${c.st}">${LBL[c.st]}</span>
        <h2>${c.t}</h2>
        <p class="when">${ic(I.clock, 15)}${c.s}</p>
        <div class="mapw big">${map(c)}</div>
        <div class="do k-${c.st}"><b>What to do</b><ul>${d.map(x => `<li>${x}</li>`).join('')}</ul></div>
        <dl>${c.near ? `<dt>${ic(I.pin, 15)}Where</dt><dd>${c.near} · ${c.zone}</dd>` : ''}<dt>${ic(I.team, 15)}Who is there</dt><dd>${c.who}</dd></dl>
      </div>
      ${c.st === 'fixed' ? '' : `<button class="ph-sub ${S.open ? 'on' : ''}" data-act="open">${ic(S.open ? I.check : I.bell, 18)}${S.open ? 'We tell you when it opens' : (c.st === 'closed' ? 'Tell me when it opens' : 'Remind me before it closes')}</button>`}
    </div></div>`;
  }
  function render() {
    root.innerHTML = `<div class="bg"></div>
      <section class="cap">
        <span class="lens">${ic(I.eye, 15)}Viewer lens · phone</span>
        <h1>Can I drive there?</h1>
        <p>Any employee, no permissions. Opens “Plant roads” in the portal app on the way to work.</p>
        <ul><li><b>Map first.</b> Drag, zoom, tap a road: what’s closed and how to drive around.</li><li><b>Read only.</b> No requests, no tasks, nothing personal.</li><li><b>Same map, same colours</b> as the desktop and the work owner.</li><li><b>Says what to do</b> in one or two plain lines.</li><li><b>Messages on demand:</b> when a road closes in your area, or when it opens.</li></ul>
        <a class="dk" href="index.html#viewer">See the desktop portal view ${ic(I.chev, 14)}</a>
      </section>
      <div class="ph-row">${phoneList()}${phoneDetail()}</div>`;
    M.wire(root, S, id => { S.sel = id; S.open = false; render(); });
  }
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-id],[data-time],[data-act],[data-tab]');
    if (!el) return;
    if (el.dataset.tab) S.tab = el.dataset.tab;
    else if (M.act(el.dataset.act, S, YOU)) { /* map buttons */ }
    else if (el.dataset.id) { S.sel = el.dataset.id; S.open = false; }
    else if (el.dataset.time) { S.time = el.dataset.time; const c = WORKS.find(x => x.id === S.sel); if (!c || !vis(c)) S.sel = 'c1'; }
    else if (el.dataset.act === 'sub') S.sub = !S.sub;
    else if (el.dataset.act === 'open') S.open = !S.open;
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
