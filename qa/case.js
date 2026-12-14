/* Upstream case study: the hero diamond tells the product's story on a loop, sections reveal on scroll,
   the live prototype loads on demand. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* reveal on scroll */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));

  /* style frames: parts drift at their own depth as you scroll */
  const deep = [...document.querySelectorAll('[data-depth]')];
  if (deep.length && !reduce) { let q = false;
    const run = () => { q = false; const vh = innerHeight;
      deep.forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
        const d = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.depth); el.style.translate = `0 ${d.toFixed(1)}px`; }); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true }); run(); }

  /* counters: numbers run up when their card comes into view */
  const cio = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, end = +el.dataset.count, suf = el.dataset.suffix || ''; if (reduce || !end) { el.textContent = end + suf; return; }
    const t0 = performance.now(), dur = 1100 + end * 10;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3))); el.textContent = v + suf; if (k < 1) requestAnimationFrame(step); };
    el.textContent = '0' + suf; requestAnimationFrame(step); }), { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

  /* camera frame: the plane tilts toward the viewer and the parts rise as you scroll through it */
  const stage = document.getElementById('camstage'), plane = document.getElementById('camplane');
  if (stage && plane) { const lifts = [...plane.querySelectorAll('.lift')]; let cq = false;
    const lerp = (a, b, k) => a + (b - a) * k, ease = (k) => k * k * (3 - 2 * k);
    const cam = () => { cq = false; const r = stage.getBoundingClientRect(), vh = innerHeight;
      let k = reduce ? .6 : Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height * .55))); k = ease(k);
      plane.style.transform = `rotateX(${lerp(56, 22, k).toFixed(2)}deg) rotateZ(${lerp(-24, -8, k).toFixed(2)}deg) rotateY(${lerp(8, 0, k).toFixed(2)}deg) scale(${lerp(.78, .92, k).toFixed(3)})`;
      lifts.forEach((el) => { const z = +el.dataset.z * lerp(.15, 1, k) * Math.min(1, innerWidth / 1240); el.style.transform = `translateZ(${z.toFixed(1)}px)`; el.style.setProperty('--z', z.toFixed(1) + 'px'); }); };
    addEventListener('scroll', () => { if (!cq) { cq = true; requestAnimationFrame(cam); } }, { passive: true }); addEventListener('resize', cam); cam(); }

  /* live prototype: loads when asked, so the page stays light */
  const win = document.querySelector('.window'), fr = document.getElementById('protoframe'), cover = document.getElementById('protocover');
  if (cover) cover.addEventListener('click', () => { if (innerWidth < 700) { location.href = fr.dataset.src; return; } if (!fr.src) fr.src = fr.dataset.src; fr.addEventListener('load', () => win.classList.add('live'), { once: true }); setTimeout(() => win.classList.add('live'), 1500); });

  /* the diamond: same engine as the product. 36 rendered frames = a quarter turn, which loops seamlessly. */
  const NF = 18, frame = (el, i) => { i = ((i % NF) + NF) % NF; el.style.backgroundPosition = `${(i % 6) * 20}% ${Math.floor(i / 6) * 50}%`; };

  // small "Working" loop in the art-direction card
  document.querySelectorAll('.gemloop').forEach((loop) => { const [a, b] = loop.querySelectorAll('b'); let ang = 0, last = performance.now();
    const tick = (t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (!reduce) ang += 60 * dt;
      const f = (ang % 90) / 90 * NF, i = Math.floor(f); frame(a, i); frame(b, i + 1); b.style.opacity = (f - i).toFixed(3); requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });

  // hero: needs you → working → lands → up to date → (rest) → back
  const demo = document.getElementById('gemdemo'); if (!demo) return;
  const st = document.getElementById('gemstatus'), sub = document.getElementById('gemsub');
  const r = demo.querySelector('.g-r'), w = demo.querySelector('.g-w'), spin = demo.querySelector('.spin'), [s0, s1] = spin.querySelectorAll('b');
  const say = (a, b) => { if (st.textContent === a && sub.textContent === b) return; st.style.opacity = sub.style.opacity = 0; setTimeout(() => { st.textContent = a; sub.textContent = b; st.style.opacity = sub.style.opacity = 1; }, 380); };
  const g = { ang: 0, vel: 0, mix: 1, show: 0, moving: false, target: null, busy: false, want: 1 };
  let phase = 0, phaseT = 0, last = performance.now();
  // phases: 0 red rest 3.2s · 1 working 3.6s · 2 landing then grey rest 4s · 3 fade back to red
  const step = (dt) => {
    phaseT += dt;
    if (phase === 0 && phaseT > 3.2) { phase = 1; phaseT = 0; g.busy = true; say('Updating…', 'Getting the latest from the team server'); }
    else if (phase === 1 && phaseT > 1.9 && phaseT - dt <= 1.9) say('Updating…', 'Sharing spark_hit.eff with the team');
    else if (phase === 1 && phaseT > 3.6) { phase = 2; phaseT = 0; g.busy = false; g.want = 0; }
    else if (phase === 2 && !g.moving && g.mix < .5 && st.textContent !== 'Up to date') say('Up to date', 'No action needed');
    else if (phase === 2 && phaseT > 7) { phase = 3; phaseT = 0; g.want = 1; say('Update required', '2 items need your attention'); }
    else if (phase === 3 && phaseT > 1.4) { phase = 0; phaseT = 0; }
  };
  const tick = (t) => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (!reduce && !document.hidden) step(dt);
    if (g.busy) { g.moving = true; g.target = null; g.vel += (60 - g.vel) * (1 - Math.exp(-dt * 1.6)); }
    else if (g.moving) { if (g.target == null) g.target = Math.ceil((g.ang + 20) / 90) * 90; const left = g.target - g.ang;
      g.vel = Math.max(6, Math.min(g.vel, left * 1.6)); if (left <= g.vel * dt) { g.ang = 0; g.vel = 0; g.moving = false; g.target = null; } }
    if (g.moving) g.ang += g.vel * dt;
    g.show += ((g.moving ? 1 : 0) - g.show) * (1 - Math.exp(-dt * 9));
    if (!g.moving) g.mix += (g.want - g.mix) * (1 - Math.exp(-dt * 2.2));
    const f = (g.ang % 90) / 90 * NF, i = Math.floor(f); frame(s0, i); frame(s1, i + 1); s1.style.opacity = (f - i).toFixed(3);
    spin.style.opacity = g.show.toFixed(3); const rest = 1 - g.show;
    r.style.opacity = (rest * g.mix).toFixed(3); w.style.opacity = (rest * (1 - g.mix)).toFixed(3);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
