for (const button of document.querySelectorAll('.badge-turn')) {
  button.addEventListener('click', () => {
    const turned = button.closest('.editorial-project').classList.toggle('is-turned');
    button.setAttribute('aria-expanded', String(turned));
  });
}

const square = document.querySelector('.skills-shape');
const paths = [...square.querySelectorAll('path')];
const controls = [...document.querySelectorAll('.skill-controls button')];
const selection = document.querySelector('.skills-selection');
const effects = ['has-product', 'has-direction', 'has-development', 'has-ai'];

function updateSkills() {
  const selected = controls.filter((button, index) => {
    const active = button.getAttribute('aria-pressed') === 'true';
    square.classList.toggle(effects[index], active);
    return active;
  });
  selection.textContent = selected.map((button) => button.textContent).join(' + ') || 'No skills selected';
}
for (const button of controls) {
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
    updateSkills();
  });
}
updateSkills();

const vertices = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * 84, y * 37, z * 55])));
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

function hullSide(points) {
  const side = [];
  for (const point of points) {
    while (side.length > 1 && cross(side.at(-2), side.at(-1), point) <= 0) side.pop();
    side.push(point);
  }
  return side.slice(0, -1);
}

function draw(angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const projected = vertices.map(([x, y, z]) => {
    const depth = z * cos - x * sin;
    return { x: 210 + x * cos + z * sin, y: 130 + y * .84 - depth * .54 };
  }).sort((a, b) => a.x - b.x || a.y - b.y);
  const hull = [...hullSide(projected), ...hullSide(projected.reverse())];
  const near = (a, b) => `${(a.x * .91 + b.x * .09).toFixed(1)} ${(a.y * .91 + b.y * .09).toFixed(1)}`;
  const outline = hull.map((point, index) => {
    const before = hull.at(index - 1);
    const after = hull[(index + 1) % hull.length];
    return `${index ? 'L' : 'M'}${near(point, before)} Q${point.x.toFixed(1)} ${point.y.toFixed(1)} ${near(point, after)}`;
  }).join(' ') + 'Z';
  for (const path of paths) path.setAttribute('d', outline);
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pause = document.querySelector('.skills-pause');
let paused = false;
let visible = false;
let frame = 0;

function rotate(time) {
  frame = 0;
  draw(time / 1360 + .55);
  syncRotation();
}

function syncRotation() {
  if (visible && !paused && !reducedMotion.matches && !frame) {
    frame = requestAnimationFrame(rotate);
  } else if (reducedMotion.matches || paused || !visible) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
}

pause.hidden = reducedMotion.matches;
pause.addEventListener('click', () => {
  paused = !paused;
  pause.textContent = paused ? 'Resume rotation' : 'Pause rotation';
  syncRotation();
});
draw(.55);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncRotation();
}).observe(square);
reducedMotion.addEventListener('change', () => {
  pause.hidden = reducedMotion.matches;
  if (reducedMotion.matches) draw(.55);
  syncRotation();
});

const gallery = document.querySelector('.editorial-projects');
const portraits = [...gallery.querySelectorAll('.badge-portrait')];
const desktopPointer = matchMedia('(hover: hover) and (pointer: fine)');

let activePortrait;

function resetHead() {
  if (!activePortrait) return;
  for (const property of ['--head-x', '--head-y', '--head-yaw', '--head-pitch']) {
    activePortrait.style.removeProperty(property);
  }
  activePortrait = undefined;
}

window.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches || !desktopPointer.matches) return;
  let closest;
  let distance = 185;
  let dx = 0;
  let dy = 0;
  for (const portrait of portraits) {
    const bounds = portrait.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    const offset = Math.hypot(x, y);
    if (offset < distance) {
      closest = portrait;
      distance = offset;
      dx = x;
      dy = y;
    }
  }
  if (activePortrait !== closest) resetHead();
  if (!closest) return;
  activePortrait = closest;
  closest.style.setProperty('--head-x', `${dx / 48}px`);
  closest.style.setProperty('--head-y', `${dy / 58}px`);
  closest.style.setProperty('--head-yaw', `${dx / 18}deg`);
  closest.style.setProperty('--head-pitch', `${-dy / 23}deg`);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', resetHead);
reducedMotion.addEventListener('change', resetHead);
desktopPointer.addEventListener('change', resetHead);
