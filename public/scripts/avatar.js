// Function: Avatar d'un joueur, le même partout : rond de couleur avec la première lettre du pseudo et le cadre équipé
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.0

// Couleur par défaut (même calcul que le serveur) quand le joueur n'en a pas choisi
function defaultAvatarColor(name) {
  let hash = 0;
  for (const char of String(name)) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return `hsl(${hash}, 55%, 52%)`;
}

// look = { color, frame } (frame : chemin de l'image du cadre, ou null)
function createPlayerAvatar(name, look, className) {
  const avatar = document.createElement("span");
  avatar.className = `player-avatar ${className || ""}`.trim();
  avatar.setAttribute("aria-hidden", "true");
  avatar.style.setProperty("--player-color", look?.color || defaultAvatarColor(name));

  const letter = document.createElement("span");
  letter.className = "player-avatar-letter";
  letter.textContent = String(name).charAt(0).toUpperCase();
  avatar.append(letter);

  if (look?.frame) {
    avatar.classList.add("has-frame");
    const frame = document.createElement("img");
    frame.className = "player-avatar-frame";
    frame.src = `/assets/cosmetics/${look.frame}`;
    frame.alt = "";
    avatar.append(frame);
  }
  return avatar;
}

// Met à jour un avatar déjà présent dans la page (barre du haut, profil) après un changement
function updatePlayerAvatar(avatar, look) {
  if (look.color) avatar.style.setProperty("--player-color", look.color);
  if (look.frame === undefined) return;
  avatar.querySelector(".player-avatar-frame")?.remove();
  avatar.classList.toggle("has-frame", Boolean(look.frame));
  if (look.frame) {
    const frame = document.createElement("img");
    frame.className = "player-avatar-frame";
    frame.src = `/assets/cosmetics/${look.frame}`;
    frame.alt = "";
    avatar.append(frame);
  }
}
