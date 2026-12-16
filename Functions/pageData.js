// Function: Données communes aux pages (joueur, boutique, inventaire)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.0

const { get_money } = require("../db/users.js");
const { getAllCosmetics, getInventory, getEquippedCosmetics } = require("../db/cosmetics.js");

module.exports = function getPageData(user) {
  return {
    player: { name: user.name, money: get_money(user.id), ...getEquippedCosmetics(user.id) },
    shop: getAllCosmetics(user.id),
    inventory: getInventory(user.id),
  };
};
