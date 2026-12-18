// Function: Fichier de gestion de l'api (événements WebSocket du jeu)
// Author: aurelien-nicollas-cpnv, theolaederach
// Date: 18/12/2026
// Version: 1.2

const socket_module = require('../socket');

// Importation des fonctions
const { 
  createGame,
  getData,
  saveGame,
  startGame,
  userJoin,
  finishGame,
  playerLeaves
} = require('../Functions/Game/__export__');
const { emitState, buildStories, revealedStories } = require('../Functions/Game/broadcast');
const { resetToLobby } = require('../Functions/Game/lobby');
const config = require('../Functions/Game/config');

// Temps laissé à un joueur déconnecté pour revenir (rechargement, changement de page) avant de quitter le salon
const LEAVE_GRACE_MS = 5 * 1000;

const io = socket_module.getIO();

// Répond au client si celui-ci a fourni une fonction de retour (ack)
function reply(callback, payload) {
  if (typeof callback === 'function') callback(payload);
}

// Chaque joueur connecté a son propre socket : les événements s'écoutent dessus
io.on('connection', (socket) => {
  // L'utilisateur est ajouté par le middleware d'authentification dans app.js
  const user = socket.data.user;
  const player = { name: user.name, userId: user.id };

  // Créer une partie : le créateur en devient l'hôte
  socket.on('createGame', async (options, callback) => {

    const timePerRound = Number(options?.time_per_round);
    const maxLength = Number(options?.max_length);
    const laps = Number(options?.laps);
    const maxPlayers = Number(options?.max_players);

    let data = await getData();

    data = await createGame(
      data,
      player,
      config.TIME_OPTIONS.includes(timePerRound) ? timePerRound : config.DEFAULT_TIME,
      config.LENGTH_OPTIONS.includes(maxLength) ? maxLength : config.DEFAULT_LENGTH,
      config.LAPS_OPTIONS.includes(laps) ? laps : config.DEFAULT_LAPS,
      config.SIZE_OPTIONS.includes(maxPlayers) ? maxPlayers : config.DEFAULT_SIZE
    );

    await saveGame(data);

    const game = data[data.length - 1];

    socket.join(game.game_id);
    socket.data.gameId = game.game_id;

    await emitState(game);
    reply(callback, { ok: true, gameId: game.game_id });
  });

  // Rejoindre une partie existante
  socket.on('join_game', async (gameId, callback) => {

    let data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game) return reply(callback, { ok: false, error: 'Partie introuvable.' });

    if (game.status !== 'waiting' && !game.users[player.name]) {
      return reply(callback, { ok: false, error: 'La partie a déjà commencé.' });
    }

    if (!game.users[player.name] && Object.keys(game.users).length >= (game.max_players ?? config.MAX_PLAYERS)) {
      return reply(callback, { ok: false, error: 'La partie est pleine.' });
    }

    data = await userJoin(data, gameId, player);
    await saveGame(data);

    socket.join(gameId);
    socket.data.gameId = gameId;
    await emitState(game);
    reply(callback, { ok: true, gameId });
  });

  // Lancer la partie (réservé à l'hôte)
  socket.on('start_game', async (gameId, callback) => {
    
    let data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game) return reply(callback, { ok: false, error: 'Partie introuvable.' });
    if (game.host !== player.name) {
      return reply(callback, { ok: false, error: "Seul l'hôte peut lancer la partie." });
    }

    if (game.status !== 'waiting') {
      return reply(callback, { ok: false, error: 'La partie a déjà commencé.' });
    }

    if (Object.keys(game.users).length < config.MIN_PLAYERS) {
      return reply(callback, { ok: false, error: `Il faut au moins ${config.MIN_PLAYERS} joueurs.` });
    }

    data = await startGame(data, gameId);
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });

  // Modifier les paramètres du salon (réservé à l'hôte, avant le lancement)
  socket.on('update_settings', async ({ gameId, time_per_round, max_length, laps, max_players } = {}, callback) => {
    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);
    // Un réglage absent garde sa valeur actuelle

    const time = time_per_round === undefined ? game?.time_per_round : Number(time_per_round);
    const length = max_length === undefined ? game?.max_length ?? config.DEFAULT_LENGTH : Number(max_length);
    const lapsCount = laps === undefined ? game?.laps ?? config.DEFAULT_LAPS : Number(laps);
    const size = max_players === undefined ? game?.max_players ?? config.DEFAULT_SIZE : Number(max_players);

    if (!game || game.status !== 'waiting') {
      return reply(callback, { ok: false, error: 'La partie a déjà commencé.' });
    }

    if (game.host !== player.name) {
      return reply(callback, { ok: false, error: "Seul l'hôte peut modifier les paramètres." });
    }

    if (!config.TIME_OPTIONS.includes(time)) {
      return reply(callback, { ok: false, error: 'Durée invalide.' });
    }

    if (!config.LENGTH_OPTIONS.includes(length)) {
      return reply(callback, { ok: false, error: 'Nombre de caractères invalide.' });
    }

    if (!config.LAPS_OPTIONS.includes(lapsCount)) {
      return reply(callback, { ok: false, error: 'Nombre de tours invalide.' });
    }

    if (!config.SIZE_OPTIONS.includes(size)) {
      return reply(callback, { ok: false, error: 'Taille du salon invalide.' });
    }

    if (size < Object.keys(game.users).length) {
      return reply(callback, { ok: false, error: 'Il y a déjà plus de joueurs dans le salon.' });
    }

    game.max_length = length;
    game.laps = lapsCount;
    game.max_players = size;
    game.rounds_count = Object.keys(game.users).length * lapsCount;
    game.time_per_round = time;
    game.time_remaining = time;
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });

  // Recevoir la phrase du joueur pour le tour en cours (un nouvel envoi remplace le précédent)
  socket.on('sentence', async ({ gameId, round, sentence } = {}, callback) => {

    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);
    const entry = game?.rounds[game.current_round]?.[player.name];

    // "round" évite qu'une phrase arrivée en retard soit enregistrée dans le tour suivant
    if (!game || game.status !== 'playing' || !entry || round !== game.current_round) {
      return reply(callback, { ok: false, error: "Le tour est terminé." });
    }

    if (typeof sentence !== 'string' || !sentence.trim()) {
      return reply(callback, { ok: false, error: 'La phrase est vide.' });
    }

    // Au-delà de la limite de caractères, la phrase est coupée
    entry.sentence = sentence.trim().slice(0, game.max_length ?? config.DEFAULT_LENGTH);
    await saveGame(data);
    // Tout le monde est prévenu : la liste des joueurs qui ont envoyé leur phrase change
    await emitState(game);
    reply(callback, { ok: true });
  });

  // Reprendre sa phrase pour la modifier : le tour attend à nouveau ce joueur
  socket.on('edit_sentence', async ({ gameId, round } = {}, callback) => {

    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);
    const entry = game?.rounds[game.current_round]?.[player.name];

    if (!game || game.status !== 'playing' || !entry || round !== game.current_round) {
      return reply(callback, { ok: false, error: 'Le tour est terminé.' });
    }

    const previous = entry.sentence;
    entry.sentence = '';
    await saveGame(data);
    // Tout le monde est prévenu : la liste des joueurs qui ont envoyé leur phrase change
    await emitState(game);
    reply(callback, { ok: true, sentence: previous });
  });

  // Liker (1) ou disliker (-1) une phrase déjà dévoilée ; voter deux fois la même chose annule le vote
  socket.on('vote', async ({ gameId, lineId, value } = {}, callback) => {

    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game || game.status !== 'ended' || !game.reveal || game.reveal.finished) {
      return reply(callback, { ok: false, error: 'Les votes sont fermés.' });
    }

    if (!game.users[player.name]) {
      return reply(callback, { ok: false, error: 'Tu ne fais pas partie de cette partie.' });
    }

    if (value !== 1 && value !== -1) {
      return reply(callback, { ok: false, error: 'Vote invalide.' });
    }

    const line = revealedStories(game).flatMap((story) => story.lines).find((l) => l.id === lineId);
    if (!line || !line.sentence) {
      return reply(callback, { ok: false, error: 'Phrase introuvable.' });
    }

    if (line.author === player.name) {
      return reply(callback, { ok: false, error: 'Tu ne peux pas voter pour ta propre phrase.' });
    }

    game.votes ??= {};
    const votes = (game.votes[lineId] ??= {});
    if (votes[player.name] === value) delete votes[player.name];
    else votes[player.name] = value;

    game.ended_at = Date.now();
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });

  // Quitter le salon ou revenir à l'accueil (si c'est l'hôte, la partie passe au joueur suivant)
  socket.on('leave_game', async (gameId, callback) => {
    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);
    socket.leave(gameId);
    socket.data.gameId = null;

    if (game && game.users[player.name] && !(await playerLeaves(game, player.name))) {
      await saveGame(data);
      await emitState(game);
    }

    reply(callback, { ok: true });
  });

  // Fin de partie : l'hôte ramène tout le monde dans le même salon pour rejouer
  socket.on('back_to_lobby', async (gameId, callback) => {
    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game || game.status !== 'ended' || !game.results) {
      return reply(callback, { ok: false, error: "La partie n'est pas encore terminée." });
    }

    if (game.host !== player.name) {
      return reply(callback, { ok: false, error: "Seul l'hôte peut ramener les joueurs au salon." });
    }

    // On garde les joueurs encore sur la page de la partie
    const sockets = await io.in(gameId).fetchSockets();
    resetToLobby(game, new Set(sockets.map((s) => s.data.user.name)));
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });

  // Page fermée ou quittée : si le joueur ne revient pas vite dans le salon d'attente, il le quitte
  socket.on('disconnect', () => {
    const gameId = socket.data.gameId;
    if (!gameId) return;

    setTimeout(async () => {
      try {
        const data = await getData();
        const game = data.find((g) => g.game_id === gameId);
        if (!game || !game.users[player.name]) return;

        // Toujours connecté (autre onglet, page rechargée) : rien à faire
        const sockets = await io.in(gameId).fetchSockets();
        if (sockets.some((s) => s.data.user.name === player.name)) return;

        if (!(await playerLeaves(game, player.name))) {
          await saveGame(data);
          await emitState(game);
        }
      } catch (error) {
        console.error(error);
      }
    }, LEAVE_GRACE_MS);
  });

  // Afficher la phrase suivante des histoires (réservé à l'hôte)
  socket.on('reveal_next', async (gameId, callback) => {

    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game || game.status !== 'ended' || !game.reveal) {
      return reply(callback, { ok: false, error: "Les histoires ne sont pas encore prêtes." });
    }
    
    if (game.host !== player.name) {
      return reply(callback, { ok: false, error: "Seul l'hôte peut faire défiler les histoires." });
    }

    const stories = buildStories(game);
    const reveal = game.reveal;

    if (reveal.finished) return reply(callback, { ok: true });

    if (reveal.line < stories[reveal.story].lines.length - 1) {
      reveal.line += 1;                 // phrase suivante de la même histoire
    } else if (reveal.story < stories.length - 1) {
      reveal.story += 1;                // histoire suivante
      reveal.line = 0;
    } else {
      reveal.finished = true;           // toutes les histoires ont été lues
      finishGame(game);                 // fermeture des votes, palmarès et pièces
    }

    // Tant que l'hôte fait défiler, la partie n'est pas supprimée
    game.ended_at = Date.now();
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });
});

module.exports = {};
