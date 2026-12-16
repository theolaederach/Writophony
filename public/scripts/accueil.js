// Function: Gère la page d'accueil (créer, rejoindre et actualiser les parties)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.0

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
      else console.error(res.error); // à afficher dans la page plus tard
    });
  });
});