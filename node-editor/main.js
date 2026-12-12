// Node Editor · case study interactions. Plain JS, no build step.

// 1. Reveal: each piece comes in as it enters the view (its --d delay keeps the order: hero first)
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
document.querySelectorAll('[data-r]').forEach(el => io.observe(el));

// 2. The lead square walks down the rail to the section you are reading
const links = [...document.querySelectorAll('.rail a')];
const baton = document.querySelector('.baton');
const sections = links.map(a => document.querySelector(a.getAttribute('href')));
function placeBaton() {
  const mid = innerHeight * 0.45;
  let k = 0;
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < mid) k = i; });
  links.forEach((a, i) => a.classList.toggle('on', i === k));
  baton.style.transform = `translateY(${links[k].offsetTop}px)`;
}
addEventListener('scroll', placeBaton, { passive: true });
addEventListener('resize', placeBaton);
placeBaton();

// 3. Film: plays (muted) while it is on screen; the sound toggle turns the voice on
const video = document.getElementById('film-video');
new IntersectionObserver(([e]) => { e.isIntersecting ? video.play().catch(() => {}) : video.pause(); }, { threshold: 0.4 }).observe(video);
const sound = document.querySelector('.sound');
sound.addEventListener('click', () => {
  const on = video.muted;
  video.muted = !on;
  if (on) { video.currentTime = 0; video.play(); }
  sound.setAttribute('aria-pressed', String(on));
  sound.querySelector('span').textContent = on ? 'Sound off' : 'Sound on';
});

// 4. The one-line rule: before / after (shows "before" once when it scrolls in, then settles on "after")
const ld = document.querySelector('.ld');
const ldTabs = document.querySelectorAll('.ld-tabs button');
function setLine(state) {
  if (!ld) return;
  ld.dataset.state = state;
  ldTabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.state === state)));
}
ldTabs.forEach(b => b.addEventListener('click', () => { auto = false; setLine(b.dataset.state); }));
let auto = true;
const ldIo = new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect(); setLine('before');
  setTimeout(() => auto && setLine('after'), 1800);
}, { threshold: 0.6 }); if (ld) ldIo.observe(ld);

// 5. Two roles, one flow
const roles = document.querySelector('.roles');
if (roles) roles.querySelectorAll('.switch button').forEach(b => b.addEventListener('click', () => {
  roles.dataset.role = b.dataset.role;
  roles.querySelectorAll('.switch button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  roles.querySelector('.r-word').textContent = b.dataset.role === 'animator' ? 'Two ways to read it.' : 'Read as code.';
}));

// while the mockup frame reaches the top of the view, the page header and rail step aside
(function () {
  var f = document.querySelector('.tryframe'); if (!f || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (es) { es.forEach(function (e) { document.body.classList.toggle('over-frame', e.isIntersecting); }); },
    {rootMargin: '0px 0px -82% 0px'}).observe(f);
})();
