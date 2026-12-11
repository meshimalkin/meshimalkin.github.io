const track = document.querySelector('#project-track');
const controls = document.querySelector('.editorial-project-controls');
const [left, right] = controls.querySelectorAll('button');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function updateTrack() {
  const limit = track.scrollWidth - track.clientWidth;
  controls.hidden = limit < 2;
  left.disabled = -track.scrollLeft >= limit - 2;
  right.disabled = track.scrollLeft >= -2;
}

for (const button of [left, right]) {
  button.addEventListener('click', () => {
    const [first, second] = track.children;
    const step = Math.abs(first.offsetLeft - second.offsetLeft);
    track.scrollBy({ left: Number(button.dataset.scroll) * step, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
  });
}
track.addEventListener('scroll', updateTrack, { passive: true });
new ResizeObserver(updateTrack).observe(track);
updateTrack();

const lights = document.querySelector('.watercolor-lights');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

window.addEventListener('pointermove', (event) => {
  if (!finePointer.matches || reduceMotion.matches || event.pointerType !== 'mouse') return;
  lights.style.setProperty('--light-x', `${event.clientX}px`);
  lights.style.setProperty('--light-y', `${event.clientY}px`);
}, { passive: true });

for (const button of track.querySelectorAll('.project-info')) {
  button.addEventListener('click', () => {
    const flipped = button.closest('.editorial-project').classList.toggle('is-flipped');
    button.setAttribute('aria-expanded', String(flipped));
  });
}
