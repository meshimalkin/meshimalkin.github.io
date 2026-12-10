const film = document.querySelector('.film-media video');
const playFilm = document.querySelector('.play-film');

playFilm.hidden = false;
playFilm.addEventListener('click', async () => {
  try {
    await film.play();
  } catch {
    film.focus();
  }
});
film.addEventListener('play', () => {
  if (document.activeElement === playFilm) film.focus({ preventScroll: true });
  playFilm.hidden = true;
});
