// Function: Ouvre la base de données SQLite et crée ou met à jour les tables nécessaires
// Author: theolaederach, NPone29, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.1

const Database = require("better-sqlite3");
const { readFileSync, existsSync } = require("node:fs");
const path = require("node:path");

const DB_PATH = path.join(__dirname, "src/writophony.db");
const SCHEMA_PATH = path.join(__dirname, "src/create_database.sql");
const MODES_PATH = path.join(__dirname, "src/game_modes.sql");

// Ajoute à une table existante les colonnes qui lui manquent ({ nom: "TYPE" })
function addMissingColumns(db, table, columns) {
  const existing = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
  for (const [name, type] of Object.entries(columns)) {
    if (!existing.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }
}

/**
 * Open the database and create the schema only if the file did not exist.
 *
 * Args :
 *     dbPath (string): path of the SQLite file.
 *
 * Return :
 *     The database connection (Database)
 */
function openDatabase(dbPath) {
  const isNew = !existsSync(dbPath);

  // open (or create) the file
  const db = new Database(dbPath);

  // must be set on every connection, otherwise foreign keys are ignored
  db.pragma("foreign_keys = ON");

  // run the schema only on a fresh database
  if (isNew) {
    db.exec(readFileSync(SCHEMA_PATH, "utf8"));
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
      player_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires_at ON auth_sessions (expires_at);
  `);

  // Couleur de l'avatar choisie dans le profil (ajoutée aux bases déjà existantes)
  const columns = db.prepare("PRAGMA table_info(players)").all().map((c) => c.name);
  if (!columns.includes("avatar_color")) {
    db.exec("ALTER TABLE players ADD COLUMN avatar_color TEXT");
  }

  // Mots et memes des modes de jeu (ajoutés aux bases déjà existantes)
  db.exec(readFileSync(MODES_PATH, "utf8"));

  // Succès et badges : statistiques des joueurs et colonnes ajoutées aux tables des quêtes
  db.exec(`
    CREATE TABLE IF NOT EXISTS player_stats (
      player_id         INTEGER PRIMARY KEY,
      sentences_written INTEGER NOT NULL DEFAULT 0,
      games_played      INTEGER NOT NULL DEFAULT 0,
      games_hosted      INTEGER NOT NULL DEFAULT 0,
      likes_received    INTEGER NOT NULL DEFAULT 0,
      votes_given       INTEGER NOT NULL DEFAULT 0,
      best_messages     INTEGER NOT NULL DEFAULT 0,
      best_stories      INTEGER NOT NULL DEFAULT 0,
      coins_earned      INTEGER NOT NULL DEFAULT 0,
      play_seconds      INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (player_id) REFERENCES players (id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS quests (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      name             TEXT NOT NULL UNIQUE,
      description      TEXT,
      money_reward     INTEGER CHECK (money_reward IS NULL OR money_reward >= 0),
      cosmetics_reward INTEGER REFERENCES cosmetics (id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS players_quests (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      players_id   INTEGER NOT NULL REFERENCES players (id) ON DELETE CASCADE,
      quests_id    INTEGER NOT NULL REFERENCES quests (id) ON DELETE CASCADE,
      completed_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (players_id, quests_id)
    );
  `);
  addMissingColumns(db, "quests", {
    code: "TEXT",
    category: "TEXT",
    stat: "TEXT",
    goal: "INTEGER",
    icon: "TEXT",
    tier: "INTEGER",
    sort_order: "INTEGER",
  });
  // Temps de jeu (classement), ajouté aux bases déjà existantes
  addMissingColumns(db, "player_stats", {
    play_seconds: "INTEGER NOT NULL DEFAULT 0",
  });
  addMissingColumns(db, "players_quests", {
    claimed: "INTEGER NOT NULL DEFAULT 0",
  });
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_quests_code ON quests (code)");

  return db;
}

module.exports = { db: openDatabase(DB_PATH) };
