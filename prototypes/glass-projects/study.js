const stage = document.querySelector('.home-intro');
const cover = document.querySelector('.intro-cover');
const folder = document.querySelector('.folder-trigger');
const frame = document.querySelector('.project-frame');
const close = document.querySelector('.frame-close');
const header = document.querySelector('.site-header');
const work = document.querySelector('.work-trigger');
let opener = folder;
const info = frame.querySelector('.scene-project-info');
const caseLink = frame.querySelector('.scene-case-link');
let scene;

function openFrame(moveFocus, trigger = folder) {
  if (!frame.inert) return;
  opener = trigger;
  const bounds = folder.getBoundingClientRect();
  frame.style.setProperty('--reveal-x', (bounds.left + bounds.width / 2) + 'px');
  frame.style.setProperty('--reveal-y', (bounds.top + bounds.height / 2) + 'px');
  frame.inert = false;
  stage.classList.add('frame-open');
  scene?.open();
  folder.setAttribute('aria-expanded', 'true');
  work.setAttribute('aria-expanded', 'true');
  if (moveFocus) close.focus();
  cover.inert = true;
  header.inert = true;
}

function closeFrame() {
  info.open = false;
  cover.inert = false;
  stage.classList.remove('frame-open');
  folder.setAttribute('aria-expanded', 'false');
  work.setAttribute('aria-expanded', 'false');
  header.inert = false;
  opener.focus();
  frame.inert = true;
  scene?.close();
}

folder.addEventListener('pointerenter', (event) => {
  if (event.pointerType === 'mouse') openFrame(false);
});
folder.addEventListener('click', () => openFrame(true));
work.addEventListener('click', () => openFrame(true, work));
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
  current = (index + sheets.length) % sheets.length;
  sheets.forEach((sheet, i) => {
    sheet.dataset.depth = (i - current + sheets.length) % sheets.length;
    sheet.inert = i !== current;
  });
  info.querySelector('dl').replaceChildren(...sheets[current].querySelector('dl').cloneNode(true).children);
  caseLink.href = sheets[current].querySelector('a').href;
  caseLink.setAttribute('aria-label', 'Read case study: ' + sheets[current].getAttribute('aria-label'));
  scene?.select(current);
  position.textContent = (current + 1) + ' / ' + sheets.length;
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

import('./glass-scene.js?v=home-glass').then(({ createGlassScene }) => {
  scene = createGlassScene(frame, sheets);
  scene.select(current);
  if (!frame.inert) scene.open();
  frame.querySelector('.project-stack').setAttribute('aria-hidden', 'true');
  frame.classList.add('has-3d');
}).catch((error) => console.warn('The project scene is using its HTML fallback.', error));
