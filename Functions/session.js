const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString("hex");
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_DURATION_MS,
};

function createSession(res, user) {
  const token = jwt.sign(
    { id: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: "7d" },
  );
  res.cookie("token", token, COOKIE_OPTIONS);
}

function isLoggedIn(req) {
  const token = req.cookies && req.cookies.token;
  if (!token) return false;

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    return true;
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) return false;
    throw err;
  }
}

module.exports = { createSession, isLoggedIn };
