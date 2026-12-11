for (const note of document.querySelectorAll('.project-pass')) {
  const button = note.querySelector('.flip-portrait');
  const front = note.querySelector('.portrait-front');
  const back = note.querySelector('.portrait-back');
  let hovering = false;
  let pinned = false;

  function updateDetails() {
    const shown = hovering || pinned;
    button.setAttribute('aria-pressed', String(shown));
    front.setAttribute('aria-hidden', String(shown));
    back.setAttribute('aria-hidden', String(!shown));
    if (shown) {
      button.setAttribute('aria-describedby', back.id);
    } else {
      button.removeAttribute('aria-describedby');
    }
  }

  note.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    hovering = true;
    updateDetails();
  });
  note.addEventListener('pointerleave', () => {
    hovering = false;
    updateDetails();
  });
  button.addEventListener('click', () => {
    pinned = button.getAttribute('aria-pressed') !== 'true';
    hovering = false;
    updateDetails();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || (!hovering && !pinned)) return;
    hovering = false;
    pinned = false;
    updateDetails();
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
