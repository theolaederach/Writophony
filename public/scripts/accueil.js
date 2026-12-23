// Function: Gère la page d'accueil (créer, rejoindre et actualiser les parties)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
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

function showNotice(text) {
  notice.textContent = text;
  notice.hidden = false;
}

function createGame(isPrivate) {
  socket.emit("createGame", { time_per_round: 60, private: isPrivate }, (res) => {
    if (res.ok) window.location.assign(`/games/${res.gameId}`);
  });
}

document.getElementById("create-game").addEventListener("click", () => createGame(false));
// Partie privée : invisible dans la liste, les amis la rejoignent avec le code ou le QR code
document.getElementById("create-private").addEventListener("click", () => createGame(true));

// Rejoindre avec le code donné par l'hôte (parties publiques ou privées)
document.getElementById("join-code-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = document.getElementById("join-code");
  const code = input.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) {
    showNotice("Entre le code de la partie.");
    input.focus();
    return;
  }
  socket.emit("join_game", code, (res) => {
    if (res.ok) window.location.assign(`/games/${res.gameId}`);
    else showNotice(res.error === "Partie introuvable." ? `Aucune partie avec le code « ${code} ».` : res.error);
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