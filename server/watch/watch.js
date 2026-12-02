// Tells the server a film was played, once per film per visit, so EDS can see
// the link has been used. Nothing about the viewer is sent or kept. Starting
// one film pauses any other that is playing.
const films = [...document.querySelectorAll("video[data-played]")];
for (const film of films) {
  film.addEventListener("play", () => {
    fetch(film.dataset.played, { method: "POST", keepalive: true }).catch(() => {});
  }, { once: true });
  film.addEventListener("play", () => {
    for (const other of films) if (other !== film) other.pause();
  });
}
