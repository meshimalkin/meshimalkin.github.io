const stage = document.querySelector('.home-intro');
const cover = document.querySelector('.intro-cover');
const folder = document.querySelector('.folder-trigger');
const frame = document.querySelector('.project-frame');
const close = document.querySelector('.frame-close');

function openFrame(moveFocus) {
  frame.inert = false;
  stage.classList.add('frame-open');
  folder.setAttribute('aria-expanded', 'true');
  if (moveFocus) close.focus();
  cover.inert = true;
}

function closeFrame() {
  cover.inert = false;
  stage.classList.remove('frame-open');
  folder.setAttribute('aria-expanded', 'false');
  folder.focus();
  frame.inert = true;
}

folder.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') openFrame(false);
});
folder.addEventListener('click', () => openFrame(true));
close.addEventListener('click', closeFrame);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !frame.inert) closeFrame();
});

const sheets = [...frame.querySelectorAll('.project-sheet')];
const previous = frame.querySelector('.previous-project');
const next = frame.querySelector('.next-project');
const position = frame.querySelector('.project-position');
let current = 0;
let wheelDistance = 0;
let lastWheel = -Infinity;
let lastAdvance = -Infinity;

function showProject(index) {
  current = Math.min(sheets.length - 1, Math.max(0, index));
  sheets.forEach((sheet, i) => {
    sheet.dataset.depth = (i - current + sheets.length) % sheets.length;
    sheet.inert = i !== current;
  });
  position.textContent = (current + 1) + ' / ' + sheets.length;
  previous.disabled = current === 0;
  next.disabled = current === sheets.length - 1;
}

previous.addEventListener('click', () => showProject(current - 1));
next.addEventListener('click', () => showProject(current + 1));
frame.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showProject(current + (event.key === 'ArrowRight' ? 1 : -1));
});
stage.addEventListener('wheel', (event) => {
  if (frame.inert || event.ctrlKey) return;
  event.preventDefault();
  const now = performance.now();
  const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  if (now - lastWheel > 170 || Math.sign(wheelDistance) !== Math.sign(delta)) wheelDistance = 0;
  lastWheel = now;
  if (now - lastAdvance < 520) return;
  wheelDistance += delta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
  if (Math.abs(wheelDistance) < 32) return;
  showProject(current + Math.sign(wheelDistance));
  wheelDistance = 0;
  lastAdvance = now;
}, { passive: false });
showProject(0);

const world = frame.querySelector('.project-world');
const canTilt = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

function resetView() {
  world.style.removeProperty('--view-pitch');
  world.style.removeProperty('--view-yaw');
}

frame.addEventListener('pointermove', (event) => {
  if (!canTilt.matches || event.pointerType !== 'mouse') return;
  const bounds = frame.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  world.style.setProperty('--view-pitch', (-y * 16).toFixed(2) + 'deg');
  world.style.setProperty('--view-yaw', (x * 13).toFixed(2) + 'deg');
});
frame.addEventListener('pointerleave', resetView);
close.addEventListener('click', resetView);
canTilt.addEventListener('change', resetView);
