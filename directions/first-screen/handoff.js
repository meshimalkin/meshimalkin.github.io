const viewButtons = [...document.querySelectorAll('[data-view]')];
const screens = document.querySelectorAll('[data-screen]');

for (const button of viewButtons) {
  button.addEventListener('click', () => {
    for (const control of viewButtons) {
      control.setAttribute('aria-pressed', String(control === button));
    }
    for (const screen of screens) {
      screen.hidden = screen.dataset.screen !== button.dataset.view;
    }
  });
}
