// Portfolio navigation for every case study: a small floating bar (previous · all work · next)
// and a "next project" card at the end of the page. Order matches the home shelf: Node Editor, Bazan, Upstream, infome.
// Usage: <script src="../pf-nav.js" data-current="bazan" data-theme="light|dark" defer></script>
{
  const me = document.currentScript;
  const cur = me.dataset.current;
  const dark = me.dataset.theme === 'dark';
  const list = [
    { id: 'node',  name: 'Node Editor', short: 'Node Editor', read: '4 min read + film', line: 'Animators build what plays; developers get code to review.', href: '../node-editor/index.html', acc: '#c2ff60' },
    { id: 'bazan', name: 'Bazan Operations Center', short: 'Bazan', read: '9 min read', line: 'Road closures and gear for an oil refinery, on one live map.', href: '../bazan/index.html', acc: '#3461ff' },
    { id: 'qa',    name: 'Upstream', short: 'Upstream', read: '3 min read', line: 'A menu-bar tool that catches pipeline breaks before the game does.', href: '../qa/index.html', acc: '#1a8f5f' },
    { id: 'infome', name: 'infome', short: 'infome', read: '6 min read', line: 'The test you hire with becomes the training plan.', href: '../infome/index.html', acc: '#7E68D8' }
  ];
  const i = list.findIndex((p) => p.id === cur);
  const prev = list[(i + list.length - 1) % list.length], next = list[(i + 1) % list.length];
  const c = dark
    ? { bg: 'rgba(13,19,23,.88)', ink: '#f2f4eb', mute: '#8d978f', line: '#263038', card: '#0d1317', hover: '#1a232a' }
    : { bg: 'rgba(255,255,255,.9)', ink: '#14163a', mute: '#6b6e80', line: 'rgba(20,22,58,.12)', card: '#fff', hover: '#f0f1f5' };

  const css = `
  .pfn{position:fixed;left:50%;bottom:18px;z-index:60;transform:translate(-50%,0);display:flex;align-items:center;gap:2px;padding:4px;border-radius:999px;
    background:${c.bg};border:1px solid ${c.line};backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);box-shadow:0 10px 30px -10px rgba(0,0,0,.35);
    font:500 14px/1 "Inter Tight","Inter","Helvetica Neue",system-ui,sans-serif;transition:transform .35s,opacity .35s;max-width:calc(100vw - 24px)}
  .pfn.hide{transform:translate(-50%,90px);opacity:0}
  .pfn a{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px;border-radius:999px;color:${c.ink};text-decoration:none;white-space:nowrap}
  .pfn a:hover{background:${c.hover}}
  .pfn a.home{font-weight:600}
  .pfn a.home i{width:9px;height:9px;border-radius:2px;background:${list[i].acc};transform:rotate(45deg)}
  .pfn a span{color:${c.mute}}
  .pfn a:focus-visible,.pfx a:focus-visible{outline:3px solid ${list[i].acc};outline-offset:2px}
  .pfx{padding:72px max(4vw,16px) 120px;font-family:"Inter Tight","Inter","Helvetica Neue",system-ui,sans-serif}
  .pfx p{margin:0 0 14px;font-size:14px;color:${c.mute}}
  .pfx-row{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px;max-width:1200px;margin:0 auto}
  .pfx a{display:grid;gap:8px;padding:28px;border-radius:20px;background:${c.card};border:1px solid ${c.line};color:${c.ink};text-decoration:none;transition:transform .3s}
  .pfx a:hover{transform:translateY(-3px)}
  .pfx a b{font-size:clamp(24px,3vw,36px);font-weight:600;letter-spacing:-.03em;line-height:1.05}
  .pfx a small{font-size:16px;color:${c.mute}}
  .pfx a em{font-style:normal;font-size:14px;font-weight:600;color:${c.ink}}
  .pfx a.nx b:before{content:"";display:inline-block;width:.42em;height:.42em;margin-right:.3em;vertical-align:.12em;border-radius:3px;background:var(--a)}
  @media(max-width:640px){.pfn a{padding:0 11px}.pfn .lbl{display:none}.pfx-row{grid-template-columns:minmax(0,1fr)}}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const bar = document.createElement('nav');
  bar.className = 'pfn';
  bar.setAttribute('aria-label', 'Portfolio');
  bar.innerHTML = `<a href="${prev.href}" aria-label="Previous project: ${prev.name}">← <span class="lbl">${prev.short}</span></a>
    <a class="home" href="../index.html"><i></i>All work</a>
    <a href="${next.href}" aria-label="Next project: ${next.name}"><span class="lbl">${next.short}</span> →</a>`;
  document.body.appendChild(bar);

  const end = document.createElement('section');
  end.className = 'pfx';
  end.setAttribute('aria-label', 'More work');
  end.innerHTML = `<div class="pfx-row"><div style="grid-column:1/-1"><p>Next project</p></div>
    <a class="nx" href="${next.href}" style="--a:${next.acc}"><b>${next.name}</b><small>${next.line}</small><em>Open case study · ${next.read} →</em></a>
    <a href="../index.html"><b>All work</b><small>Meshi Malkin<br><span style="white-space:nowrap">silkmbi@gmail.com</span> · <span style="white-space:nowrap">054-621-7994</span></small><em>Back to home →</em></a></div>`;
  (document.querySelector('main') || document.body).after(end);

  // hide the bar while scrolling down through content, bring it back on scroll up and at the end
  let y = scrollY;
  addEventListener('scroll', () => {
    const d = scrollY - y; y = scrollY;
    const atEnd = innerHeight + scrollY > document.documentElement.scrollHeight - 200;
    if (atEnd || d < -4 || scrollY < 200) bar.classList.remove('hide');
    else if (d > 6) bar.classList.add('hide');
  }, { passive: true });
}
