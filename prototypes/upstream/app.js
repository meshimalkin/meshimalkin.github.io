/* Upstream · interactive prototype.
   One shared state drives every page: committing, fixing, updating and folder changes all recalculate the same numbers.
   Simulated data and simulated async operations only; nothing touches real files. */

/* ---------------- data ---------------- */
const initial = () => ({
  page: 'overview',
  checkedAt: '09:12',
  update: { running: false, progress: 0 },
  healthCheck: false,
  places: { mac: 'idle', server: 'idle', game: 'idle' },        // idle | checking | fixing
  folders: [
    { id: 'level-1', name: 'level-1', path: '~/Projects/boss-battles/level-1', shared: 'boss-battles/level-1', monitored: true, open: false, state: 'ok',
      children: [{ id: 'level-1/art', name: 'art', monitored: true, state: 'ok' }, { id: 'level-1/scripts', name: 'scripts', monitored: true, state: 'ok' }] },
    { id: 'level-2', name: 'level-2', path: '~/Projects/boss-battles/level-2', shared: 'boss-battles/level-2', monitored: true, open: false, state: 'ok',
      children: [{ id: 'level-2/art', name: 'art', monitored: true, state: 'ok' }, { id: 'level-2/audio', name: 'audio', monitored: true, state: 'error' }] },
    { id: 'meta', name: 'meta', path: '~/Projects/boss-battles/meta', shared: 'boss-battles/meta', monitored: false, open: false, state: 'ok',
      children: [{ id: 'meta/effects', name: 'effects', monitored: true, state: 'ok' }, { id: 'meta/ui', name: 'ui', monitored: false, state: 'ok' }] },
  ],
  issues: [
    { id: 'newer', sev: 'hi', title: '2 files are newer on the server', why: 'Someone committed after your last update.', source: 'server', folder: 'level-1',
      files: ['/level-1/art/boss_arena_bg.png', '/level-1/art/boss_arena_light.png'],
      happened: 'Someone committed to level-1 after your last update. Your copy of these 2 files is older than the team’s.',
      action: 'Download the 2 newer files from the team server into level-1.',
      local: 'Your local work is safe. Neither file has changes on your Mac, so nothing of yours is replaced.', fix: 'Get the newer files' },
    { id: 'uncommitted', sev: 'lo', title: 'An effect the game plays is not committed', why: 'spark_hit.eff exists only on your Mac.', source: 'mac', folder: 'meta',
      files: ['/meta/effects/spark_hit.eff'],
      happened: 'The game plays spark_hit.eff, but the file was never committed. It exists only on your Mac.',
      action: 'Commit spark_hit.eff to the shared repository, so the team and the game get it.',
      local: 'Nothing on your Mac changes. The file is shared, not moved.', fix: 'Review and commit' },
  ],
  local: [{ id: 'c1', file: 'spark_hit.eff', path: '/meta/effects/', folder: 'meta', type: 'Added', issue: 'uncommitted', sel: true }],
  incoming: [
    { id: 'n1', file: 'boss_arena_bg.png', path: '/level-1/art/', folder: 'level-1', type: 'Modified', issue: 'newer' },
    { id: 'n2', file: 'boss_arena_light.png', path: '/level-1/art/', folder: 'level-1', type: 'Modified', issue: 'newer' },
  ],
  integrations: [
    { id: 'git', name: 'Git', on: true, open: false, cfg: [['Remote', 'git@team-server:boss-battles.git'], ['Branch', 'main']] },
    { id: 'uvc', name: 'Unity Version Control', on: false, open: false, cfg: [['Organization', ''], ['Repository', '']] },
    { id: 'unity', name: 'Unity', on: true, open: false, cfg: [['Project', '~/Projects/boss-battles'], ['Editor', '2022.3 LTS']] },
    { id: 'maya', name: 'Autodesk Maya', on: false, open: false, cfg: [['Export folder', '']] },
    { id: 'cloud', name: 'Shared cloud storage', on: true, open: false, cfg: [['Folder', 'Team Drive / boss-battles']] },
  ],
  settings: { freq: '15 min', auto: true, notify: true, behavior: 'ask', subfolders: true, ignore: '*.tmp, Library/', reduced: false },
  changesTab: 'local', folderQuery: '', removing: [],
});
let S = initial();
const reducedOS = matchMedia('(prefers-reduced-motion: reduce)').matches;
const reduced = () => reducedOS || S.settings.reduced;

/* ---------------- derived ---------------- */
const folderIssues = id => S.issues.filter(i => i.folder === id || i.folder.startsWith(id + '/')).reduce((n, i) => n + i.files.length, 0);
const healthState = () => S.update.running ? 'updating' : S.healthCheck ? 'checking' : S.issues.length ? 'required' : 'ok';
const sourceName = { mac: 'Your Mac', server: 'Team server', game: 'The game' };
const now = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const plural = (n, a, b) => n === 1 ? a : b;

/* ---------------- icons (solid, minimal) ---------------- */
const I = {
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5" fill="none"/></svg>',
  wrench: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 6.4a5.6 5.6 0 0 1-7.2 6.7l-7.1 7.1a2.2 2.2 0 0 1-3.1-3.1l7.1-7.1a5.6 5.6 0 0 1 6.7-7.2l-3.3 3.3.6 2.4 2.4.6z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17.5 19 7.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  folder: '<svg class="fold" viewBox="0 0 36 28"><path d="M3 2h10l4 4h16a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z"/></svg>',
  doc: (n) => `<svg class="doc ${n ? 'n' : ''}" viewBox="0 0 46 56"><path d="M8 0h20l18 18v30a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z"/></svg>`,
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>',
  tw: '<svg viewBox="0 0 24 24"><path d="M8 4l10 8-10 8z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg>',
  safe: '<svg width="20" height="20" viewBox="0 0 24 24" fill="#777780"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/></svg>',
};
const logos = {   // monochrome, geometric
  git: '<svg viewBox="0 0 28 28"><circle cx="7" cy="7" r="4"/><circle cx="7" cy="21" r="4"/><circle cx="21" cy="12" r="4"/><rect x="5.5" y="7" width="3" height="14"/><path d="M8 16c6 0 11-2 11-4h3c0 4-6 7-14 7z"/></svg>',
  uvc: '<svg viewBox="0 0 28 28"><path d="M14 2 25 8v12l-11 6L3 20V8z"/></svg>',
  unity: '<svg viewBox="0 0 28 28"><path d="M14 2 25 8.5v11L14 26 3 19.5v-11zm0 6-6 3.5v7l6 3.5 6-3.5v-7z"/></svg>',
  maya: '<svg viewBox="0 0 28 28"><path d="M3 24V4h5l6 9 6-9h5v20h-5V13l-6 8-6-8v11z"/></svg>',
  cloud: '<svg viewBox="0 0 28 28"><path d="M8 22a6 6 0 0 1-.6-12A8 8 0 0 1 22.7 12 5 5 0 0 1 21 22z"/></svg>',
};

/* ---------------- the diamond ----------------
   At rest it is the approved picture. While work runs it turns gently: a rendered quarter turn
   (36 frames; an octahedron looks the same every 90°, so the quarter loops seamlessly), blended frame to frame.
   It eases in, turns at a calm pace, and when the work ends it slows down, lands facing forward,
   and only then takes on the result's colour. */
const GEM = (() => {
  const node = document.createElement('div'); node.className = 'stone';
  node.innerHTML = '<img class="g-w" src="assets/gem_white.webp" alt=""><img class="g-r" src="assets/gem_red.webp" alt=""><i class="glow"></i><div class="spin"><b></b><b></b></div>';
  const [w, r] = node.querySelectorAll('img'), spin = node.querySelector('.spin'), [s0, s1] = spin.querySelectorAll('b'), glow = node.querySelector('.glow');
  return { node, w, r, spin, s0, s1, glow, ang: 0, vel: 0, mix: 1, show: 0, moving: false };
})();
const QUARTER = 90, NF = 18, CRUISE = 60;           // degrees per second: one full turn every 6 s
const gemBusy = () => S.update.running || Object.values(S.places).includes('fixing');
const setFrame = (el, i) => { i = ((i % NF) + NF) % NF; el.style.backgroundPosition = `${(i % 6) * 20}% ${Math.floor(i / 6) * 50}%`; };
let gemLast = performance.now();
function gemLoop(t) {
  const dt = Math.min(.05, (t - gemLast) / 1000); gemLast = t; const g = GEM;
  const busy = gemBusy() && !reduced();
  if (busy) { g.moving = true; g.target = null; g.vel += (CRUISE - g.vel) * (1 - Math.exp(-dt * 1.6)); }
  else if (g.moving) {
    // glide to the next forward-facing pose with a soft ease-out (target fixed once, when the work ends)
    if (g.target == null) g.target = Math.ceil((g.ang + 20) / QUARTER) * QUARTER;
    const left = g.target - g.ang;
    g.vel = Math.max(6, Math.min(g.vel, left * 1.6));
    if (left <= g.vel * dt) { g.ang = 0; g.vel = 0; g.moving = false; g.target = null; }
  }
  if (g.moving) g.ang += g.vel * dt;
  // the picture shows at rest; the rendered frames take over while it turns
  g.show += ((g.moving ? 1 : 0) - g.show) * (1 - Math.exp(-dt * 9));
  // colour follows the result only once the diamond is still
  const want = S.issues.length ? 1 : 0;
  if (!g.moving) g.mix += (want - g.mix) * (1 - Math.exp(-dt * 2.2));
  const f = (g.ang % QUARTER) / QUARTER * NF, i = Math.floor(f);
  setFrame(g.s0, i); setFrame(g.s1, i + 1); g.s1.style.opacity = (f - i).toFixed(3);
  g.spin.style.opacity = g.show.toFixed(3);
  g.spin.style.filter = g.mix < .5 ? 'grayscale(1) brightness(1.5) contrast(.7)' : '';
  g.glow.style.opacity = (g.show * g.mix * .9).toFixed(3);
  const rest = 1 - g.show;
  g.r.style.opacity = (rest * g.mix).toFixed(3); g.w.style.opacity = (rest * (1 - g.mix)).toFixed(3);
  requestAnimationFrame(gemLoop);
}
requestAnimationFrame(gemLoop);

/* ---------------- render ---------------- */
const app = document.getElementById('app');
function render() {
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === S.page));
  const ck = document.getElementById('checked');
  const busy = S.healthCheck || S.update.running || Object.values(S.places).some(p => p !== 'idle');
  ck.innerHTML = (busy ? 'Checking…' : 'Last checked ' + S.checkedAt) + '<i></i>'; ck.classList.toggle('busy', busy);
  document.body.classList.toggle('rm', S.settings.reduced);
  app.innerHTML = PAGES[S.page]();
  // fade in only when moving to another page, never on a state change
  if (render.page === S.page) app.querySelectorAll('.fadein').forEach(e => e.classList.remove('fadein')); render.page = S.page;
  const ph = app.querySelector('.gem .stone'); if (ph) ph.replaceWith(GEM.node);
}

const PAGES = {
  overview() {
    const h = healthState(), n = S.issues.length;
    const status = { required: 'Update required', updating: 'Updating…', ok: 'Up to date', checking: 'Checking…' }[h];
    const sub = h === 'updating' ? 'Getting the latest from the team server' : h === 'checking' ? 'Looking for changes' :
      n ? `${n} ${plural(n, 'item needs', 'items need')} your attention` : 'No action needed';
    const btn = h === 'required' ? `<button class="btn red big" data-act="update">Update now ${I.arrow}</button>` :
      h === 'updating' ? `<button class="btn red big" disabled><span class="spin"></span>Updating…</button>` :
      h === 'checking' ? `<button class="btn flat big" disabled><span class="spin"></span>Checking…</button>` :
      `<button class="btn flat big" data-act="check">Check again</button>`;
    const place = k => {
      const st = S.places[k], prob = k === 'game' && n > 0;
      const label = st === 'checking' ? 'Checking…' : st === 'fixing' ? 'Fixing…' : prob ? 'Fix' : 'Refresh';
      const busy = st !== 'idle' || (k === 'game' && S.update.running);
      return `<div class="sph"><div class="ball ${k} ${prob ? 'bad' : ''} ${busy ? 'busy' : ''}" data-k="${k}"></div><p class="h sm">${sourceName[k]}</p>
        <button class="btn" data-act="${prob ? 'fixgame' : 'refresh'}" data-k="${k}" ${st !== 'idle' || S.update.running ? 'disabled' : ''}>${st !== 'idle' ? '<span class="spin"></span>' : prob ? I.wrench : I.refresh}${label}</button></div>`;
    };
    const folders = S.folders.map(f => { const c = folderIssues(f.id); return `<div class="frow">
        <button class="chk ${f.monitored ? 'on' : ''}" data-act="scope" data-id="${f.id}" aria-label="Include ${f.name}" aria-pressed="${f.monitored}">${I.check}</button>
        ${I.folder}<span class="fname">${f.name}</span><span class="cnt ${c ? 'bad' : ''}">${c}</span></div>`; }).join('');
    const nl = S.local.length;
    const changes = nl ? S.local.map(c => `<div class="file">${I.doc()}<div><div class="fn">${c.file}</div><div class="fp">${c.path}</div></div>
        ${c === S.local[0] ? `<button class="btn commit" data-act="commit"><span>Commit <span class="redn">${nl}</span> ${plural(nl, 'change', 'changes')}</span></button>` : ''}</div>`).join('')
      : `<div class="file">${I.doc(true)}<div class="empty">No unshared changes</div></div>`;
    const issues = n ? S.issues.map(i => `<div class="irow ${S.removing.includes(i.id) ? 'out' : ''}">
        <span class="sev ${i.sev === 'lo' ? 'lo' : ''}"></span><span class="it">${i.title}</span><span class="iw">${i.why}</span>
        <span><span class="chip"><i></i>${sourceName[i.source]}</span></span>
        <button class="btn dark sm" data-act="fix" data-id="${i.id}" ${S.update.running ? 'disabled' : ''}>Fix</button></div>`).join('')
      : `<div class="allclear">Nothing to fix. Everything in your monitored folders matches the team server.</div>`;
    return `<div class="ov fadein">
      <section class="card health"><p class="h">Project health</p>
        <div class="gem ${h === 'ok' || (h === 'checking' && !n) ? 'white' : 'red'} ${h === 'updating' ? 'spin' : ''}"><div class="floor"></div><div class="stone"></div></div>
        <div class="status">${status}</div><div class="status-sub">${sub}</div>
        ${h === 'updating' ? `<div class="progress"><i style="width:${S.update.progress}%"></i></div>` : ''}${btn}</section>
      <section class="card flow"><p class="h">Project flow</p><div class="spheres">${place('mac')}${place('server')}${place('game')}</div></section>
      <div class="duo">
        <section class="card"><div class="row-h"><p class="h">Monitored folders</p><button class="btn sm" data-act="addfolder">${I.plus}Add folder</button></div><div class="list">${folders}</div></section>
        <section class="card"><p class="h">Unshared changes</p><div class="files">${changes}</div></section>
      </div>
      <section class="card issues"><div class="row-h" style="margin-bottom:14px"><p class="h">Issues to fix (${n})</p><button class="link" data-go="changes">View all ${I.arrow}</button></div>${issues}</section>
    </div>`;
  },

  folders() {
    const q = S.folderQuery.trim().toLowerCase();
    const st = (f, c) => f.busy ? '<span class="st busy"><i></i>Checking…</span>' : !f.monitored ? '<span class="st off"><i></i>Not monitored</span>' :
      f.state === 'error' ? '<span class="st err"><i></i>Check failed</span>' : c ? `<span class="st bad"><i></i>Needs attention</span>` : '<span class="st"><i></i>Healthy</span>';
    const rows = S.folders.filter(f => !q || f.name.includes(q) || f.children.some(c => c.name.includes(q))).map(f => {
      const c = folderIssues(f.id);
      const kids = f.open ? f.children.map(k => { const kc = folderIssues(k.id); return `<tr class="${k.monitored ? '' : 'dim'}">
          <td><button class="chk ${k.monitored ? 'on' : ''}" data-act="kidscope" data-id="${k.id}" aria-label="Monitor ${k.name}">${I.check}</button></td>
          <td><div class="tree" style="padding-left:34px">${I.folder.replace('class="fold"', 'class="fold" style="width:28px;height:22px"')}${k.name}</div></td>
          <td class="muted">${f.path}/${k.name}</td><td class="muted">${f.shared}/${k.name}</td>
          <td>${k.state === 'error' && k.monitored ? '<span class="st err"><i></i>Check failed · drive not reachable</span>' : st(k, kc)}</td>
          <td><span class="cnt ${kc ? 'bad' : ''}" style="font-size:16px;height:30px">${kc}</span></td>
          <td style="text-align:right">${k.state === 'error' && k.monitored ? `<button class="btn sm" data-act="retry" data-id="${k.id}">Retry</button>` : ''}</td></tr>`; }).join('') : '';
      return `<tr class="${f.monitored ? '' : 'dim'}">
        <td><button class="chk ${f.monitored ? 'on' : ''}" data-act="scope" data-id="${f.id}" aria-label="Monitor ${f.name}">${I.check}</button></td>
        <td><div class="tree"><button class="tw ${f.open ? 'open' : ''}" data-act="open" data-id="${f.id}" aria-label="Show subfolders">${I.tw}</button>${I.folder}<span style="font-size:18px">${f.name}</span></div></td>
        <td class="muted">${f.path}</td><td class="muted">${f.shared}</td><td>${st(f, c)}</td>
        <td><span class="cnt ${c ? 'bad' : ''}" style="font-size:16px;height:30px">${c}</span></td>
        <td style="text-align:right;position:relative"><button class="icon-btn" data-act="fmenu" data-id="${f.id}" aria-label="Folder options">${I.more}</button>${S.menu === f.id ? `<div class="menu">
          <button data-act="fcheck" data-id="${f.id}">Check now</button><button data-act="fsettings" data-id="${f.id}">Folder settings</button><button data-act="fremove" data-id="${f.id}">Remove from monitoring</button></div>` : ''}</td></tr>${kids}`;
    }).join('');
    return `<div class="fadein"><div class="page-h"><div><h1>Folders</h1><p>${S.folders.filter(f => f.monitored).length} of ${S.folders.length} folders monitored. Removing a folder never deletes its files.</p></div>
      <div class="tools"><label class="search">${I.search}<input id="fq" placeholder="Search folders" value="${S.folderQuery}"></label><button class="btn dark" data-act="addfolder">${I.plus}Add folder</button></div></div>
      <section class="card"><table><thead><tr><th style="width:56px"></th><th>Folder</th><th>Local path</th><th>Shared location</th><th>Status</th><th>Issues</th><th></th></tr></thead><tbody>${rows}</tbody></table></section></div>`;
  },

  changes() {
    const local = S.changesTab === 'local', list = local ? S.local : S.incoming, nsel = S.local.filter(c => c.sel).length;
    const rows = list.length ? list.map(c => `<tr>
        <td>${local ? `<button class="chk ${c.sel ? 'on' : ''}" data-act="csel" data-id="${c.id}" aria-label="Select ${c.file}">${I.check}</button>` : ''}</td>
        <td><div class="tree">${I.doc(!local).replace('class="doc', 'style="width:26px;height:32px" class="doc')}<span style="font-size:17px">${c.file}</span></div></td>
        <td class="muted">${c.path}</td><td>${c.folder}</td><td><span class="chip" style="height:32px;font-size:15px">${c.type}</span></td></tr>`).join('')
      : `<tr><td></td><td colspan="4" class="muted" style="height:80px">${local ? 'No unshared changes' : 'No incoming changes. You have the latest from the team server.'}</td></tr>`;
    return `<div class="fadein"><div class="page-h"><div><h1>Changes</h1><p>Review before anything moves. Nothing is overwritten without your OK.</p></div>
      <div class="tools"><button class="btn" data-act="crefresh">${S.changesBusy ? '<span class="spin"></span>Refreshing…' : I.refresh + 'Refresh'}</button>
      ${local ? (S.local.length ? `<button class="btn dark" data-act="commit" ${nsel ? '' : 'disabled'}>Commit ${nsel} selected</button>` : '')
        : (S.incoming.length ? `<button class="btn dark" data-act="fix" data-id="newer">Get ${S.incoming.length} incoming</button>` : '')}</div></div>
      <div class="tabs2" style="margin-bottom:16px"><button class="${local ? 'on' : ''}" data-act="ctab" data-t="local">On your Mac · ${S.local.length}</button><button class="${local ? '' : 'on'}" data-act="ctab" data-t="incoming">Incoming from the team · ${S.incoming.length}</button></div>
      <section class="card"><table><thead><tr><th style="width:56px"></th><th>File</th><th>Path</th><th>Folder</th><th>Change</th></tr></thead><tbody>${rows}</tbody></table></section></div>`;
  },

  integrations() {
    const cards = S.integrations.map(t => `<section class="card int"><div class="top2"><div class="logo">${logos[t.id]}</div>
        <div style="flex:1"><div class="nm">${t.name}</div><span class="st ${t.on ? '' : 'off'}"><i></i>${t.on ? 'Connected' : 'Not connected'}</span></div></div>
        <div style="display:flex;gap:10px"><button class="btn ${t.on ? '' : 'dark'} sm" data-act="iconn" data-id="${t.id}">${t.busy ? '<span class="spin"></span>' : ''}${t.on ? 'Disconnect' : 'Connect'}</button>
        ${t.on ? `<button class="btn flat sm" data-act="icfg" data-id="${t.id}">${t.open ? 'Close' : 'Configure'}</button>` : ''}</div>
        ${t.on && t.open ? `<div class="cfg">${t.cfg.map(([k, val]) => `<label class="field">${k}<input value="${val}"></label>`).join('')}</div>` : ''}</section>`).join('');
    return `<div class="fadein"><div class="page-h"><div><h1>Integrations</h1><p>Prototype examples of tools Upstream can watch. Not confirmed production capabilities.</p></div></div><div class="ints">${cards}</div></div>`;
  },

  settings() {
    const s = S.settings, sw = (k) => `<button class="sw ${s[k] ? 'on' : ''}" data-act="toggle" data-k="${k}" aria-pressed="${s[k]}" aria-label="${k}"></button>`;
    const seg = ['5 min', '15 min', '1 hour', 'Manual'].map(v => `<button class="${s.freq === v ? 'on' : ''}" data-act="freq" data-v="${v}">${v}</button>`).join('');
    return `<div class="fadein"><div class="page-h"><div><h1>Settings</h1><p>How and when Upstream checks your project.</p></div></div>
      <div class="cols"><section class="card"><p class="h" style="margin-bottom:6px">Monitoring</p>
        <div class="set"><div><b>Check every</b><span>How often Upstream compares your folders with the team server.</span></div><div class="seg2">${seg}</div></div>
        <div class="set"><div><b>Automatic checks</b><span>Check when you open Unity or switch branches.</span></div>${sw('auto')}</div>
        <div class="set"><div><b>Notifications</b><span>Tell me when something may break the game.</span></div>${sw('notify')}</div>
        <div class="set"><div><b>When an update is available</b><span>Updates never overwrite your local work.</span></div>
          <select class="seg2" style="height:44px;padding:0 14px;border:0;font:inherit" data-act="behavior"><option value="ask" ${s.behavior === 'ask' ? 'selected' : ''}>Ask me first</option><option value="safe" ${s.behavior === 'safe' ? 'selected' : ''}>Update when it is safe</option></select></div>
      </section>
      <section class="card"><p class="h" style="margin-bottom:6px">Repository and folders</p>
        <div class="set" style="grid-template-columns:1fr"><label class="field">Repository<input value="git@team-server:boss-battles.git"></label><label class="field">Branch<input value="main"></label></div>
        <div class="set"><div><b>Include new subfolders</b><span>Watch subfolders added inside a monitored folder.</span></div>${sw('subfolders')}</div>
        <div class="set" style="grid-template-columns:1fr"><label class="field">Ignore files matching<input value="${s.ignore}"></label></div>
        <div class="set"><div><b>Reduced motion</b><span>Stop the diamond and spheres from turning.</span></div>${sw('reduced')}</div>
      </section></div>
      <div style="text-align:center;margin-top:26px"><button class="reset" data-act="reset">Reset demo to the problem state</button></div></div>`;
  },
};

/* ---------------- modal + toast ---------------- */
const modal = document.getElementById('modal'), toastEl = document.getElementById('toast');
function openModal(html) { modal.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; modal.querySelector('button:not([data-close])')?.focus(); }
function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
let tt; function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(tt); tt = setTimeout(() => toastEl.hidden = true, 3200); }

function fixDialog(id) {
  const i = S.issues.find(x => x.id === id); if (!i) return;
  openModal(`<p class="h sm">Fix · ${sourceName[i.source]}</p><h2>${i.title}</h2>
    <div class="sec"><p class="h sm">What happened</p><p>${i.happened}</p></div>
    <div class="sec"><p class="h sm">Files affected · ${i.files.length}</p><div class="flist">${i.files.map(f => `<div class="fl">${I.doc(i.source !== 'mac').replace('class="doc', 'style="width:22px;height:28px" class="doc')}<span>${f}</span></div>`).join('')}</div></div>
    <div class="sec"><p class="h sm">What Upstream will do</p><p>${i.action}</p></div>
    <div class="safe">${I.safe}<span>${i.local}</span></div>
    <div class="acts"><button class="btn" data-close>Cancel</button><button class="btn dark" data-act="dofix" data-id="${i.id}">${i.fix}</button></div>`);
}
function commitDialog() {
  if (!S.local.length) return;
  const sel = S.local.filter(c => c.sel);
  openModal(`<p class="h sm">Commit · Your Mac</p><h2>Review ${sel.length} ${plural(sel.length, 'change', 'changes')}</h2>
    <div class="sec"><p class="h sm">Files</p><div class="flist">${S.local.map(c => `<div class="fl"><button class="chk ${c.sel ? 'on' : ''}" data-act="msel" data-id="${c.id}">${I.check}</button><span>${c.file} <span class="muted">${c.path} · ${c.type}</span></span></div>`).join('')}</div></div>
    <div class="sec"><label class="field">Message<input id="cmsg" value="Add ${sel.map(c => c.file).join(', ')}"></label></div>
    <div class="safe">${I.safe}<span>Nothing on your Mac changes. The selected files are shared with the team.</span></div>
    <div class="acts"><button class="btn" data-close>Cancel</button><button class="btn dark" data-act="docommit" ${sel.length ? '' : 'disabled'}>Commit ${sel.length} ${plural(sel.length, 'change', 'changes')}</button></div>`);
}
function addFolderDialog() {
  const have = new Set(S.folders.map(f => f.id));
  const opts = ['level-3', 'cinematics', 'shared-audio'].filter(x => !have.has(x));
  openModal(`<p class="h sm">Add folder</p><h2>Choose a folder to monitor</h2>
    <div class="sec"><p class="h sm">~/Projects/boss-battles</p><div class="flist">${opts.length ? opts.map(o => `<div class="fl" style="grid-template-columns:44px 1fr auto">${I.folder}<span style="font-size:18px">${o}</span><button class="btn sm" data-act="pickfolder" data-v="${o}">Monitor</button></div>`).join('') : '<p class="muted">All folders in this project are already added.</p>'}</div></div>
    <div class="safe">${I.safe}<span>Upstream only reads the folder. Nothing inside it is moved or changed.</span></div>
    <div class="acts"><button class="btn" data-close>Close</button></div>`);
}

/* ---------------- operations (simulated) ---------------- */
function resolveIssue(id) {
  S.removing.push(id); render();
  setTimeout(() => {
    S.removing = S.removing.filter(x => x !== id); S.issues = S.issues.filter(i => i.id !== id);
    if (id === 'newer') S.incoming = []; if (id === 'uncommitted') S.local = S.local.filter(c => c.issue !== 'uncommitted');
    S.checkedAt = now(); render();
  }, reduced() ? 0 : 420);
}
async function doFix(id) {
  closeModal(); const i = S.issues.find(x => x.id === id); if (!i) return;
  if (id === 'uncommitted') { S.local.forEach(c => c.sel = true); return commitDialog(); }
  S.places[i.source] = 'fixing'; S.places.game = 'fixing'; render();
  await wait(2200); S.places[i.source] = 'idle'; S.places.game = 'idle'; resolveIssue(id);
  toast('Got the 2 newer files. Your local work was not touched.');
}
async function doCommit() {
  const sel = S.local.filter(c => c.sel); if (!sel.length) return; closeModal();
  S.places.mac = 'fixing'; render(); await wait(1800); S.places.mac = 'idle';
  const issueIds = [...new Set(sel.map(c => c.issue).filter(Boolean))];
  S.local = S.local.filter(c => !c.sel);
  issueIds.forEach(resolveIssue); if (!issueIds.length) { S.checkedAt = now(); render(); }
  toast(`Committed ${sel.length} ${plural(sel.length, 'change', 'changes')}. The team has ${plural(sel.length, 'it', 'them')} now.`);
}
async function updateNow() {
  if (S.update.running) return;
  S.update = { running: true, progress: 0, step: 'get' }; render();
  const sub = () => { const el = app.querySelector('.status-sub'); if (el) el.textContent = S.update.step === 'get' ? 'Getting the latest from the team server' : 'Sharing spark_hit.eff with the team'; };
  for (let p = 0; p <= 100; p += 2) {
    S.update.progress = p; S.update.step = p < 55 ? 'get' : 'share';
    const bar = app.querySelector('.progress i'); if (bar) bar.style.width = p + '%'; sub();
    await wait(reduced() ? 10 : 90);
  }
  // nothing is overwritten: the 2 newer files had no local edits, and the effect is a new file being shared
  const had = S.issues.map(i => i.id);
  S.update = { running: false, progress: 0 };
  // close every item in one step, so the status never flickers back
  S.issues = []; S.incoming = []; S.local = S.local.filter(c => !c.issue); S.checkedAt = now(); render();
  setTimeout(() => toast(had.length ? 'Updated. Got 2 newer files and shared spark_hit.eff. Nothing on your Mac was replaced.' : 'Updated. Everything is up to date.'), 1400);
}
async function checkAgain() { S.healthCheck = true; render(); await wait(1800); S.healthCheck = false; S.checkedAt = now(); render(); toast('Checked. Still up to date.'); }
async function refreshPlace(k) { S.places[k] = 'checking'; render(); await wait(2400); S.places[k] = 'idle'; S.checkedAt = now(); render(); toast(`${sourceName[k]} checked. Nothing new.`); }
function fixGame() {
  if (!S.issues.length) return;
  openModal(`<p class="h sm">Fix · The game</p><h2>${S.issues.length} ${plural(S.issues.length, 'thing', 'things')} may break the game</h2>
    ${S.issues.map(i => `<div class="sec" style="display:grid;grid-template-columns:1fr auto;gap:16px;align-items:center"><div><b style="font-weight:500;font-size:18px">${i.title}</b><p class="muted" style="margin:2px 0 0">${i.why} · ${sourceName[i.source]}</p></div><button class="btn dark sm" data-act="fix" data-id="${i.id}">Fix</button></div>`).join('')}
    <div class="acts"><button class="btn" data-close>Close</button></div>`);
}
async function addFolder(name) {
  closeModal(); const f = { id: name, name, path: '~/Projects/boss-battles/' + name, shared: 'boss-battles/' + name, monitored: true, open: false, state: 'ok', busy: true, children: [] };
  S.folders.push(f); render(); toast(`Checking ${name}…`); await wait(2000); f.busy = false; S.checkedAt = now(); render(); toast(`${name} is monitored. No problems found.`);
}

/* ---------------- events ---------------- */
document.getElementById('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.page = b.dataset.page; S.menu = null; render(); scrollTo(0, 0); });
document.addEventListener('input', e => { if (e.target.id === 'fq') { S.folderQuery = e.target.value; const pos = e.target.selectionStart; render(); const i = document.getElementById('fq'); i.focus(); i.setSelectionRange(pos, pos); } });
document.addEventListener('change', e => { if (e.target.dataset.act === 'behavior') S.settings.behavior = e.target.value; });
document.addEventListener('click', async e => {
  const go = e.target.closest('[data-go]'); if (go) { S.page = go.dataset.go; render(); return; }
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) { if (S.menu && !e.target.closest('.menu')) { S.menu = null; render(); } return; }
  const { act, id, k } = b.dataset;
  const folder = id && (S.folders.find(f => f.id === id) || S.folders.flatMap(f => f.children).find(c => c.id === id));
  switch (act) {
    case 'update': return updateNow();
    case 'check': return checkAgain();
    case 'refresh': return refreshPlace(k);
    case 'fixgame': return fixGame();
    case 'fix': closeModal(); return id === 'uncommitted' ? (S.local.forEach(c => c.sel = true), commitDialog()) : fixDialog(id);
    case 'dofix': return doFix(id);
    case 'commit': return commitDialog();
    case 'msel': { const c = S.local.find(x => x.id === id); c.sel = !c.sel; return commitDialog(); }
    case 'docommit': return doCommit();
    case 'addfolder': return addFolderDialog();
    case 'pickfolder': return addFolder(b.dataset.v);
    case 'scope': folder.monitored = !folder.monitored; return render();
    case 'kidscope': folder.monitored = !folder.monitored; return render();
    case 'open': folder.open = !folder.open; return render();
    case 'fmenu': S.menu = S.menu === id ? null : id; return render();
    case 'fcheck': S.menu = null; folder.busy = true; render(); await wait(1600); folder.busy = false; S.checkedAt = now(); render(); return toast(`${folder.name} checked.`);
    case 'fsettings': S.menu = null; render(); return openModal(`<p class="h sm">Folder settings</p><h2>${folder.name}</h2>
      <div class="sec"><label class="field">Local path<input value="${folder.path}"></label></div><div class="sec"><label class="field">Shared location<input value="${folder.shared}"></label></div>
      <div class="sec"><label class="field">Ignore files matching<input value="${S.settings.ignore}"></label></div>
      <div class="acts"><button class="btn" data-close>Cancel</button><button class="btn dark" data-close>Save</button></div>`);
    case 'fremove': S.menu = null; render(); return openModal(`<p class="h sm">Remove from monitoring</p><h2>Stop monitoring ${folder.name}?</h2>
      <div class="safe">${I.safe}<span>The folder and its files stay on your Mac and on the team server. Upstream only stops watching it.</span></div>
      <div class="acts"><button class="btn" data-close>Cancel</button><button class="btn dark" data-act="doremove" data-id="${folder.id}">Stop monitoring</button></div>`);
    case 'doremove': closeModal(); S.folders = S.folders.filter(f => f.id !== id); render(); return toast('Stopped monitoring. No files were deleted.');
    case 'retry': folder.busy = true; folder.state = 'ok'; render(); await wait(1800); folder.busy = false; S.checkedAt = now(); render(); return toast(`${folder.name} checked. The drive is reachable again.`);
    case 'ctab': S.changesTab = b.dataset.t; return render();
    case 'csel': { const c = S.local.find(x => x.id === id); c.sel = !c.sel; return render(); }
    case 'crefresh': S.changesBusy = true; render(); await wait(1500); S.changesBusy = false; S.checkedAt = now(); render(); return toast('Changes refreshed.');
    case 'iconn': { const t = S.integrations.find(x => x.id === id); t.busy = true; render(); await wait(1100); t.busy = false; t.on = !t.on; t.open = false; render(); return toast(`${t.name} ${t.on ? 'connected (simulated)' : 'disconnected'}.`); }
    case 'icfg': { const t = S.integrations.find(x => x.id === id); t.open = !t.open; return render(); }
    case 'toggle': S.settings[k] = !S.settings[k]; return render();
    case 'freq': S.settings.freq = b.dataset.v; return render();
    case 'reset': S = initial(); S.page = 'overview'; render(); return toast('Demo reset to the problem state.');
  }
});

render();

/* ---------------- frozen shots for the case study: ?shot=updating | uptodate | fix | folders | changes ---------------- */
const SHOT = new URLSearchParams(location.search).get('shot');
if (SHOT) {
  document.body.classList.add('shot');
  if (SHOT === 'folders') { S.page = 'folders'; S.folders[1].open = true; render(); }
  else if (SHOT === 'changes') { S.page = 'changes'; render(); }
  else if (SHOT === 'uptodate') { S.issues = []; S.incoming = []; S.local = []; render(); GEM.mix = 0; }
  else if (SHOT === 'fix') { fixDialog('newer'); }
  else if (SHOT === 'updating') {
    S.update = { running: true, progress: 62, step: 'share' }; render();
    const sub = app.querySelector('.status-sub'); if (sub) sub.textContent = 'Sharing spark_hit.eff with the team';
    const bar = app.querySelector('.progress i'); if (bar) bar.style.width = '62%';
  }
}
