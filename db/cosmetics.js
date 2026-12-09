const { db } = require("./database.js");

function getAllCosmetics(player_id) {
  const all_cosmetics = database
    .prepare(
      // fonction qui va renvoyer 0 ou 1
      "SELECT c.name, c.price, c.path, c.type, c.rarity",
      "CASE WHEN EXISTS (SELECT 1 FROM players_cosmetics pc",
      "WHERE pc.cosmetics_id = c.id AND pc.players_id = ?)",
      "THEN 1 ELSE 0 END AS possession FROM cosmetics c;",
    )
    .get(player_id);
  if (all_cosmetics) {
    return all_cosmetics;
  }
}

function buyCosmetics(player_id, cosmetics_id) {}

module.exports = { getAllCosmetics };
