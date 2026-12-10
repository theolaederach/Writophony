const { db } = require("./database.js");

function getAllCosmetics(player_id) {
  const all_cosmetics = db

    .prepare(
      // fonction qui va renvoyer 0 ou 1
      "SELECT c.id, c.name, c.price, c.path, c.type, c.rarity, " +
        "CASE WHEN EXISTS ( SELECT 1 FROM players_cosmetics pc " +
        "JOIN players p ON p.id = pc.players_id " +
        "WHERE pc.cosmetics_id = c.id AND p.id = ? ) " +
        "THEN 1 ELSE 0 END AS possession FROM cosmetics c;",
    )
    .all(player_id);
  if (all_cosmetics) {
    //all_cosmetics_formated;
    return all_cosmetics;
  }
}

function buyCosmetics(player_id, cosmetics_id) {
  // Check possession
  const possession = db
    .prepare(
      "SELECT 1 FROM players_cosmetics WHERE players_id = ? AND cosmetics_id = ?",
    )
    .get(player_id, cosmetics_id);
  if (possession) {
    throw new Error("Cosmetic already owned by player");
  }
  // Get price
  const cosmetic = db
    .prepare("SELECT price FROM cosmetics WHERE id = ?")
    .get(cosmetics_id);
  if (!cosmetic) {
    throw new Error("Cosmetic not found");
  }
  const price = cosmetic.price;
  // Check money
  const currentMoney = db
    .prepare("SELECT money FROM players WHERE id = ?")
    .get(player_id);
  if (!currentMoney || currentMoney.money < price) {
    throw new Error("Not enough money");
  }
  // Deduct money
  db.prepare("UPDATE players SET money = money - ? WHERE id = ?").run(
    price,
    player_id,
  );
  // Insert into relation
  db.prepare(
    "INSERT INTO players_cosmetics(players_id, cosmetics_id) VALUES (?,?)",
  ).run(player_id, cosmetics_id);
}

module.exports = { getAllCosmetics, buyCosmetics };
