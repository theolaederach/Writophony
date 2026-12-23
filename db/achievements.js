// Function: Succès et badges en base : statistiques des joueurs, déblocage des succès et récupération des récompenses
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const { db } = require("./database.js");
const { ACHIEVEMENTS, TIERS, CATEGORIES, STATS } = require("../Functions/Achievements/list");

// Colonnes de player_stats qu'on peut incrémenter (les noms viennent de cette liste, jamais du client)
// play_seconds (temps de jeu) sert au classement, il n'est pas affiché avec les succès
const STORED_STATS = [...Object.keys(STATS).filter((stat) => stat !== "cosmetics_owned"), "play_seconds"];

// Copie la liste des succès dans la table quests (ajoute les nouveaux, met à jour les existants)
function syncAchievements() {
  const upsert = db.prepare(`
    INSERT INTO quests (code, name, description, money_reward, category, stat, goal, icon, tier, sort_order)
    VALUES (@code, @name, @description, @reward, @category, @stat, @goal, @icon, @tier, @sort_order)
    ON CONFLICT (code) DO UPDATE SET
      name = excluded.name, description = excluded.description, money_reward = excluded.money_reward,
      category = excluded.category, stat = excluded.stat, goal = excluded.goal,
      icon = excluded.icon, tier = excluded.tier, sort_order = excluded.sort_order
  `);
  db.transaction(() => {
    ACHIEVEMENTS.forEach((achievement, index) => upsert.run({ ...achievement, sort_order: index }));
  })();
}
syncAchievements();

const ensureStatsRow = db.prepare("INSERT OR IGNORE INTO player_stats (player_id) VALUES (?)");

// Statistiques d'un joueur (toutes à 0 s'il n'a encore rien fait)
function getStats(playerId) {
  const row = db.prepare("SELECT * FROM player_stats WHERE player_id = ?").get(playerId) ?? {};
  const stats = {};
  for (const stat of STORED_STATS) stats[stat] = row[stat] ?? 0;
  stats.cosmetics_owned = db
    .prepare("SELECT COUNT(*) AS n FROM players_cosmetics WHERE players_id = ?")
    .get(playerId).n;
  return stats;
}

// Ajoute des valeurs aux statistiques d'un joueur : addStats(id, { sentences_written: 3 })
function addStats(playerId, increments) {
  const entries = Object.entries(increments).filter(
    ([stat, value]) => STORED_STATS.includes(stat) && Number.isSafeInteger(value) && value > 0,
  );
  if (!playerId || entries.length === 0) return;

  const sets = entries.map(([stat]) => `${stat} = ${stat} + ?`).join(", ");
  db.transaction(() => {
    ensureStatsRow.run(playerId);
    db.prepare(`UPDATE player_stats SET ${sets} WHERE player_id = ?`).run(
      ...entries.map(([, value]) => value),
      playerId,
    );
  })();
}

// Débloque les succès dont l'objectif est atteint ; retourne ceux qui viennent d'être débloqués
function unlockAchievements(playerId) {
  if (!playerId) return [];
  const stats = getStats(playerId);
  const unlocked = new Set(
    db
      .prepare(
        "SELECT q.code FROM players_quests pq JOIN quests q ON q.id = pq.quests_id WHERE pq.players_id = ?",
      )
      .all(playerId)
      .map((row) => row.code),
  );

  const insert = db.prepare(
    "INSERT OR IGNORE INTO players_quests (players_id, quests_id) SELECT ?, id FROM quests WHERE code = ?",
  );
  const fresh = ACHIEVEMENTS.filter(
    (achievement) => !unlocked.has(achievement.code) && stats[achievement.stat] >= achievement.goal,
  );
  db.transaction(() => {
    for (const achievement of fresh) insert.run(playerId, achievement.code);
  })();

  return fresh.map((achievement) => toPublic(achievement));
}

// Ce qu'on envoie au navigateur pour un succès
function toPublic(achievement, progress = null, state = null) {
  return {
    code: achievement.code,
    name: achievement.name,
    description: achievement.description,
    icon: achievement.icon,
    category: achievement.category,
    tier: achievement.tier,
    tierKey: TIERS[achievement.tier].key,
    tierLabel: TIERS[achievement.tier].label,
    reward: achievement.reward,
    goal: achievement.goal,
    progress: progress === null ? achievement.goal : Math.min(progress, achievement.goal),
    unlocked: state ? Boolean(state.completed_at) : true,
    claimed: state ? state.claimed === 1 : false,
    unlockedAt: state ? state.completed_at ?? null : null,
  };
}

// Tout ce que la page « Succès » affiche pour un joueur
function getAchievementsState(playerId) {
  const stats = getStats(playerId);
  const rows = db
    .prepare(
      "SELECT q.code, pq.completed_at, pq.claimed FROM quests q " +
        "LEFT JOIN players_quests pq ON pq.quests_id = q.id AND pq.players_id = ? " +
        "WHERE q.code IS NOT NULL",
    )
    .all(playerId);
  const byCode = Object.fromEntries(rows.map((row) => [row.code, row]));

  const achievements = ACHIEVEMENTS.map((achievement) =>
    toPublic(achievement, stats[achievement.stat], byCode[achievement.code] ?? {}),
  );
  const unlocked = achievements.filter((a) => a.unlocked);

  return {
    achievements,
    categories: CATEGORIES,
    stats: Object.entries(STATS).map(([key, label]) => ({ key, label, value: stats[key] })),
    unlockedCount: unlocked.length,
    total: achievements.length,
    toClaim: unlocked.filter((a) => !a.claimed).length,
    // Badges : succès débloqués, du plus récent au plus ancien
    badges: unlocked
      .slice()
      .sort((a, b) => String(b.unlockedAt).localeCompare(String(a.unlockedAt)) || b.tier - a.tier),
  };
}

// Récupère les pièces d'un succès débloqué (une seule fois) ; retourne le nombre de pièces versées
function claimAchievement(playerId, code) {
  const achievement = ACHIEVEMENTS.find((a) => a.code === code);
  if (!achievement) throw new Error("Succès introuvable.");

  return db.transaction(() => {
    const result = db
      .prepare(
        "UPDATE players_quests SET claimed = 1 WHERE players_id = ? AND claimed = 0 " +
          "AND quests_id = (SELECT id FROM quests WHERE code = ?)",
      )
      .run(playerId, code);
    if (result.changes === 0) throw new Error("Ce succès n'est pas débloqué ou a déjà été récupéré.");

    db.prepare("UPDATE players SET money = money + ? WHERE id = ?").run(achievement.reward, playerId);
    return achievement.reward;
  })();
}

module.exports = { getStats, addStats, unlockAchievements, getAchievementsState, claimAchievement };
