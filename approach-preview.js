const controls = [...document.querySelectorAll('.closing-skills button')];
const previews = document.querySelectorAll('.approach-visual img');

function selectPreview(selected) {
  for (const control of controls) {
    const active = control === selected;
    control.setAttribute('aria-pressed', String(active));
    previews[Number(control.dataset.preview)].hidden = !active;
  }
}

for (const control of controls) {
  control.addEventListener('click', () => selectPreview(control));
  control.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') selectPreview(control);
  });
}
