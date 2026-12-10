const film = document.querySelector('.film-media video');
const playFilm = document.querySelector('.play-film');

film.controls = false;
playFilm.hidden = false;
playFilm.addEventListener('click', async () => {
  film.controls = true;
  try {
    await film.play();
  } catch {
    playFilm.hidden = true;
    film.focus();
  }
});
film.addEventListener('play', () => {
  if (document.activeElement === playFilm) film.focus({ preventScroll: true });
  playFilm.hidden = true;
});
