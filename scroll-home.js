const identity = document.querySelector('.identity-contact');
const nameButton = identity.querySelector('button');
const email = identity.querySelector('.identity-email');
let overName = false;
let pinned = false;

function renderEmail() {
  email.hidden = !(overName || pinned);
  nameButton.setAttribute('aria-expanded', String(!email.hidden));
}

function closeEmail() {
  overName = false;
  pinned = false;
  renderEmail();
}

identity.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse') return;
  overName = true;
  renderEmail();
});
identity.addEventListener('pointerleave', () => {
  overName = false;
  if (email.contains(document.activeElement)) pinned = true;
  renderEmail();
});
nameButton.addEventListener('click', () => {
  if (pinned) closeEmail();
  else {
    pinned = true;
    renderEmail();
  }
});
identity.addEventListener('focusout', (event) => {
  if (!identity.contains(event.relatedTarget)) closeEmail();
});
document.addEventListener('pointerdown', (event) => {
  if (!identity.contains(event.target)) closeEmail();
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || email.hidden) return;
  const focusWasInside = identity.contains(document.activeElement);
  closeEmail();
  if (focusWasInside) nameButton.focus();
});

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
