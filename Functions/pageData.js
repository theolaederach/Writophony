// Function: Données communes aux pages (joueur, boutique, inventaire)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.0

const { get_money } = require("../db/users.js");
const { getAllCosmetics, getInventory, getEquippedCosmetics } = require("../db/cosmetics.js");
const { getPlayerLook } = require("./playerLook");
const config = require("./Game/config");
const { getAchievementsState } = require("../db/achievements.js");

module.exports = function getPageData(user) {
  const achievements = getAchievementsState(user.id);
  const stat = (key) => achievements.stats.find((s) => s.key === key)?.value ?? 0;
  return {
    // Résumé affiché dans le profil (le détail est chargé par /achievements)
    achievements: {
      gamesPlayed: stat("games_played"),
      likes: stat("likes_received"),
      unlocked: achievements.unlockedCount,
      total: achievements.total,
      toClaim: achievements.toClaim,
      badges: achievements.badges.slice(0, 8),
    },
    player: {
      name: user.name,
      money: get_money(user.id),
      ...getEquippedCosmetics(user.id),
      // Couleur de l'avatar (rond avec la première lettre du pseudo)
      color: getPlayerLook(user.id, user.name).color,
    },
    avatarColors: config.AVATAR_COLORS,
    shop: getAllCosmetics(user.id),
    inventory: getInventory(user.id),
  };
};
