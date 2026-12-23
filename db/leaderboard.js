// Function: Classements des joueurs (likes, pièces, parties, temps de jeu…) calculés à partir de la base
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const { db } = require("./database.js");

// Catégories du classement, dans l'ordre d'affichage.
// value : expression SQL de la valeur classée (écrite ici, jamais reçue du client)
// format : "number" ou "duration" (secondes affichées en h / min)
const CATEGORIES = {
  likes: { label: "Likes reçus", icon: "👍", value: "COALESCE(s.likes_received, 0)", format: "number" },
  money: { label: "Pièces d'or", icon: "💰", value: "p.money", format: "number" },
  games: { label: "Parties jouées", icon: "🎮", value: "COALESCE(s.games_played, 0)", format: "number" },
  time: { label: "Temps de jeu", icon: "⏱️", value: "COALESCE(s.play_seconds, 0)", format: "duration" },
  hosted: { label: "Parties hostées", icon: "👑", value: "COALESCE(s.games_hosted, 0)", format: "number" },
  sentences: { label: "Phrases écrites", icon: "✏️", value: "COALESCE(s.sentences_written, 0)", format: "number" },
  best: { label: "Phrases les plus likées", icon: "💬", value: "COALESCE(s.best_messages, 0)", format: "number" },
  earned: { label: "Pièces gagnées en partie", icon: "🪙", value: "COALESCE(s.coins_earned, 0)", format: "number" },
  achievements: {
    label: "Succès débloqués",
    icon: "🏆",
    value: "(SELECT COUNT(*) FROM players_quests pq WHERE pq.players_id = p.id)",
    format: "number",
  },
  cosmetics: {
    label: "Cosmétiques possédés",
    icon: "🎨",
    value: "(SELECT COUNT(*) FROM players_cosmetics pc WHERE pc.players_id = p.id)",
    format: "number",
  },
};

const DEFAULT_CATEGORY = "likes";

// Une requête préparée par catégorie : rang (ex æquo = même rang) de chaque joueur
const queries = Object.fromEntries(
  Object.entries(CATEGORIES).map(([key, { value }]) => [
    key,
    db.prepare(`
      SELECT id, name, value, RANK() OVER (ORDER BY value DESC) AS rank
      FROM (
        SELECT p.id, p.name, ${value} AS value
        FROM players p
        LEFT JOIN player_stats s ON s.player_id = p.id
      )
      ORDER BY value DESC, name COLLATE NOCASE
    `),
  ]),
);

/**
 * Classement d'une catégorie.
 *
 * Args :
 *     category (string): clé de CATEGORIES (catégorie par défaut si inconnue).
 *     playerId (number): joueur connecté, dont on renvoie aussi la place.
 *     limit (number): nombre de joueurs affichés.
 *
 * Return :
 *     { category, categories, top: [{ id, name, value, rank }], me: { value, rank } | null, players }
 *     Seuls les joueurs avec une valeur > 0 sont classés.
 */
function getLeaderboard(category, playerId, limit = 20) {
  const key = Object.hasOwn(CATEGORIES, category) ? category : DEFAULT_CATEGORY;
  const ranked = queries[key].all().filter((row) => row.value > 0);
  const mine = ranked.find((row) => row.id === playerId);

  return {
    category: key,
    categories: Object.entries(CATEGORIES).map(([k, c]) => ({ key: k, label: c.label, icon: c.icon })),
    label: CATEGORIES[key].label,
    icon: CATEGORIES[key].icon,
    format: CATEGORIES[key].format,
    top: ranked.slice(0, limit),
    me: mine ? { value: mine.value, rank: mine.rank } : null,
    players: ranked.length,
  };
}

module.exports = { getLeaderboard, CATEGORIES };
