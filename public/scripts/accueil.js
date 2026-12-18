// Function: Gère la page d'accueil (créer, rejoindre et actualiser les parties)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.1

// Message laissé par la page d'une partie (salon fermé par l'hôte, partie introuvable…)
const notice = document.getElementById("notice");
const pending = sessionStorage.getItem("writophony-notice");
if (pending) {
  sessionStorage.removeItem("writophony-notice");
  notice.textContent = pending;
  notice.hidden = false;
}

document.getElementById("create-game").addEventListener("click", () => {
  socket.emit("createGame", { time_per_round: 60 }, (res) => {
    if (res.ok) window.location.assign(`/games/${res.gameId}`);
  });
});

document.getElementById("refresh").addEventListener("click", () => location.reload());

document.querySelectorAll("[data-join]").forEach((btn) => {
  btn.addEventListener("click", () => {
    socket.emit("join_game", btn.dataset.join, (res) => {
      if (res.ok) window.location.assign(`/games/${res.gameId}`);
      else {
        notice.textContent = res.error;
        notice.hidden = false;
      }
    });
  });
});