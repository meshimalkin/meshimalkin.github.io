const projectLinks = [...document.querySelectorAll('[data-project]')];
const previews = [...document.querySelectorAll('[data-preview]')];
const controls = document.querySelector('.preview-controls');
const status = document.querySelector('#project-status');
let selected = 0;

function selectProject(index, announce = false) {
  selected = (index + previews.length) % previews.length;
  for (const [position, preview] of previews.entries()) {
    preview.hidden = position !== selected;
    projectLinks[position].classList.toggle('active', position === selected);
  }
  const name = projectLinks[selected].querySelector('strong').textContent;
  status.textContent = announce
    ? `Preview ${selected + 1} of ${previews.length}: ${name}`
    : `Preview ${selected + 1} of ${previews.length}`;
}

for (const [position, link] of projectLinks.entries()) {
  link.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') selectProject(position);
  });
  link.addEventListener('focus', () => selectProject(position));
}
for (const button of controls.querySelectorAll('button')) {
  button.addEventListener('click', () => selectProject(selected + Number(button.dataset.step), true));
}
controls.hidden = false;
selectProject(0);
