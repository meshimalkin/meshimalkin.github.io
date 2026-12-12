// Node Editor case study · frames. The hero flow builds itself while its code writes itself, then plays.
(function () {
  var hero = document.querySelector('.frame-hero');
  if (!hero) return;
  var canvas = hero.querySelector('.fh-canvas'), stage = hero.querySelector('.fh-stage');
  var nodes = [].slice.call(stage.querySelectorAll('.fnode')), tag = stage.querySelector('.tag');
  var wires = [].slice.call(hero.querySelectorAll('.fh-wires path'));
  var lines = [].slice.call(hero.querySelectorAll('.fh-code .ln'));
  var roles = hero.querySelectorAll('.plane-flow .roles span, .frame-hero:not(.hero3d) .roles span'), play = hero.querySelector('.fh-play i'), clock = hero.querySelector('.fh-play .clock');

  // fit the 860 x 260 stage into its canvas
  function fit() { var s = Math.min(1, (canvas.clientWidth - 24) / 860); stage.style.setProperty('--s', s); canvas.style.height = Math.max(150, 260 * s + 64) + 'px'; stage.style.left = Math.max(12, (canvas.clientWidth - 860 * s) / 2) + 'px'; stage.style.top = '18px'; }
  new ResizeObserver(fit).observe(canvas);
  wires.forEach(function (p) { var l = p.getTotalLength(); p.style.setProperty('--len', l); });

  // which node each code line belongs to (data-n), and the order things appear
  var order = [0, 1, 2, 3, 4];               // trigger, chest, sound, coin burst, win callout
  var wireOf = {1: 0, 2: 1, 3: 2, 4: 3};      // node index -> wire index that leads into it
  var timers = [];
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function reset() {
    timers.forEach(clearTimeout); timers = [];
    nodes.forEach(function (n) { n.classList.remove('in', 'lit'); }); tag.classList.remove('in');
    wires.forEach(function (w) { w.classList.remove('in', 'lit'); });
    lines.forEach(function (l) { l.classList.remove('in', 'hl'); });
    play.classList.remove('on'); clock.textContent = '0.00 s'; setRole('a');
  }
  function setRole(r) { roles[0].classList.toggle('on', r === 'a'); roles[1].classList.toggle('on', r === 'd'); }
  function showLines(i, on) { lines.forEach(function (l) { if (l.dataset.n === String(i)) { l.classList.add('in'); l.classList.toggle('hl', on); } else if (on) l.classList.remove('hl'); }); }

  function run() {
    reset();
    var t = 300;
    lines.forEach(function (l) { if (!l.dataset.n) at(t, function () { l.classList.add('in'); }); });
    order.forEach(function (i, k) {
      at(t, function () {
        if (wireOf[i] != null) wires[wireOf[i]].classList.add('in');
        nodes[i].classList.add('in'); if (i === 0) tag.classList.add('in');
        showLines(i, true);
      });
      t += 900;
    });
    at(t, function () { lines.forEach(function (l) { l.classList.remove('hl'); }); setRole('d'); });
    t += 1300;
    // play: steps light in time, the clock runs to 2.90 s
    at(t, function () { setRole('a'); play.classList.add('on'); });
    var marks = [[0, 0], [1, 0], [2, 0], [3, .8], [4, 1.8]], T = 2.9, t0 = t;
    marks.forEach(function (m) { at(t0 + m[1] * 1000, function () { nodes[m[0]].classList.add('lit'); if (wireOf[m[0]] != null) wires[wireOf[m[0]]].classList.add('lit'); showLines(m[0], true); }); });
    for (var f = 0; f <= 29; f++) (function (f) { at(t0 + f * 100, function () { clock.textContent = (f / 10).toFixed(2) + ' s'; }); })(f);
    at(t0 + T * 1000 + 1600, run);
  }

  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) { nodes.forEach(function (n) { n.classList.add('in'); }); tag.classList.add('in'); wires.forEach(function (w) { w.classList.add('in'); }); lines.forEach(function (l) { l.classList.add('in'); }); return; }
  // scale the 3D rig to the page width
  var scene = hero.querySelector('.h3-scene');
  if (scene) new ResizeObserver(function () { hero.style.setProperty('--hs', Math.min(1, scene.clientWidth / 1240)); }).observe(scene);
  var started = false;
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting && !started) { started = true; run(); } else if (!e.isIntersecting && started) { started = false; reset(); } });
  }, {threshold: .25}).observe(hero);
})();

// swimlane stages scale to their frame
[].forEach.call(document.querySelectorAll('.lanes-stage'), function (st) {
  var w = +st.dataset.w, h = +st.dataset.h, wrap = st.parentNode;
  new ResizeObserver(function () { var s = Math.min(1, wrap.clientWidth / w); st.style.transform = 'scale(' + s + ')'; wrap.style.height = h * s + 'px'; }).observe(wrap);
});
