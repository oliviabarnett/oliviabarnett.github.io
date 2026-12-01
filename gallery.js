const gallery = document.querySelector(".art-grid");
const viewer = document.querySelector(".art-viewer");
const fullArtwork = new Image();
fullArtwork.alt = "";
viewer.append(fullArtwork);

let openedFrom;
gallery.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || typeof viewer.showModal !== "function") return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  openedFrom = link;
  fullArtwork.alt = link.querySelector("img").alt;
  fullArtwork.src = link.href;
  viewer.showModal();
});

viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});

viewer.addEventListener("close", () => {
  if (viewer.open) return;
  fullArtwork.removeAttribute("src");
  openedFrom?.focus({ preventScroll: true });
});
