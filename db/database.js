// Function: Ouvre la base de données SQLite et crée ou met à jour les tables nécessaires
// Author: theolaederach, NPone29
// Date: 18/12/2026
// Version: 1.1

const Database = require("better-sqlite3");
const { readFileSync, existsSync } = require("node:fs");
const path = require("node:path");

const DB_PATH = path.join(__dirname, "src/writophony.db");
const SCHEMA_PATH = path.join(__dirname, "src/create_database.sql");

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

  return db;
}

module.exports = { db: openDatabase(DB_PATH) };
