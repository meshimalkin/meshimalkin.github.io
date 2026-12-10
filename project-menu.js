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
