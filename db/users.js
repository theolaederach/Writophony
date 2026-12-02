const { db } = require("./database.js");
const bcrypt = require("bcryptjs");

const players = {
  /**
   * Create a player.
   *
   * Args :
   *     name (string): unique name of the player.
   *     passwordHash (string): hashed password.
   *
   * Return :
   *     The id of the new player (number)
   *
   * @param {string} name
   * @param {string} passwordHash
   * @returns {number}
   */
  createPlayer: (name, passwordHash) => {
    try {
      // run() executes INSERT / UPDATE / DELETE
      const result = db
        .prepare("INSERT INTO players (name, password_hash) VALUES (?, ?)")
        .run(name, passwordHash);
      return Number(result.lastInsertRowid);
    } catch (err) {
      // UNIQUE constraint on players.name: expected error, not logged
      if (err.code === "SQLITE_CONSTRAINT_UNIQUE") {
        throw new Error("name already taken");
      }
      // unexpected error: log it, then let the caller handle it
      console.error("createPlayer failed:", err);
      throw err;
    }
  },

  /**
   * Check a player's login.
   *
   * Args :
   *     name (string): name of the player.
   *     password (string): plain-text password to verify against the stored hash.
   *
   * Return :
   *     the player's id if the credentials are correct, otherwise false
   *
   * @param {string} name
   * @param {string} password
   * @returns {Promise<number|false>}
   */
  checkLogin: async (name, password) => {
    try {
      const result = db
        .prepare("SELECT id, password_hash FROM players WHERE name = ?;")
        .get(name);
      if (!result) {
        return false;
      }

      const passwordMatches = await bcrypt.compare(password, result.password_hash);
      return passwordMatches ? result.id : false;
    }
    catch (err) {
      console.error("checkLogin failed:", err);
      throw err;
    }
  },
};

module.exports = { players };
