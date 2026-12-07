/* Portfolio "states" board (not a screen of the app): the moments that make it a whole product.
   Each card is a real component in the app's styles, with one line on when it shows. Retry / Yes buttons work. */
(function () {
  'use strict';
  const W = 1440, H = 900;
  const root = document.getElementById('frame');
  const S = { retry: 0, swap: null, upd: false, rep: 'bar' };

  const I = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', redo: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v5h5"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><path d="M3 3l18 18"/>', warn: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
    fire: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>', box: '<path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5L12 12l9-4.5M12 12v9"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    back: '<path d="M9 14l-5-5 5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', send: '<path d="M4 12l16-8-6 16-3-7z"/>'
  };
  const ic = (d, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const card = (n, label, when, body) => `<section class="sb-c"><header><span class="sb-n">${n}</span><b>${label}</b></header><p class="sb-w">${when}</p><div class="glass sb-k">${body}</div></section>`;

  function cards() {
    return [
      card('01', 'Empty', 'My jobs, when nothing waits on you.',
        `<div class="st-empty">${ic(I.check, 30)}<b>Nothing waits on you. Nice.</b><span>New jobs show up here. You get an alert too.</span><button class="b-sec sm">${ic(I.flag, 15)}Ask to close a road</button></div>`),
      card('02', 'Old data', 'The map hasn’t updated for a while. Everyone sees it, so no one trusts an old map.',
        S.upd ? `<div class="st-row ok">${ic(I.check, 18)}<div><b>Updated now · 09:42</b><span>3 roads closed · 1 coming up</span></div></div>`
          : `<div class="st-row amber">${ic(I.clock, 18)}<div><b>Updated 25 min ago</b><span>Roads may have changed since. Check the signs on site.</span></div><button class="b-pri sm" data-act="upd">${ic(I.redo, 14)}Update</button></div>`),
      card('03', 'No signal', 'On the phone, in a dead spot of the plant. Nothing is lost.',
        `<div class="st-phone"><div class="sp-bar">${ic(I.wifi, 14)}No signal</div><div class="st-row grey">${ic(I.clock, 18)}<div><b>Saved. We’ll send it when you’re back online.</b><span>“The job is done” · photo · 09:41</span></div></div></div>`),
      card('04', 'Send failed', 'The request didn’t reach the server. The user keeps what they typed.',
        S.retry === 2 ? `<div class="st-row ok">${ic(I.check, 18)}<div><b>Sent</b><span>Moran A. checks it now.</span></div></div>`
          : `<div class="st-row red">${ic(I.warn, 18)}<div><b>${S.retry ? 'Sending…' : 'Didn’t send. Try again'}</b><span>Your request is saved on this computer.</span></div><button class="b-sec sm" data-act="retry">${ic(I.redo, 14)}Try again</button></div>`),
      card('05', 'Emergency', 'A leak right now. Close first, the manager checks after.',
        `<div class="st-road"><div class="sr-h"><span class="em-t">Emergency</span><code>#2441</code></div><b>Steam leak at B71</b><span class="sr-l"><i></i>Closed now · since 10:05</span><span class="sr-m">${ic(I.check, 14)}Moran A. checks it after · fire trucks go by B83</span></div>`),
      card('06', 'Fire access blocked', 'A hard stop for the manager. Not a warning she can miss.',
        `<div class="st-stop"><span class="ss-i">${ic(I.fire, 20)}</span><div><b>Can’t approve: fire trucks have no way to BAZAN</b><span>B81 → B91 and B83 → B92 are both closed then.</span></div></div>
         <div class="st-btns"><button class="b-pri sm off">Approve</button><button class="b-pri sm red">${ic(I.back, 14)}Send back: pick another time</button></div>`),
      card('07', 'Out of stock: a swap', 'The warehouse offers another item. The owner answers in one tap.',
        S.swap ? `<div class="st-row ok">${ic(I.check, 18)}<div><b>${S.swap === 'yes' ? 'Single-gas detector it is' : 'Calling Eli…'}</b><span>${S.swap === 'yes' ? 'Eli puts it on your cart at Gate 3.' : 'Gate 3 · warehouse'}</span></div></div>`
          : `<div class="st-swap"><span class="sw-i">${ic(I.box, 20)}</span><div><small>Eli M. · warehouse</small><b>No 4-gas detector left. Take a single-gas detector instead?</b></div></div>
           <div class="st-btns"><button class="b-pri sm" data-swap="yes">${ic(I.check, 14)}Yes, take it</button><button class="b-sec sm" data-swap="call">${ic(I.phone, 14)}Call Eli</button></div>`),
      card('08', 'The map is wrong', 'Anyone can report it, the viewer too. It goes to the owner and the manager.',
        `<div class="st-rep"><div class="rp-h"><b>Report a problem on this road</b>${ic(I.x, 15)}</div><code>B105 → B95</code>
          ${[['bar', 'Barriers are there, but the map says open'], ['open', 'The road is open, but the map says closed'], ['else', 'Something else']].map(([k, l]) => `<button class="rp-o ${S.rep === k ? 'on' : ''}" data-rep="${k}"><i></i>${l}</button>`).join('')}
          <div class="st-btns"><button class="b-sec sm">${ic(I.cam, 14)}Add a photo</button><button class="b-pri sm">${ic(I.send, 14)}Send</button></div></div>`)
    ].join('');
  }
  function render() {
    root.innerHTML = `<div class="bg"></div>
      <div class="sb-top"><span class="sb-tag">States · portfolio sheet</span><h1>Every state has a plan</h1>
        <p>A field app is used with gloves, in dead spots and in emergencies. These are the moments between the happy paths, in the app’s own parts.</p></div>
      <div class="sb-grid">${cards()}</div>`;
  }
  root.addEventListener('click', e => {
    const el = e.target.closest('[data-act],[data-swap],[data-rep]');
    if (!el) return;
    const d = el.dataset;
    if (d.act === 'upd') S.upd = true;
    else if (d.act === 'retry') { S.retry = 1; render(); setTimeout(() => { S.retry = 2; render(); }, 900); return; }
    else if (d.swap) S.swap = d.swap;
    else if (d.rep) S.rep = d.rep;
    render();
  });
  const fit = () => { const s = Math.min(window.innerWidth / W, window.innerHeight / H); root.style.transform = `scale(${s})`; root.parentElement.style.height = H * s + 'px'; root.parentElement.style.width = W * s + 'px'; };
  window.addEventListener('resize', fit);
  fit(); render();
})();
