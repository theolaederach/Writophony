// Function: Apparence d'un joueur (couleur de l'avatar, cadre et bannière équipés), utilisée partout où son avatar apparaît
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.0

const { get_avatar_color } = require("../db/users.js");
const { getEquippedCosmetics } = require("../db/cosmetics.js");

// Couleur par défaut, stable, calculée à partir du pseudo (tant que le joueur n'en a pas choisi)
function defaultColor(name) {
  let hash = 0;
  for (const char of String(name)) hash = (hash * 31 + char.charCodeAt(0)) % 360;
  return `hsl(${hash}, 55%, 52%)`;
}

// { color, frame, banner } : frame et banner sont les chemins des images (ou null)
function getPlayerLook(userId, name) {
  const { frame, banner } = userId ? getEquippedCosmetics(userId) : { frame: null, banner: null };
  return {
    color: (userId && get_avatar_color(userId)) || defaultColor(name),
    frame: frame ? frame.path : null,
    banner: banner ? banner.path : null,
  };
}

module.exports = { getPlayerLook, defaultColor };
