const { db } = require("./database.js");

function getAllCosmetics(player_id) {
  const all_cosmetics = db

    .prepare(
      // fonction qui va renvoyer 0 ou 1
      "SELECT c.id, c.name, c.price, c.path, c.type, c.rarity, " +
        "CASE WHEN EXISTS ( SELECT 1 FROM players_cosmetics pc " +
        "JOIN players p ON p.id = pc.players_id " +
        "WHERE pc.cosmetics_id = c.id AND p.id = ? ) " +
        "THEN 1 ELSE 0 END AS possession FROM cosmetics c " +
        "ORDER BY c.rarity ASC, c.price ASC;",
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

function getInventory(player_id) {
  return db
    .prepare(
      "SELECT c.id, c.name, c.path, c.type, c.rarity, " +
        "CASE WHEN (c.type = 1 AND p.frame_id = c.id) " +
        "OR (c.type = 2 AND p.banner_id = c.id) " +
        "THEN 1 ELSE 0 END AS equiped " +
        "FROM players_cosmetics pc " +
        "JOIN cosmetics c ON c.id = pc.cosmetics_id " +
        "JOIN players p ON p.id = pc.players_id " +
        "WHERE pc.players_id = ?",
    )
    .all(player_id);
}

function getEquippedCosmetics(player_id) {
  const equipped = db
    .prepare(
      "SELECT frame.id AS frame_id, frame.name AS frame_name, frame.path AS frame_path, " +
        "banner.id AS banner_id, banner.name AS banner_name, banner.path AS banner_path " +
        "FROM players p " +
        "LEFT JOIN cosmetics frame ON frame.id = p.frame_id AND frame.type = 1 " +
        "LEFT JOIN cosmetics banner ON banner.id = p.banner_id AND banner.type = 2 " +
        "WHERE p.id = ?",
    )
    .get(player_id);

  return {
    frame:
      equipped && equipped.frame_id
        ? {
            id: equipped.frame_id,
            name: equipped.frame_name,
            path: equipped.frame_path,
          }
        : null,
    banner:
      equipped && equipped.banner_id
        ? {
            id: equipped.banner_id,
            name: equipped.banner_name,
            path: equipped.banner_path,
          }
        : null,
  };
}

function equipCosmetic(player_id, cosmetics_id) {
  return db.transaction(() => {
    const cosmetic = db
      .prepare(
        "SELECT c.type FROM cosmetics c " +
          "JOIN players_cosmetics pc ON pc.cosmetics_id = c.id " +
          "WHERE pc.players_id = ? AND c.id = ?",
      )
      .get(player_id, cosmetics_id);

    if (!cosmetic) {
      throw new Error("Cosmetic not owned by player");
    }

    if (cosmetic.type === 1) {
      db.prepare("UPDATE players SET frame_id = ? WHERE id = ?").run(
        cosmetics_id,
        player_id,
      );
    } else if (cosmetic.type === 2) {
      db.prepare("UPDATE players SET banner_id = ? WHERE id = ?").run(
        cosmetics_id,
        player_id,
      );
    } else {
      throw new Error("Unsupported cosmetic type");
    }
  })();
}

module.exports = {
  getAllCosmetics,
  buyCosmetics,
  getInventory,
  getEquippedCosmetics,
  equipCosmetic,
};
