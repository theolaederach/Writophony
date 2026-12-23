// Function: Récupère l'état de la boutique et de l'inventaire d'un joueur (pièces, boutique, inventaire, équipement)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.0

const { getAllCosmetics, getInventory, getEquippedCosmetics } = require('../db/cosmetics');
const { get_money } = require('../db/users');

module.exports = function getCosmeticsState(playerId) {
  return {
    newMoney: get_money(playerId),
    shop: getAllCosmetics(playerId),
    inventory: getInventory(playerId),
    equipped: getEquippedCosmetics(playerId),
  };
}
