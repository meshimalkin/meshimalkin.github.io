const story = document.querySelector('[data-ux-story]');
const stage = story.querySelector('[data-ux-stage]');
const display = story.querySelector('[data-ux-display]');
const steps = [...story.querySelectorAll('[data-ux-step]')];
const frames = steps.map(step => step.querySelector('[data-ux-frame]'));
const jumpButtons = [...story.querySelectorAll('[data-ux-jump]')];
const enhanced = matchMedia('(min-width: 901px) and (prefers-reduced-motion: no-preference)');
let active = -1;
let pending = 0;

function selectStep(index) {
  if (index === active) return;
  active = index;
  for (const [position, frame] of frames.entries()) {
    const selected = position === index;
    const visible = !enhanced.matches || selected;
    frame.classList.toggle('is-current', enhanced.matches && selected);
    if (visible) frame.removeAttribute('aria-hidden');
    else frame.setAttribute('aria-hidden', 'true');
    frame.inert = !visible;
    steps[position].toggleAttribute('data-current', selected);
    if (selected) jumpButtons[position].setAttribute('aria-current', 'step');
    else jumpButtons[position].removeAttribute('aria-current');
  }
}

function comparisonLandingLine() {
  const stickyTop = parseFloat(getComputedStyle(stage).top);
  return enhanced.matches ? stickyTop + 12 : stickyTop + stage.offsetHeight + 12;
}

function updateComparisonStep() {
  pending = 0;
  const readingLine = Math.max(comparisonLandingLine() + 12, Math.min(innerHeight * .56, 520));
  let current = 0;
  for (const [index, step] of steps.entries()) {
    if (step.getBoundingClientRect().top > readingLine) break;
    current = index;
  }
  selectStep(current);
}

function followScroll() {
  if (!pending) pending = requestAnimationFrame(updateComparisonStep);
}

function setLayout() {
  story.classList.toggle('is-enhanced', enhanced.matches);
  display.hidden = !enhanced.matches;
  frames.forEach((frame, index) => {
    (enhanced.matches ? display : steps[index]).append(frame);
  });
  active = -1;
  followScroll();
}

for (const [index, button] of jumpButtons.entries()) {
  button.addEventListener('click', () => {
    const top = window.scrollY + steps[index].getBoundingClientRect().top - comparisonLandingLine();
    window.scrollTo({ top, behavior: 'instant' });
    selectStep(index);
    followScroll();
  });
}
stage.hidden = false;
enhanced.addEventListener('change', setLayout);
window.addEventListener('scroll', followScroll, { passive: true });
window.addEventListener('resize', followScroll);
setLayout();

const motion = document.querySelector('[data-workspace-motion]');
const stills = document.querySelector('[data-workspace-stills]');
const clip = motion.querySelector('video');
const sticky = motion.querySelector('figure');
const phases = [...motion.querySelectorAll('button[data-frame]')];
const workspaceFps = 24;
const motionPreference = matchMedia('(min-width: 640px) and (prefers-reduced-motion: no-preference)');
let clipRequested = false;
let motionFrame = 0;
let activePhase = -1;

function workspaceScrollBounds() {
  return {
    start: window.scrollY + motion.getBoundingClientRect().top - parseFloat(getComputedStyle(sticky).top),
    distance: motion.offsetHeight - sticky.offsetHeight
  };
}

function seekWorkspace() {
  motionFrame = 0;
  if (motion.hidden || !clip.duration) return;
  const { start, distance } = workspaceScrollBounds();
  const progress = Math.max(0, Math.min(1, (window.scrollY - start) / distance));
  const phase = Math.min(phases.length - 1, Math.floor(progress * phases.length));
  if (phase !== activePhase) {
    phases[activePhase]?.removeAttribute('aria-current');
    phases[phase].setAttribute('aria-current', 'step');
    activePhase = phase;
  }
  const time = Math.min(clip.duration - 1 / workspaceFps, progress * clip.duration);
  if (!clip.seeking && Math.abs(clip.currentTime - time) >= .5 / workspaceFps) clip.currentTime = time;
}

function followWorkspace() {
  if (!motion.hidden && !motionFrame) motionFrame = requestAnimationFrame(seekWorkspace);
}

function showWorkspaceMotion() {
  const ready = motionPreference.matches && clip.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && !clip.error;
  motion.hidden = !ready;
  stills.hidden = ready;
  followWorkspace();
}

async function loadWorkspaceMotion() {
  if (!motionPreference.matches || clipRequested) return;
  clipRequested = true;
  try {
    const response = await fetch(clip.dataset.src);
    if (response.ok) clip.src = URL.createObjectURL(await response.blob());
  } catch {
    showWorkspaceMotion();
  }
}

const nearbyWorkspace = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) loadWorkspaceMotion();
}, { rootMargin: '800px 0px' });
nearbyWorkspace.observe(stills);

motionPreference.addEventListener('change', () => {
  if (stills.getBoundingClientRect().top < innerHeight + 800) loadWorkspaceMotion();
  showWorkspaceMotion();
});
for (const button of phases) {
  button.addEventListener('click', () => {
    const { start, distance } = workspaceScrollBounds();
    const progress = Number(button.dataset.frame) / (workspaceFps * clip.duration);
    window.scrollTo({ top: start + distance * progress, behavior: 'instant' });
    followWorkspace();
  });
}
clip.addEventListener('loadeddata', showWorkspaceMotion);
clip.addEventListener('error', showWorkspaceMotion);
clip.addEventListener('seeked', followWorkspace);
window.addEventListener('scroll', followWorkspace, { passive: true });
window.addEventListener('resize', followWorkspace);

const systemStates = document.querySelector('[data-system-states]');
const statusChoices = systemStates.querySelector('.system-statuses');
const statusButtons = [...statusChoices.querySelectorAll('button')];
const statusExamples = statusButtons.map(button => document.getElementById(button.getAttribute('aria-controls')));

function showStatus(selected) {
  for (const [index, button] of statusButtons.entries()) {
    const active = button === selected;
    button.setAttribute('aria-pressed', String(active));
    statusExamples[index].hidden = !active;
  }
}

for (const button of statusButtons) {
  button.addEventListener('click', () => showStatus(button));
}
showStatus(statusButtons[0]);
statusChoices.hidden = false;
