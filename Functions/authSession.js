const crypto = require("node:crypto");
const { players } = require("../db/users.js");

const COOKIE_NAME = "writophony.sid";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function readCookie(cookieHeader) {
  if (typeof cookieHeader !== "string") {
    return null;
  }

  const prefix = `${COOKIE_NAME}=`;
  const item = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  if (!item) {
    return null;
  }

  try {
    return decodeURIComponent(item.slice(prefix.length));
  } catch {
    return null;
  }
}

function createSessionManager(playerStore, secureCookies) {
  function getUser(cookieHeader) {
    const token = readCookie(cookieHeader);
    if (!token || token.length > 128) {
      return null;
    }
    return playerStore.getSession(hashToken(token));
  }

  function load(req, res, next) {
    const token = readCookie(req.headers.cookie);
    req.sessionTokenHash = token && token.length <= 128 ? hashToken(token) : null;
    req.user = req.sessionTokenHash ? playerStore.getSession(req.sessionTokenHash) : null;
    next();
  }

  function issue(req, res, player) {
    if (req.sessionTokenHash) {
      playerStore.deleteSession(req.sessionTokenHash);
    }

    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = Date.now() + SESSION_TTL_MS;
    const tokenHash = hashToken(token);
    playerStore.createSession(tokenHash, player.id, expiresAt);
    req.sessionTokenHash = tokenHash;
    req.user = player;

    const attributes = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      "Path=/",
      "HttpOnly",
      "SameSite=Lax",
      `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
      `Expires=${new Date(expiresAt).toUTCString()}`,
    ];
    if (secureCookies) {
      attributes.push("Secure");
    }
    res.setHeader("Set-Cookie", attributes.join("; "));
  }

  function clear(req, res) {
    if (req.sessionTokenHash) {
      playerStore.deleteSession(req.sessionTokenHash);
      req.sessionTokenHash = null;
      req.user = null;
    }
    res.setHeader(
      "Set-Cookie",
      `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureCookies ? "; Secure" : ""}`
    );
  }

  return { load, issue, clear, getUser };
}

const sessionManager = createSessionManager(
  players,
  process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production"
);

module.exports = { ...sessionManager, createSessionManager, COOKIE_NAME, SESSION_TTL_MS, hashToken };