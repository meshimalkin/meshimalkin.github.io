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
