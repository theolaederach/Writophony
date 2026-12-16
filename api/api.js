// Function: Fichier de gestion de l'api (événements WebSocket du jeu)
// Author: aurelien-nicollas-cpnv, theolaederach
// Date: 16/12/2026
// Version: 1.1

const socket_module = require('../socket');

// Importation des fonctions
const {
  createGame,
  getData,
  saveGame,
  startGame,
  userJoin
} = require('../Functions/Game/__export__');
const { stateFor, emitState, buildStories } = require('../Functions/Game/broadcast');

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
    let data = await getData();
    data = await createGame(data, player, Number.isSafeInteger(timePerRound) && timePerRound > 0 ? timePerRound : 60);
    await saveGame(data);

    const game = data[data.length - 1];
    socket.join(game.game_id);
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

    data = await userJoin(data, gameId, player);
    await saveGame(data);

    socket.join(gameId);
    await emitState(game);
    reply(callback, { ok: true, gameId });
  });

  // Lancer la partie (réservé à l'hôte)
  socket.on('start_game', async (gameId, callback) => {
    let data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game) return reply(callback, { ok: false, error: 'Partie introuvable.' });
    if (game.users[player.name]?.id !== 1) {
      return reply(callback, { ok: false, error: "Seul l'hôte peut lancer la partie." });
    }
    if (Object.keys(game.users).length < 3) {
      return reply(callback, { ok: false, error: 'Il faut au moins 3 joueurs.' });
    }

    data = await startGame(data, gameId);
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });

  // Recevoir la phrase du joueur pour le tour en cours
  socket.on('sentence', async ({ gameId, round, sentence } = {}, callback) => {
    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);
    const entry = game?.rounds[game.current_round]?.[player.name];

    // "round" évite qu'une phrase arrivée en retard soit enregistrée dans le tour suivant
    if (!game || game.status !== 'playing' || !entry || round !== game.current_round) {
      return reply(callback, { ok: false, error: "Le tour est terminé." });
    }
    if (entry.sentence) {
      return reply(callback, { ok: false, error: 'Tu as déjà envoyé ta phrase.' });
    }
    if (typeof sentence !== 'string' || !sentence.trim()) {
      return reply(callback, { ok: false, error: 'La phrase est vide.' });
    }

    entry.sentence = sentence.trim().slice(0, 120);
    await saveGame(data);
    socket.emit('state', stateFor(game, player.name));
    reply(callback, { ok: true });
  });

  // Afficher la phrase suivante des histoires (réservé à l'hôte)
  socket.on('reveal_next', async (gameId, callback) => {
    const data = await getData();
    const game = data.find((g) => g.game_id === gameId);

    if (!game || game.status !== 'ended' || !game.reveal) {
      return reply(callback, { ok: false, error: "Les histoires ne sont pas encore prêtes." });
    }
    if (game.users[player.name]?.id !== 1) {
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
    }

    // Tant que l'hôte fait défiler, la partie n'est pas supprimée
    game.ended_at = Date.now();
    await saveGame(data);
    await emitState(game);
    reply(callback, { ok: true });
  });
});

module.exports = {};
