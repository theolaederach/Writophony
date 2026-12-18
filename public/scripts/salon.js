// Function: Gère une partie côté joueur : salon d'attente, tours d'écriture, histoires, likes et palmarès
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 18/12/2026
// Version: 1.2

const salon = document.getElementById("salon");
const gameId = salon.dataset.gameId;
const me = salon.dataset.me;
const message = document.getElementById("message");

const views = {
  waiting: document.getElementById("view-lobby"),
  playing: document.getElementById("view-round"),
  ended: document.getElementById("view-results"),
};

// Salon
const list = document.getElementById("players");
const startBtn = document.getElementById("start");
const lobbyHint = document.getElementById("lobby-hint");
const playerCount = document.getElementById("player-count");
const timeSelect = document.getElementById("time-select");
const lapsSelect = document.getElementById("laps-select");
const sizeSelect = document.getElementById("size-select");
const lengthSelect = document.getElementById("length-select");
const ruleLaps = document.getElementById("rule-laps");
const ruleLength = document.getElementById("rule-length");
const roomBanner = document.getElementById("room-banner");
const roomHero = document.getElementById("room-hero");
const leaveBtn = document.getElementById("leave");
const ruleRounds = document.getElementById("rule-rounds");
const roomProgress = document.getElementById("room-progress-bar");
const roomNeed = document.getElementById("room-need");
const copyBtn = document.getElementById("copy-link");
const copyLabel = document.getElementById("copy-label");

// Tour
const roundLabel = document.getElementById("round-label");
const timer = document.getElementById("timer");
const timerText = document.getElementById("timer-text");
const timerBar = document.getElementById("timer-bar");
const timeWarning = document.getElementById("time-warning");
const timeWarningText = document.getElementById("time-warning-text");
const previousBlock = document.getElementById("previous-block");
const previous = document.getElementById("previous");
const turnTitle = document.getElementById("turn-title");
const turnHint = document.getElementById("turn-hint");
const sentence = document.getElementById("sentence");
const counter = document.getElementById("counter");
const counterWrap = document.getElementById("counter-wrap");
const counterMax = document.getElementById("counter-max");
const sentCount = document.getElementById("sent-count");
const sentList = document.getElementById("sent-list");
const sentAll = document.getElementById("sent-all");

const sendBtn = document.getElementById("send");
const editBtn = document.getElementById("edit");

// Résultats (album)
const albumPlayers = document.getElementById("album-players");
const albumTitle = document.getElementById("album-title");
const albumProgress = document.getElementById("album-progress");
const albumLines = document.getElementById("album-lines");
const albumHint = document.getElementById("album-hint");
const revealBtn = document.getElementById("reveal-next");
const albumHome = document.getElementById("album-home");
const backLobbyBtn = document.getElementById("back-lobby");

// Dernière phrase affichée, pour n'animer que la nouvelle
let lastRevealKey = null;

// Dernier état reçu du serveur
let state = null;

// Images déjà chargées (une par histoire), pour ne pas les recharger à chaque mise à jour
const imageCache = new Map();

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text; // textContent, jamais innerHTML
  return node;
}

function plural(n, word) {
  return `${n} ${word}${n > 1 ? "s" : ""}`;
}

function showView(status) {
  for (const [name, view] of Object.entries(views)) view.hidden = name !== status;
}

function formatTime(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Avatar du joueur : sa couleur, la première lettre de son pseudo et son cadre équipé (voir avatar.js)
function createAvatar(name, className = "album-avatar") {
  return createPlayerAvatar(name, state.looks?.[name], className);
}

// Retour à l'accueil avec un message (salon fermé, partie introuvable…)
function goHome(reason) {
  if (reason) sessionStorage.setItem("writophony-notice", reason);
  window.location.assign("/");
}

/* ---------- Salon d'attente ---------- */

function renderLobby() {
  const isHost = me === state.host;
  const count = state.players.length;
  const missing = Math.max(0, state.minPlayers - count);

  playerCount.textContent = `${count} / ${state.maxPlayers}`;
  ruleRounds.textContent = String(count * state.laps);
  ruleLaps.textContent = String(state.laps);
  ruleLength.textContent = String(state.maxLength);

  // Les places libres restent visibles pour montrer combien de joueurs peuvent encore venir
  const slots = [];
  for (let i = 0; i < state.maxPlayers; i++) {
    const name = state.players[i];
    const li = el("li", "room-player");
    if (!name) {
      li.classList.add("is-empty");
      li.append(el("span", "room-avatar"), el("span", "room-player-name", "Place libre"));
    } else {
      if (name === me) li.classList.add("is-me");
      // La bannière du joueur s'affiche dans sa case
      const banner = state.looks?.[name]?.banner;
      if (banner) {
        li.classList.add("has-banner");
        li.style.setProperty("--banner", `url("/assets/cosmetics/${banner}")`);
      }
      li.append(createAvatar(name, "room-avatar"), el("span", "room-player-name", name));
      if (name === state.host) li.append(el("span", "room-badge room-badge--host", "Hôte"));
      if (name === me) li.append(el("span", "room-badge", "Toi"));
    }
    slots.push(li);
  }
  list.replaceChildren(...slots);

  timeSelect.value = String(state.timePerRound);
  timeSelect.disabled = !isHost;
  sizeSelect.value = String(state.maxPlayers);
  sizeSelect.disabled = !isHost;
  // On ne peut pas choisir une taille plus petite que le nombre de joueurs déjà présents
  for (const option of sizeSelect.options) option.disabled = Number(option.value) < count;
  lapsSelect.value = String(state.laps);
  lapsSelect.disabled = !isHost;
  lengthSelect.value = String(state.maxLength);
  lengthSelect.disabled = !isHost;

  // Bannière du salon = bannière de l'hôte
  const hostBanner = state.looks?.[state.host]?.banner;
  roomHero.classList.toggle("has-banner", Boolean(hostBanner));
  roomBanner.style.backgroundImage = hostBanner ? `url("/assets/cosmetics/${hostBanner}")` : "";


  roomProgress.style.width = `${Math.min(100, (count / state.minPlayers) * 100)}%`;
  roomProgress.classList.toggle("is-ready", missing === 0);
  roomNeed.textContent = missing > 0
    ? `Encore ${plural(missing, "joueur")} pour pouvoir lancer.`
    : isHost
      ? "Tout le monde est là ? C'est parti !"
      : `Prêt ! ${state.host} va lancer la partie.`;

  startBtn.hidden = !isHost;
  startBtn.disabled = missing > 0;
  lobbyHint.textContent = isHost
    ? "Partage le code ou le lien à tes amis, puis lance la partie."
    : `En attente du lancement par ${state.host}…`;
}

/* ---------- Tour d'écriture ---------- */

function renderTimer(s) {
  timerText.textContent = formatTime(s);
  timerBar.style.width = `${Math.round((s / state.timePerRound) * 100)}%`;

  // Avertissement sur les dernières secondes
  const low = s > 0 && s <= state.lowTime;
  timer.classList.toggle("is-low", low);
  timeWarning.hidden = !low || state.submitted;
  sentence.classList.toggle("is-urgent", low && !state.submitted);
  timeWarningText.textContent = `Plus que ${plural(s, "seconde")} ! Ta phrase sera envoyée automatiquement.`;
}

// Compteur de caractères : orange à 20 caractères de la limite (le champ bloque au-delà)
function renderCounter() {
  // La limite est choisie par l'hôte : le champ bloque au-delà
  sentence.maxLength = state.maxLength;
  const chars = sentence.value.length;
  counter.textContent = String(chars);
  counterMax.textContent = String(state.maxLength);
  counterWrap.classList.toggle("is-near", chars >= state.maxLength - 20);
  if (!state.submitted) sendBtn.disabled = !sentence.value.trim();
}

// Qui a déjà envoyé sa phrase ; quand tout le monde a répondu, le serveur passe au tour suivant
function renderSent() {
  const sent = new Set(state.sentBy ?? []);
  sentCount.textContent = `${sent.size} / ${state.players.length}`;
  sentList.replaceChildren(...state.players.map((name) => {
    const done = sent.has(name);
    const li = el("li", done ? "sent-player is-sent" : "sent-player");
    li.title = done ? `${name} a envoyé sa phrase` : `${name} écrit encore…`;
    li.append(
      createAvatar(name, "sent-avatar"),
      el("span", "sent-name", name === me ? `${name} (toi)` : name),
      el("span", "sent-status", done ? "✓" : "…")
    );
    return li;
  }));
  sentAll.hidden = sent.size < state.players.length;
}

function renderRound(newRound) {
  roundLabel.textContent = `Tour ${state.round} / ${state.roundsCount}`;

  // Premier tour : chacun commence sa propre histoire
  const isFirst = state.round === 1;
  previousBlock.hidden = isFirst;
  previous.textContent = state.previous || "(le joueur précédent n'a rien écrit)";
  turnHint.textContent = isFirst
    ? "Écris la première phrase d'une nouvelle histoire."
    : "Continue l'histoire en une seule phrase.";

  if (newRound) sentence.value = "";
  // Après un rechargement de la page, on retrouve la phrase déjà envoyée
  if (state.submitted && state.mySentence) sentence.value = state.mySentence;

  sentence.disabled = state.submitted;
  sendBtn.disabled = state.submitted;
  renderCounter();
  renderSent();
  editBtn.hidden = !state.submitted;
  turnTitle.textContent = state.submitted ? "Phrase envoyée !" : "C'est ton tour !";
  if (state.submitted) turnHint.textContent = "En attente des autres joueurs… Tu peux encore modifier ta phrase.";

  renderTimer(state.timeRemaining);
}

function sendSentence(auto = false) {
  const text = sentence.value.trim();
  if (!state || state.status !== "playing" || state.submitted || !text) return;

  socket.emit("sentence", { gameId, round: state.round, sentence: text }, (res) => {
    message.textContent = res.ok ? "" : res.error;
  });
}

function editSentence() {
  if (!state || state.status !== "playing" || !state.submitted) return;
  editBtn.disabled = true;
  socket.emit("edit_sentence", { gameId, round: state.round }, (res) => {
    editBtn.disabled = false;
    if (!res.ok) {
      message.textContent = res.error;
      return;
    }
    if (res.sentence) sentence.value = res.sentence;
    renderCounter();
    sentence.focus();
  });
}

/* ---------- Histoires, likes et images ---------- */

// Colonne de gauche : les joueurs, celui dont on lit l'histoire est mis en avant
function renderAlbumPlayers(currentOwner, storyIndex, finished) {
  const coins = new Map((state.results?.earnings ?? []).map((e) => [e.name, e.coins]));

  albumPlayers.replaceChildren(...state.players.map((name, index) => {
    const li = el("li", "album-player");
    if (name === currentOwner && !finished) li.classList.add("is-current");
    if (!finished && index < storyIndex) li.classList.add("is-done");

    li.append(createAvatar(name), el("span", "album-player-name", name));

    if (finished) {
      li.append(el("span", "album-coins", `+${coins.get(name) ?? 0}`));
    } else if (name === state.host) {
      li.append(el("span", "album-tag", "hôte"));
    }
    return li;
  }));
}

function createVoteButton(line, value) {
  const isLike = value === 1;
  const btn = el("button", `vote-btn ${isLike ? "vote-btn--like" : "vote-btn--dislike"}`);
  btn.type = "button";
  btn.setAttribute("aria-label", isLike ? "J'aime" : "Je n'aime pas");
  btn.setAttribute("aria-pressed", String(line.myVote === value));
  if (line.myVote === value) btn.classList.add("is-active");
  btn.append(el("span", "vote-icon", isLike ? "👍" : "👎"), el("span", "vote-count", String(isLike ? line.likes : line.dislikes)));

  const canVote = line.author !== me && Boolean(line.sentence) && !state.reveal.finished;
  btn.disabled = !canVote;
  if (line.author === me) btn.title = "Tu ne peux pas voter pour ta propre phrase";

  btn.addEventListener("click", () => {
    socket.emit("vote", { gameId, lineId: line.id, value }, (res) => {
      if (!res.ok) message.textContent = res.error;
    });
  });
  return btn;
}

// Une phrase de l'histoire : avatar + nom + bulle + likes (mes phrases à droite)
function createLine(line, isNew) {
  const item = el("div", "album-line");
  if (line.author === me) item.classList.add("is-me");
  if (isNew) item.classList.add("is-new");

  const body = el("div", "album-line-body");
  const author = el("div", "history-author", line.author);
  const bubble = el("p", "bubble");
  if (line.sentence) {
    bubble.textContent = line.sentence;
  } else {
    bubble.classList.add("is-empty");
    bubble.textContent = "(n'a rien écrit)";
  }
  body.append(author, bubble);

  if (line.sentence) {
    const votes = el("div", "votes");
    votes.append(createVoteButton(line, 1), createVoteButton(line, -1));
    body.append(votes);
  }

  item.append(createAvatar(line.author), body);
  return item;
}

// Illustration générée pour une histoire (ou son chargement), null si aucune image
function createStoryImage(storyIndex, owner) {
  const status = state.images?.[storyIndex];
  if (!status || status === "error") return null;

  const figure = el("figure", "story-image");
  if (status === "pending") {
    figure.classList.add("is-loading");
    figure.append(el("span", "story-image-spinner"), el("figcaption", "", "Création de l'illustration…"));
    return figure;
  }

  if (!imageCache.has(storyIndex)) {
    const img = new Image();
    img.src = `/games/${encodeURIComponent(gameId)}/images/${storyIndex}`;
    img.alt = `Illustration de l'histoire de ${owner}`;
    imageCache.set(storyIndex, img);
  }
  // Copie de l'image : la même image peut apparaître deux fois dans le palmarès
  figure.append(imageCache.get(storyIndex).cloneNode(), el("figcaption", "", `L'histoire de ${owner}, illustrée`));
  return figure;
}

function renderStory() {
  const { story: storyIndex, line: lineIndex } = state.reveal;
  const isHost = me === state.host;
  const total = state.players.length;

  const story = state.stories[Math.min(storyIndex, state.stories.length - 1)];
  const key = `${storyIndex}:${lineIndex}`;
  const isNew = key !== lastRevealKey;
  lastRevealKey = key;

  renderAlbumPlayers(story.owner, storyIndex, false);
  albumTitle.textContent = `Histoire de ${story.owner}`;
  albumProgress.textContent = `Histoire ${storyIndex + 1} / ${total}`;

  const children = story.lines.map((line, index) => createLine(line, isNew && index === story.lines.length - 1));

  // L'illustration apparaît une fois l'histoire entièrement dévoilée
  const storyComplete = story.lines.length >= state.roundsCount;
  if (storyComplete) {
    const image = createStoryImage(storyIndex, story.owner);
    if (image) children.push(image);
  }

  albumLines.replaceChildren(...children);
  // On ne fait défiler que quand une nouvelle phrase arrive (pas à chaque like)
  if (isNew) albumLines.scrollTop = albumLines.scrollHeight;

  // Bouton de l'hôte : texte selon la prochaine étape
  const lastStory = storyIndex >= total - 1;
  revealBtn.hidden = !isHost;
  revealBtn.textContent = !storyComplete ? "Suivant" : lastStory ? "Voir le palmarès" : "Histoire suivante";
  albumHome.hidden = true;
  backLobbyBtn.hidden = true;

  albumHint.textContent = isHost
    ? "Appuie sur « Suivant » pour dévoiler la phrase suivante. Votez avec 👍 / 👎 !"
    : `${state.host} fait défiler les histoires… Votez avec 👍 / 👎 !`;
}

function createSection(title) {
  const section = el("section", "podium-section");
  section.append(el("h2", "podium-title", title));
  return section;
}

// Palmarès de fin : gains, meilleure phrase, meilleure histoire, classement et galerie
function renderPodium() {
  const { results } = state;
  const mine = results.earnings.find((e) => e.name === me) ?? { coins: 0, likes: 0 };

  renderAlbumPlayers(null, 0, true);
  albumTitle.textContent = "Palmarès";
  albumProgress.textContent = `+${mine.coins} pièces`;
  // L'hôte ramène tout le monde dans le même salon pour rejouer
  const isHost = me === state.host;
  revealBtn.hidden = true;
  backLobbyBtn.hidden = !isHost;
  albumHome.hidden = false;
  albumHint.textContent = isHost
    ? "Fin ! Clique sur « Retour au salon » pour rejouer avec les mêmes joueurs."
    : `Fin ! ${state.host} va vous ramener au salon pour rejouer.`;

  // Le solde affiché dans la barre du haut est mis à jour
  if (state.myMoney !== null) {
    document.querySelectorAll(".shop-balance strong").forEach((b) => (b.textContent = state.myMoney));
  }

  const sections = [];

  // Mes gains
  const gains = el("section", "podium-gains");
  gains.append(
    el("span", "coin"),
    el("strong", "podium-gains-value", `+${mine.coins}`),
    el("span", "podium-gains-label", `pièces gagnées · ${plural(mine.likes, "like")} reçu${mine.likes > 1 ? "s" : ""}`)
  );
  sections.push(gains);

  // Phrase la plus likée
  const bestMessage = createSection(`Phrase la plus likée · +${results.bonuses.bestMessage} pièces`);
  if (results.bestMessages.length === 0) {
    bestMessage.append(el("p", "podium-empty", "Personne n'a reçu de like cette fois-ci…"));
  }
  for (const line of results.bestMessages) {
    const card = el("div", "podium-card");
    card.append(createAvatar(line.author));
    const body = el("div", "album-line-body");
    body.append(
      el("div", "history-author", `${line.author} · dans l'histoire de ${line.owner}`),
      el("p", "bubble", line.sentence),
      el("div", "podium-likes", `👍 ${line.likes}`)
    );
    card.append(body);
    bestMessage.append(card);
  }
  sections.push(bestMessage);

  // Histoire la plus likée
  const bestStory = createSection(`Histoire la plus likée · +${results.bonuses.bestStory} pièces par auteur`);
  if (results.bestStories.length === 0) {
    bestStory.append(el("p", "podium-empty", "Aucune histoire n'a reçu de like."));
  }
  for (const story of results.bestStories) {
    const card = el("div", "podium-story");
    card.append(el("strong", "", `L'histoire de ${story.owner}`), el("span", "podium-likes", `👍 ${story.likes}`));
    bestStory.append(card);
    const image = createStoryImage(story.storyIndex, story.owner);
    if (image) bestStory.append(image);
  }
  sections.push(bestStory);

  // Classement des gains
  const ranking = createSection("Pièces gagnées");
  const rankList = el("ol", "podium-ranking");
  for (const entry of results.earnings) {
    const li = el("li", entry.name === me ? "is-me" : "");
    li.append(
      createAvatar(entry.name),
      el("span", "podium-rank-name", entry.name),
      el("span", "podium-rank-likes", `👍 ${entry.likes}`),
      el("span", "podium-rank-coins", `+${entry.coins}`)
    );
    rankList.append(li);
  }
  ranking.append(rankList);
  sections.push(ranking);

  // Galerie de toutes les illustrations
  if (state.images?.some((s) => s !== "error")) {
    const gallery = createSection("Galerie des histoires");
    const grid = el("div", "podium-gallery");
    state.stories.forEach((story, index) => {
      const image = createStoryImage(index, story.owner);
      if (image) grid.append(image);
    });
    gallery.append(grid);
    sections.push(gallery);
  }

  albumLines.replaceChildren(...sections);
}

function renderResults() {
  if (state.results) renderPodium();
  else renderStory();
}

function revealNext() {
  if (state?.status !== "ended" || me !== state.host || state.reveal.finished) return;
  revealBtn.disabled = true;
  socket.emit("reveal_next", gameId, (res) => {
    revealBtn.disabled = false;
    if (!res.ok) message.textContent = res.error;
  });
}

/* ---------- Événements ---------- */

// Le serveur envoie l'état complet à chaque changement (joueur qui rejoint, nouveau tour, vote, fin)
socket.on("state", (next) => {
  const newRound = !state || state.status !== next.status || state.round !== next.round;
  state = next;
  message.textContent = "";
  showView(state.status);

  if (state.status === "waiting") renderLobby();
  else if (state.status === "playing") renderRound(newRound);
  else if (state.status === "ended") renderResults();
});

socket.on("tick", (s) => {
  if (state?.status === "playing") renderTimer(s);
});

// Fin du chrono : envoyer ce qui a été écrit
socket.on("endRound", () => sendSentence(true));

// L'hôte a fermé le salon (ou il a été supprimé) : retour à l'accueil
socket.on("game_closed", (reason) => goHome(reason));

// (Re)rejoindre la partie à chaque connexion : après le changement de page ou une coupure réseau
function joinGame() {
  socket.emit("join_game", gameId, (res) => {
    if (!res.ok) goHome(res.error);
  });
}
socket.on("connect", joinGame);
if (socket.connected) joinGame();

startBtn.addEventListener("click", () => {
  socket.emit("start_game", gameId, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
});

// Mon avatar a changé (couleur, cadre…) depuis le profil : on redemande l'état pour que tout le monde le voie
document.addEventListener("my-look-changed", () => {
  if (socket.connected) joinGame();
});

leaveBtn.addEventListener("click", () => {
  leaveBtn.disabled = true;
  socket.emit("leave_game", gameId, () => goHome());
});

// N'importe quel lien qui quitte le salon (logo, boutique, profil, « Quitter » en fin de partie) :
// on prévient d'abord le serveur pour que la partie passe tout de suite au joueur suivant (ou soit supprimée).
// Sans ça, le serveur attend LEAVE_GRACE_MS après la déconnexion et l'accueil affiche encore l'ancien salon.
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (!link || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin || url.pathname === location.pathname) return;

  event.preventDefault();
  let gone = false;
  const go = () => {
    if (gone) return;
    gone = true;
    window.location.assign(url.href);
  };
  socket.emit("leave_game", gameId, go);
  setTimeout(go, 1000); // serveur injoignable : on part quand même (la déconnexion s'en chargera)
});

backLobbyBtn.addEventListener("click", () => {
  backLobbyBtn.disabled = true;
  socket.emit("back_to_lobby", gameId, (res) => {
    backLobbyBtn.disabled = false;
    if (!res.ok) message.textContent = res.error;
  });
});

sizeSelect.addEventListener("change", () => {
  socket.emit("update_settings", { gameId, max_players: Number(sizeSelect.value) }, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
});

lapsSelect.addEventListener("change", () => {
  socket.emit("update_settings", { gameId, laps: Number(lapsSelect.value) }, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
});

lengthSelect.addEventListener("change", () => {
  socket.emit("update_settings", { gameId, max_length: Number(lengthSelect.value) }, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
});

timeSelect.addEventListener("change", () => {
  socket.emit("update_settings", { gameId, time_per_round: Number(timeSelect.value) }, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    copyLabel.textContent = "Lien copié !";
  } catch {
    copyLabel.textContent = gameId;
  }
  setTimeout(() => (copyLabel.textContent = "Copier le lien"), 2000);
});

sendBtn.addEventListener("click", () => sendSentence());
editBtn.addEventListener("click", editSentence);
revealBtn.addEventListener("click", revealNext);

// L'hôte peut aussi avancer avec la flèche droite
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" && !e.target.closest("textarea, input, select")) revealNext();
});

sentence.addEventListener("input", () => {
  if (state?.status !== "playing") return;
  renderCounter();
});

// Ctrl+Entrée (ou Cmd+Entrée) pour envoyer
sentence.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendSentence();
});
