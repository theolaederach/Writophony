// Function: Gestion des joueurs en base : comptes, mots de passe, pièces et couleur de l'avatar
// Author: theolaederach, NPone29, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.1

const crypto = require("node:crypto");
const { promisify } = require("node:util");
const bcrypt = require("bcryptjs");
const { db } = require("./database.js");

const scrypt = promisify(crypto.scrypt);
const PASSWORD_KEY_LENGTH = 64;

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const derivedKey = await scrypt(password, salt, PASSWORD_KEY_LENGTH);
  return `scrypt$${salt.toString("hex")}$${derivedKey.toString("hex")}`;
}

function safeEqual(first, second) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);
  return (
    firstBuffer.length === secondBuffer.length &&
    crypto.timingSafeEqual(firstBuffer, secondBuffer)
  );
}

async function verifyPassword(password, storedValue) {
  if (typeof storedValue !== "string") {
    return { valid: false, needsRehash: false };
  }

  const scryptMatch = /^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/i.exec(
    storedValue,
  );
  if (scryptMatch) {
    const salt = Buffer.from(scryptMatch[1], "hex");
    const expectedKey = Buffer.from(scryptMatch[2], "hex");
    const actualKey = await scrypt(password, salt, expectedKey.length);
    return {
      valid: crypto.timingSafeEqual(actualKey, expectedKey),
      needsRehash: false,
    };
  }

  if (/^\$2[aby]\$\d{2}\$/.test(storedValue)) {
    const valid = await bcrypt.compare(password, storedValue);
    return { valid, needsRehash: valid };
  }

  if (storedValue.startsWith("scrypt$") || storedValue.startsWith("$2")) {
    return { valid: false, needsRehash: false };
  }

  return { valid: safeEqual(password, storedValue), needsRehash: true };
}

function createPlayers(database) {
  return {
    async createPlayer(name, password) {
      const passwordHash = await hashPassword(password);
      try {
        const result = database
          .prepare("INSERT INTO players (name, password_hash) VALUES (?, ?)")
          .run(name, passwordHash);
        return Number(result.lastInsertRowid);
      } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
          throw new Error("name already taken");
        }
        throw error;
      }
    },

    async checkLogin(name, password) {
      const player = database
        .prepare("SELECT id, name, password_hash FROM players WHERE name = ?")
        .get(name);
      if (!player) {
        return null;
      }

      const result = await verifyPassword(password, player.password_hash);
      if (!result.valid) {
        return null;
      }

      if (result.needsRehash) {
        const passwordHash = await hashPassword(password);
        database
          .prepare("UPDATE players SET password_hash = ? WHERE id = ?")
          .run(passwordHash, player.id);
      }

      return { id: player.id, name: player.name };
    },

    createSession(tokenHash, playerId, expiresAt) {
      database
        .prepare(
          "INSERT INTO auth_sessions (token_hash, player_id, expires_at) VALUES (?, ?, ?)",
        )
        .run(tokenHash, playerId, expiresAt);
    },

    getSession(tokenHash, now = Date.now()) {
      const session = database
        .prepare(
          `
        SELECT players.id, players.name, auth_sessions.expires_at
        FROM auth_sessions
        JOIN players ON players.id = auth_sessions.player_id
        WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?
      `,
        )
        .get(tokenHash, now);

      if (!session) {
        database
          .prepare(
            "DELETE FROM auth_sessions WHERE token_hash = ? AND expires_at <= ?",
          )
          .run(tokenHash, now);
        return null;
      }

      return {
        id: session.id,
        name: session.name,
        expiresAt: session.expires_at,
      };
    },

    deleteSession(tokenHash) {
      database
        .prepare("DELETE FROM auth_sessions WHERE token_hash = ?")
        .run(tokenHash);
    },

    deleteExpiredSessions(now = Date.now()) {
      return database
        .prepare("DELETE FROM auth_sessions WHERE expires_at <= ?")
        .run(now).changes;
    },
  };
}

function get_money(player_id) {
  const money = db
    .prepare("SELECT money FROM players WHERE id = ?")
    .get(player_id);
  if (money) {
    return money.money;
  } else {
    return 0;
  }
}

// Ajoute des pièces à un joueur (récompenses de fin de partie)
function add_money(player_id, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return;
  db.prepare("UPDATE players SET money = money + ? WHERE id = ?").run(
    amount,
    player_id,
  );
}

// Couleur de l'avatar choisie dans le profil (null si jamais choisie)
function get_avatar_color(player_id) {
  const row = db
    .prepare("SELECT avatar_color FROM players WHERE id = ?")
    .get(player_id);
  return row ? row.avatar_color : null;
}

function set_avatar_color(player_id, color) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("Invalid color");
  db.prepare("UPDATE players SET avatar_color = ? WHERE id = ?").run(
    color.toLowerCase(),
    player_id,
  );
}

const players = createPlayers(db);

module.exports = {
  players,
  createPlayers,
  hashPassword,
  verifyPassword,
  get_money,
  add_money,
  get_avatar_color,
  set_avatar_color,
};
