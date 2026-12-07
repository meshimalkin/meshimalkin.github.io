/* Bazan Operations Center: "Alerts" (work owner lens).
   Alerts = things that HAPPENED. My jobs = things YOU must do. Each alert says it in one line and has one way to act.
   Left: the feed (Today / Yesterday, unread first in each day) · right: what you get and how, so the noise stays low.
   Copy rule: plain, short instructions. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');

  // kind → icon + colour · go → where the button takes you
  const A = [
    { id: 'a1', day: 'Today', time: '09:30', kind: 'road', unread: true, t: 'A road in CAOL closes tonight', d: 'Tank cleaning prep · <code>B11D → B11E</code> · 20:00–23:00', b: 'See on the map', go: 'index.html?sel=c4' },
    { id: 'a2', day: 'Today', time: '08:15', kind: 'back', unread: true, t: 'Moran A. sent back #2419', d: '“Add a lighting plan for the road, then send it again.”', b: 'Fix it', go: 'jobs.html?job=j2' },
    { id: 'a3', day: 'Today', time: '07:58', kind: 'gear', t: 'Your gear for tomorrow is ready', d: '4 items at Gate 3 · for #2431 Valve swap', b: 'See list', go: 'jobs.html?job=j3' },
    { id: 'a4', day: 'Today', time: '06:10', kind: 'closed', t: 'Your road is closed now', d: 'Pipe leak near T-204 · <code>B105 → B95</code> · until 14:00', b: 'See on the map', go: 'index.html?sel=c1' },
    { id: 'a5', day: 'Today', time: '06:02', kind: 'ok', t: 'Moran A. approved #2406', d: 'You can close the road and start the job.', b: 'Open job', go: 'jobs.html?job=j1' },
    { id: 'a6', day: 'Yesterday', time: '17:20', kind: 'open', t: 'A road is open again', d: 'Street lights fixed · <code>B103 → B101</code>', b: 'See on the map', go: 'index.html?sel=c2' },
    { id: 'a7', day: 'Yesterday', time: '14:30', kind: 'ok', t: 'Moran A. approved #2431', d: 'Valve swap at polymer silos · tomorrow 07:00–12:00', b: 'Open job', go: 'jobs.html?job=j3' },
    { id: 'a8', day: 'Yesterday', time: '10:05', kind: 'road', t: 'A road in Gadiv closes on Wednesday', d: 'Road resurfacing · <code>B74 → B75</code> · all day', b: 'See on the map', go: 'index.html?sel=c3' }
  ];
  const KIND = {
    road: { c: 'planned', l: 'Roads' }, closed: { c: 'closed', l: 'Roads' }, open: { c: 'reopen', l: 'Roads' },
    back: { c: 'problem', l: 'My jobs' }, ok: { c: 'ok', l: 'My jobs' }, gear: { c: 'info', l: 'Gear' }
  };
  const S = { f: 'All', read: {}, set: { zone: true, all: false, gear: true, phone: true, email: true, quiet: true } };
  const unread = () => A.filter(a => a.unread && !S.read[a.id]).length;

  const I = {
    chev: '<path d="M6 9l6 6 6-6"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', jobs: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>', bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    road: '<rect x="7" y="8" width="10" height="9" rx="1.5"/><path d="M7 11h10M10 6.5v3M14 6.5v3"/>',
    closed: '<path d="M9.5 6h5l3 11h-11z"/><path d="M5 18h14"/><path d="M8.6 11.5h6.8"/>',
    open: '<path d="M6.5 12.5l3.8 3.8L17.5 8.5"/>',
    back: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M12 12l-3 3 3 3M9 15h6"/>',
    ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.8 2.8L16.5 9.5"/>',
    gear: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/><path d="M7.5 5.2l9 4.5"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

  function topbar() {
    const u = unread();
    return `<header class="top">
      <div class="brand"><img src="assets/app-logo.png" alt=""><div><b>Operations Center</b><span>Bazan Group</span></div></div>
      <nav class="glass nav"><a href="index.html">${ic(I.map)}<span>Map</span></a><a href="jobs.html">${ic(I.jobs)}<span>My jobs</span><em class="work">3</em></a><a href="gear.html">${ic(I.box)}<span>Gear</span></a><a class="on">${ic(I.bell)}<span>Alerts</span>${u ? `<em>${u}</em>` : ''}</a></nav>
      <span class="grow"></span>
      <button class="glass user"><span class="av">DI</span><span class="u-t"><b>David Israeli</b><span>Work owner · CAOL</span></span>${ic(I.chev, 14)}</button>
    </header>`;
  }
  function feed() {
    const L = A.filter(a => S.f === 'All' || KIND[a.kind].l === S.f);
    const days = [...new Set(L.map(a => a.day))];
    const row = a => {
      const k = KIND[a.kind], un = a.unread && !S.read[a.id];
      return `<div class="al ${un ? 'un' : ''}" data-id="${a.id}">
        <span class="al-ic k-${k.c}">${ic(I[a.kind], 20)}</span>
        <div class="al-t"><b>${a.t}</b><span>${a.d}</span></div>
        <time>${a.time}</time>
        <a class="al-b" href="${a.go}" data-read="${a.id}">${a.b}${ic(I.arrow, 14)}</a>
      </div>`;
    };
    return `<main class="glass feed">
      <div class="h-row"><div><h1>Alerts</h1><p>${unread() ? `<b>${unread()} new</b> since you last looked.` : 'You are up to date.'}</p></div>
        ${unread() ? '<button class="mark" data-act="all">Mark all as read</button>' : ''}</div>
      <div class="filt">${['All', 'My jobs', 'Roads', 'Gear'].map(f => `<button class="chip ${S.f === f ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>
      <div class="days">${days.map(d => `<h4>${d}</h4>${L.filter(a => a.day === d).sort((x, y) => (y.unread && !S.read[y.id]) - (x.unread && !S.read[x.id])).map(row).join('')}`).join('')}</div>
    </main>`;
  }
  function settings() {
    const tg = (k, label, sub, lock) => `<button class="tg ${S.set[k] || lock ? 'on' : ''} ${lock ? 'lock' : ''}" data-set="${lock ? '' : k}"><span><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</span>${lock ? `<i class="lk">${ic(I.lock, 13)}Always</i>` : '<i class="sw"><i></i></i>'}</button>`;
    return `<aside class="glass sets">
      <h3>What you get</h3>
      <p class="sub">Only what matters to you. Fewer alerts, so you don't miss the important ones.</p>
      ${tg('', 'Your jobs', 'Approved, sent back, needs you', true)}
      ${tg('zone', 'Roads in CAOL', 'Your zone: closed, opening, coming up')}
      ${tg('all', 'Roads in the whole plant', 'All three plants')}
      ${tg('gear', 'Gear', 'Ready to pick up, late')}
      <h3 class="mt">How you get them</h3>
      ${tg('phone', `${ic(I.phone, 16)}Phone`, 'A message on your phone')}
      ${tg('email', `${ic(I.mail, 16)}Email`, 'A short email')}
      ${tg('quiet', `${ic(I.moon, 16)}Quiet at night`, '22:00–06:00, only urgent ones')}
      <div class="pv"><h4>On your phone it looks like this</h4>
        <div class="pv-n"><img src="assets/app-logo.png" alt=""><div><span class="pv-a">Operations Center · now</span><b>Moran A. sent back #2419</b><span>Add a lighting plan, then send it again.</span></div></div></div>
    </aside>`;
  }
  function render() { root.innerHTML = `<div class="bg"></div>${topbar()}${feed()}${settings()}`; }

  root.addEventListener('click', e => {
    const el = e.target.closest('[data-f],[data-act],[data-set],[data-read]');
    if (!el) return;
    if (el.dataset.read) { S.read[el.dataset.read] = true; return; }   // the link still navigates
    if (el.dataset.f) S.f = el.dataset.f;
    else if (el.dataset.act === 'all') A.forEach(a => { S.read[a.id] = true; });
    else if (el.dataset.set) S.set[el.dataset.set] = !S.set[el.dataset.set];
    else return;
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
