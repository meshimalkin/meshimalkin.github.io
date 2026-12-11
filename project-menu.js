for (const button of document.querySelectorAll('.flip-portrait')) {
  const front = button.querySelector('.portrait-front');
  const back = button.querySelector('.portrait-back');
  button.addEventListener('click', () => {
    const flipped = button.getAttribute('aria-pressed') === 'true';
    button.setAttribute('aria-pressed', String(!flipped));
    front.setAttribute('aria-hidden', String(!flipped));
    back.setAttribute('aria-hidden', String(flipped));
    if (flipped) {
      button.removeAttribute('aria-describedby');
    } else {
      button.setAttribute('aria-describedby', back.id);
    }
  });
}

const projectLine = document.querySelector('#project-line');
const scrollControls = document.querySelector('.project-scroll-controls');
const [scrollLeft, scrollRight] = scrollControls.querySelectorAll('button');

function updateScrollControls() {
  scrollLeft.setAttribute('aria-disabled', String(projectLine.scrollLeft < 2));
  scrollRight.setAttribute('aria-disabled', String(projectLine.scrollLeft + projectLine.clientWidth >= projectLine.scrollWidth - 2));
}

for (const button of [scrollLeft, scrollRight]) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const [firstNote, secondNote] = projectLine.children;
    const step = secondNote.offsetLeft - firstNote.offsetLeft;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    projectLine.scrollBy({
      left: Number(button.dataset.direction) * step,
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  });
}
scrollControls.hidden = false;
projectLine.addEventListener('scroll', updateScrollControls, { passive: true });
new ResizeObserver(updateScrollControls).observe(projectLine);
updateScrollControls();
