// Function: Fichier principal de l'application WritoPhony
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.3

// Charger les variables du fichier .env
process.loadEnvFile();


const express = require("express");
const nunjucks = require("nunjucks");
const http = require("http");
const socket = require("./socket");
const isLoggedIn = require("./Functions/isLoggedIn");
const safeRedirect = require("./Functions/safeRedirect");
const sessionManager = require("./Functions/authSession");
const gameLoop = require("./loop");

const { players, set_avatar_color } = require("./db/users.js");
const { getPlayerLook } = require("./Functions/playerLook");
const config = require("./Functions/Game/config");
const { buyCosmetics, equipCosmetic } = require("./db/cosmetics.js");
const getCosmeticsState = require("./Functions/getCosmeticsState");
const { recordProgress } = require("./Functions/Achievements/progress");

const app = express();
const server = http.createServer(app);
const io = socket.init(server);
const port = Number(process.env.PORT) || 3000;

// Configuration de Nunjucks (permet de pouvoir utiliser des templates HTML)
nunjucks.configure("Views", {
  autoescape: true,
  express: app,
  watch: require.main === module,
});

app.use(express.static(__dirname + "/public"));
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: "10kb" }));
app.use(sessionManager.load);
players.deleteExpiredSessions();

// Route principale
const { getData } = require("./Functions/Game/__export__");
const getPageData = require("./Functions/pageData");

app.get("/", isLoggedIn, async (req, res) => {
  const games = await getData();
  const parties = games
    // Les parties privées ne sont pas listées : on les rejoint avec leur code
    .filter((g) => g.status === "waiting" && !g.private)
    .map((g) => {
      const users = Object.values(g.users);
      const host = users.find((u) => u.name === g.host);
      return {
        id: g.game_id,
        hote: host?.name,
        // Avatar et bannière de l'hôte : la bannière de l'hôte est celle du salon
        look: host ? getPlayerLook(host.userId, host.name) : null,
        mode: (config.MODES[g.mode] ?? config.MODES[config.DEFAULT_MODE]).label,
        secondes: g.time_per_round,
        caracteres: g.max_length ?? config.DEFAULT_LENGTH,
        phrases: users.length * (g.laps ?? 1), // phrases par histoire : tours par joueur × joueurs
        joueurs: users.length,
        max: g.max_players ?? config.MAX_PLAYERS,
        privee: false,
      };
    });
  res.render("acceuil.html", { ...getPageData(req.user), parties });
});

app.post("/buyCosmetics", isLoggedIn, async (req, res) => {
  const cosmeticId = Number(req.body.cosmeticId);
  if (!Number.isSafeInteger(cosmeticId) || cosmeticId <= 0)
    return res.status(400).json({ error: "Missing cosmetic id" });
  try {
    buyCosmetics(req.user.id, cosmeticId);
    // Succès de collection (nombre de cosmétiques possédés)
    recordProgress(req.user.id);
    res.json({ ...getCosmeticsState(req.user.id), cosmeticId });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post("/equipCosmetics", isLoggedIn, async (req, res) => {
  const cosmeticId = Number(req.body.cosmeticId);
  if (!Number.isSafeInteger(cosmeticId) || cosmeticId <= 0) {
    return res.status(400).json({ error: "Missing cosmetic id" });
  }
  try {
    equipCosmetic(req.user.id, cosmeticId);
    return res.json({ ...getCosmeticsState(req.user.id), cosmeticId });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
});

// Couleur de l'avatar choisie dans le profil
app.post("/profile/color", isLoggedIn, (req, res) => {
  const color = typeof req.body.color === "string" ? req.body.color : "";
  try {
    set_avatar_color(req.user.id, color);
    return res.json({ color: color.toLowerCase() });
  } catch {
    return res.status(400).json({ error: "Couleur invalide." });
  }
});

// Connexion
app.get("/login", (req, res) => {
  if (req.user) {
    return res.redirect(safeRedirect(req.query.next));
  }
  res.render("login.html");
});

// L'inscription utilise le même formulaire que la connexion.
app.get("/register", (req, res) => {
  const next = safeRedirect(req.query.next, null);
  if (req.user) return res.redirect(next ?? "/");
  res.redirect(next ? `/login?mode=signup&next=${encodeURIComponent(next)}` : "/login?mode=signup");
});

app.post("/auth/signup", async (req, res) => {
  const username =
    typeof req.body.username === "string" ? req.body.username.trim() : "";
  const password =
    typeof req.body.password === "string" ? req.body.password : "";

  if (
    !/^[A-Za-z0-9_-]{3,20}$/.test(username) ||
    password.length < 4 ||
    password.length > 128
  ) {
    return res
      .status(400)
      .json({ error: "Vérifiez le pseudo et le mot de passe." });
  }

  try {
    const id = await players.createPlayer(username, password);
    const player = { id, name: username };
    sessionManager.issue(req, res, player);
    return res.status(201).json({ redirect: safeRedirect(req.body.next) });
  } catch (error) {
    if (error.message === "name already taken") {
      return res.status(409).json({ error: "Ce pseudo est déjà utilisé." });
    }
    console.error("Signup failed:", error.message);
    return res.status(500).json({ error: "La création du compte a échoué." });
  }
});

app.post("/auth/login", async (req, res) => {
  const username =
    typeof req.body.username === "string" ? req.body.username.trim() : "";
  const password =
    typeof req.body.password === "string" ? req.body.password : "";

  if (!username || !password || password.length > 128) {
    return res.status(400).json({ error: "Pseudo ou mot de passe incorrect." });
  }

  try {
    const player = await players.checkLogin(username, password);
    if (!player) {
      return res
        .status(401)
        .json({ error: "Pseudo ou mot de passe incorrect." });
    }
    sessionManager.issue(req, res, player);
    return res.json({ redirect: safeRedirect(req.body.next) });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(500).json({ error: "La connexion a échoué." });
  }
});

app.post("/logout", (req, res) => {
  sessionManager.clear(req, res);
  res.redirect("/login");
});

// Routes pour les profils, les parties et l'api
app.use("/profiles", require("./Routes/profils"));
app.use("/games", require("./Routes/games"));
app.use("/api", require("./Routes/api"));
app.use("/achievements", require("./Routes/achievements"));
app.use("/leaderboard", require("./Routes/leaderboard"));

io.use((socket, next) => {
  const user = sessionManager.getUser(socket.handshake.headers.cookie);
  if (!user) {
    return next(new Error("Authentication required"));
  }
  socket.data.user = user;
  return next();
});

io.on("connection", (socket) => {
  console.log(`${socket.data.user.name} connected`);
});

// Démarrage du serveur et de la boucle de jeu
server.listen(port, () => {
  console.log(`[WritoPhony] Server is running on http://localhost:${port}`);
  gameLoop();
});