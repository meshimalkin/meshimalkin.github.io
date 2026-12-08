/* Portfolio-only "View as" switch (not part of the app).
   Sits above the app frame on every page, so a reviewer can jump between the three users
   and see the same system through each lens: work owner · manager · viewer. Load it AFTER the page script. */
(function () {
  'use strict';
  if (/[?&]embed\b/.test(location.search)) return;   // embedded in the case study: no bar
  const W = 1440, H = 900, BAR = 64;
  const page = location.pathname.split('/').pop() || 'index.html';
  const as = new URLSearchParams(location.search).get('as') || location.hash.slice(1);
  const role = page === 'states.html' ? 'states' : page === 'warehouse.html' || page === 'warehouse-phone.html' ? 'warehouse' : page === 'approvals.html' || page === 'history.html' || page === 'plan.html' || page === 'manager-phone.html' || as === 'manager' ? 'manager' : (as === 'viewer' || page === 'phone.html') ? 'viewer' : 'owner';

  const USERS = [
    { id: 'owner', ini: 'WO', n: 'David', r: 'Work owner', c: '#3461FF', go: 'index.html' },
    { id: 'manager', ini: 'MG', n: 'Moran', r: 'Manager', c: '#5B45D6', go: 'approvals.html' },
    { id: 'viewer', ini: 'EM', n: 'Noa', r: 'Employee', c: '#22A565', go: 'index.html#viewer' },
    { id: 'warehouse', ini: 'WH', n: 'Eli', r: 'Warehouse', c: '#0E8F9A', go: 'warehouse.html' }
  ];
  // the screens each user has, so the reviewer can walk the whole lens from here too
  const SCREENS = {
    owner: [['Map', 'index.html'], ['My jobs', 'jobs.html'], ['Ask to close', 'request.html'], ['Gear', 'gear.html'], ['Alerts', 'alerts.html'], ['Phone', 'owner-phone.html']],
    manager: [['Approvals', 'approvals.html'], ['Map', 'index.html#manager'], ['Week plan', 'plan.html'], ['History', 'history.html'], ['Phone', 'manager-phone.html']],
    viewer: [['Desktop', 'index.html#viewer'], ['Phone', 'phone.html']],
    warehouse: [['Orders', 'warehouse.html'], ['Phone', 'warehouse-phone.html']],
    states: []
  };
  const here = href => { const [p, q] = href.split('#'); return p.split('?')[0] === page && (q || '') === (as || ''); };

  const css = `
  #viewas { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 50; display: flex; align-items: center; gap: 6px; padding: 5px 6px 5px 14px;
    border-radius: 16px; background: #14163A; color: #fff; font: 500 12.5px "Inter Tight", system-ui, sans-serif; box-shadow: 0 14px 30px -14px rgba(20,22,58,.6); white-space: nowrap; }
  #viewas .va-l { color: rgba(255,255,255,.55); font-weight: 600; letter-spacing: .04em; text-transform: uppercase; font-size: 10.5px; margin-right: 4px; }
  #viewas a { color: inherit; text-decoration: none; }
  #viewas .va-u { display: flex; align-items: center; gap: 8px; padding: 4px 12px 4px 4px; border-radius: 12px; color: rgba(255,255,255,.75); }
  #viewas .va-u:hover { background: rgba(255,255,255,.08); }
  #viewas .va-u.on { background: #fff; color: #14163A; }
  #viewas .va-u i { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; font-style: normal; font-size: 10.5px; font-weight: 700; color: #fff; }
  #viewas .va-u b { font-weight: 650; } #viewas .va-u span { opacity: .7; }
  #viewas .va-sep { width: 1px; height: 22px; background: rgba(255,255,255,.18); margin: 0 6px; }
  #viewas .va-s { padding: 6px 10px; border-radius: 10px; color: rgba(255,255,255,.7); }
  #viewas .va-s:hover { color: #fff; background: rgba(255,255,255,.08); }
  #viewas .va-s.on { color: #fff; background: rgba(255,255,255,.14); font-weight: 650; }
  @media (max-width: 1320px) { #viewas .va-u span { display: none; } #viewas .va-u { padding-right: 10px; } #viewas .va-s { padding: 6px 8px; } }
  @media (max-width: 900px) { #viewas { font-size: 11.5px; } #viewas .va-l { display: none; } }
  body { padding-top: ${BAR}px; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const bar = document.createElement('div'); bar.id = 'viewas';
  bar.innerHTML = `<span class="va-l">View as</span>`
    + USERS.map(u => `<a class="va-u ${u.id === role ? 'on' : ''}" href="${u.go}"><i style="background:${u.c}">${u.ini}</i><b>${u.r}</b></a>`).join('')
    + `<span class="va-sep"></span>`
    + SCREENS[role].map(([l, h]) => `<a class="va-s ${here(h) ? 'on' : ''}" href="${h}">${l}</a>`).join('')
    + `<span class="va-sep"></span><a class="va-s ${role === 'states' ? 'on' : ''}" href="states.html">Edge cases</a>`;
  document.body.appendChild(bar);

  // make room for the bar: refit the 1440×900 frame into the space under it
  const root = document.getElementById('frame');
  const fit = () => { const s = Math.min(window.innerWidth / W, (window.innerHeight - BAR - 8) / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit();
})();
