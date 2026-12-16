// Function: Gère une partie côté joueur : salon d'attente, tours d'écriture et affichage des histoires
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.0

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

// Tour
const roundLabel = document.getElementById("round-label");
const timerText = document.getElementById("timer-text");
const timerBar = document.getElementById("timer-bar");
const previousBlock = document.getElementById("previous-block");
const previous = document.getElementById("previous");
const turnTitle = document.getElementById("turn-title");
const turnHint = document.getElementById("turn-hint");
const sentence = document.getElementById("sentence");
const counter = document.getElementById("counter");
const sendBtn = document.getElementById("send");

// Résultats (album)
const albumPlayers = document.getElementById("album-players");
const albumTitle = document.getElementById("album-title");
const albumProgress = document.getElementById("album-progress");
const albumLines = document.getElementById("album-lines");
const albumHint = document.getElementById("album-hint");
const revealBtn = document.getElementById("reveal-next");
const albumHome = document.getElementById("album-home");

// Dernière phrase affichée, pour n'animer que la nouvelle
let lastRevealKey = null;

// Dernier état reçu du serveur
let state = null;

function showView(status) {
  for (const [name, view] of Object.entries(views)) view.hidden = name !== status;
}

function formatTime(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function renderTimer(seconds) {
  timerText.textContent = formatTime(seconds);
  timerBar.style.width = `${Math.round((seconds / state.timePerRound) * 100)}%`;
}

function renderLobby() {
  list.replaceChildren(...state.players.map((name) => {
    const li = document.createElement("li");
    li.textContent = name === state.host ? `${name} (hôte)` : name; // textContent, jamais innerHTML
    return li;
  }));
  const isHost = me === state.host;
  startBtn.hidden = !isHost;
  startBtn.disabled = state.players.length < 3;
  lobbyHint.textContent = isHost
    ? "Il faut au moins 3 joueurs pour lancer la partie."
    : "En attente du lancement par l'hôte…";
}

function renderRound(newRound) {
  roundLabel.textContent = `Tour ${state.round} / ${state.roundsCount}`;
  renderTimer(state.timeRemaining);

  // Premier tour : chacun commence sa propre histoire
  const isFirst = state.round === 1;
  previousBlock.hidden = isFirst;
  previous.textContent = state.previous || "(le joueur précédent n'a rien écrit)";
  turnHint.textContent = isFirst
    ? "Écris la première phrase d'une nouvelle histoire."
    : "Continue l'histoire en une seule phrase.";

  if (newRound) {
    sentence.value = "";
    counter.textContent = "0";
  }

  sentence.disabled = state.submitted;
  sendBtn.disabled = state.submitted;
  turnTitle.textContent = state.submitted ? "Phrase envoyée !" : "C'est ton tour !";
  if (state.submitted) turnHint.textContent = "En attente des autres joueurs…";
}

// Petit avatar rond avec l'initiale du joueur
function createAvatar(name) {
  const avatar = document.createElement("span");
  avatar.className = "album-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = name.charAt(0).toUpperCase();
  return avatar;
}

// Colonne de gauche : les joueurs, celui dont on lit l'histoire est mis en avant
function renderAlbumPlayers(currentOwner, storyIndex, finished) {
  albumPlayers.replaceChildren(...state.players.map((name, index) => {
    const li = document.createElement("li");
    li.className = "album-player";
    if (name === currentOwner && !finished) li.classList.add("is-current");
    if (index < storyIndex || finished) li.classList.add("is-done");

    const label = document.createElement("span");
    label.className = "album-player-name";
    label.textContent = name;
    li.append(createAvatar(name), label);

    if (name === state.host) {
      const tag = document.createElement("span");
      tag.className = "album-tag";
      tag.textContent = "hôte";
      li.append(tag);
    }
    return li;
  }));
}

// Une phrase de l'histoire : avatar + nom + bulle (mes phrases à droite)
function createLine(line, isNew) {
  const item = document.createElement("div");
  item.className = "album-line";
  if (line.author === me) item.classList.add("is-me");
  if (isNew) item.classList.add("is-new");

  const body = document.createElement("div");
  body.className = "album-line-body";
  const author = document.createElement("div");
  author.className = "history-author";
  author.textContent = line.author;
  const bubble = document.createElement("p");
  bubble.className = "bubble";
  if (line.sentence) {
    bubble.textContent = line.sentence;
  } else {
    bubble.classList.add("is-empty");
    bubble.textContent = "(n'a rien écrit)";
  }
  body.append(author, bubble);
  item.append(createAvatar(line.author), body);
  return item;
}

function renderResults() {
  const { story: storyIndex, line: lineIndex, finished } = state.reveal;
  const isHost = me === state.host;
  const total = state.players.length;

  // Une fois tout lu, on reste sur la dernière histoire
  const story = state.stories[Math.min(storyIndex, state.stories.length - 1)];
  const key = `${storyIndex}:${lineIndex}`;
  const isNew = key !== lastRevealKey && !finished;
  lastRevealKey = key;

  renderAlbumPlayers(story.owner, storyIndex, finished);
  albumTitle.textContent = `Histoire de ${story.owner}`;
  albumProgress.textContent = `Histoire ${storyIndex + 1} / ${total}`;

  albumLines.replaceChildren(...story.lines.map((line, index) =>
    createLine(line, isNew && index === story.lines.length - 1)
  ));
  albumLines.scrollTop = albumLines.scrollHeight;

  // Bouton de l'hôte : texte selon la prochaine étape
  const lastLine = story.lines.length >= total; // une phrase par joueur
  const lastStory = storyIndex >= total - 1;
  revealBtn.hidden = !isHost || finished;
  revealBtn.textContent = !lastLine ? "Suivant" : lastStory ? "Terminer" : "Histoire suivante";
  albumHome.hidden = !finished;

  albumHint.textContent = finished
    ? "Fin ! Merci d'avoir joué."
    : isHost
      ? "Appuie sur « Suivant » pour dévoiler la phrase suivante."
      : `${state.host} fait défiler les histoires…`;
}

function revealNext() {
  if (state?.status !== "ended" || me !== state.host || state.reveal.finished) return;
  revealBtn.disabled = true;
  socket.emit("reveal_next", gameId, (res) => {
    revealBtn.disabled = false;
    if (!res.ok) message.textContent = res.error;
  });
}

function sendSentence() {
  const text = sentence.value.trim();
  if (!state || state.status !== "playing" || state.submitted || !text) return;

  socket.emit("sentence", { gameId, round: state.round, sentence: text }, (res) => {
    message.textContent = res.ok ? "" : res.error;
  });
}

// Le serveur envoie l'état complet à chaque changement (joueur qui rejoint, nouveau tour, fin)
socket.on("state", (next) => {
  const newRound = !state || state.status !== next.status || state.round !== next.round;
  state = next;
  message.textContent = "";
  showView(state.status);

  if (state.status === "waiting") renderLobby();
  else if (state.status === "playing") renderRound(newRound);
  else if (state.status === "ended") renderResults();
});

socket.on("tick", (seconds) => {
  if (state?.status === "playing") renderTimer(seconds);
});

// Fin du chrono : envoyer ce qui a été écrit
socket.on("endRound", sendSentence);

// (Re)rejoindre la partie à chaque connexion : après le changement de page ou une coupure réseau
function joinGame() {
  socket.emit("join_game", gameId, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
}
socket.on("connect", joinGame);
if (socket.connected) joinGame();

startBtn.addEventListener("click", () => {
  socket.emit("start_game", gameId, (res) => {
    if (!res.ok) message.textContent = res.error;
  });
});

sendBtn.addEventListener("click", sendSentence);
revealBtn.addEventListener("click", revealNext);

// L'hôte peut aussi avancer avec la flèche droite
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" && !e.target.closest("textarea, input")) revealNext();
});

sentence.addEventListener("input", () => {
  counter.textContent = String(sentence.value.length);
});

// Ctrl+Entrée (ou Cmd+Entrée) pour envoyer
sentence.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendSentence();
});
