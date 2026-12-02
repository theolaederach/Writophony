const express = require("express");
const bcrypt = require("bcryptjs");
const { players } = require("../db/users");
const { createSession } = require("../Functions/session");

const authRouter = express.Router();
const USERNAME_RE = /^[A-Za-z0-9_-]{3,20}$/;

function validPassword(password) {
  return password.length >= 4 && Buffer.byteLength(password, "utf8") <= 72;
}

authRouter.post("/register", async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Requête invalide." });
  }

  const name = username.trim();
  if (!USERNAME_RE.test(name)) {
    return res.status(400).json({
      error: "Le pseudo doit comporter de 3 à 20 caractères (lettres, chiffres, « _ » ou « - »).",
    });
  }
  if (!validPassword(password)) {
    return res.status(400).json({
      error: "Le mot de passe doit comporter au moins 4 caractères et au maximum 72 octets.",
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let userId;
  try {
    userId = players.createPlayer(name, passwordHash);
  } catch (err) {
    if (err.message === "name already taken") {
      return res.status(409).json({ error: "Ce pseudo est déjà utilisé." });
    }
    throw err;
  }

  createSession(res, { id: userId, username: name });
  return res.status(201).json({
    message: "Compte créé.",
    user: { id: userId, username: name },
  });
});

authRouter.post("/login", async (req, res) => {
  const { username, password } = req.body || {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "Requête invalide." });
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ error: "Mot de passe invalide." });
  }

  const name = username.trim();
  const userId = await players.checkLogin(name, password);
  if (!userId) {
    return res.status(401).json({ error: "Pseudo ou mot de passe incorrect." });
  }

  createSession(res, { id: userId, username: name });
  return res.json({
    message: "Connexion réussie.",
    user: { id: userId, username: name },
  });
});

authRouter.post("/logout", (req, res) => {
  res.clearCookie("token", { path: "/" });
  return res.json({ message: "Déconnexion réussie." });
});

module.exports = authRouter;
