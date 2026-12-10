const duration = document.querySelector('#duration');
const readout = document.querySelector('#readout');
const run = document.querySelector('#run');
const balloon = document.querySelector('.balloon');
const status = document.querySelector('#flight-status');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let animation;

duration.addEventListener('input', () => {
  readout.value = `${Number(duration.value).toFixed(1)} s`;
});

run.addEventListener('click', () => {
  animation?.cancel();
  status.textContent = '';
  const seconds = Number(duration.value);
  const destination = { left: '90%', top: '72%' };
  const path = reduceMotion.matches
    ? [destination, destination]
    : Array.from({ length: 17 }, (_, step) => {
        const progress = step / 16;
        return {
          left: `${10 + 80 * progress}%`,
          top: `${72 - 50 * Math.sqrt(1 - (2 * progress - 1) ** 2)}%`,
        };
      });
  animation = balloon.animate(path, {
    duration: reduceMotion.matches ? 1 : seconds * 1000,
    easing: 'ease-in-out',
    fill: 'forwards',
  });
  animation.onfinish = () => {
    status.textContent = `Flight complete. Flight time: ${seconds.toFixed(1)} seconds.`;
  };
});
