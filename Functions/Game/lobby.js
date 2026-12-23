// Function: Gestion du salon : départ d'un joueur, transfert de l'hôte et retour au salon après une partie
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.0

const { getIO } = require('../../socket');
const store = require('./store');

// Les ids suivent l'ordre d'arrivée (ils servent aussi de numéro d'histoire) ; l'hôte est game.host
function renumber(game, names) {
    const users = {};
    names.forEach((name, index) => {
        users[name] = { ...game.users[name], id: index + 1 };
    });
    game.users = users;
    game.rounds_count = names.length * (game.laps ?? 1);
}

function orderedNames(game) {
    return Object.values(game.users).sort((a, b) => a.id - b.id).map((u) => u.name);
}

// Supprime la partie et renvoie tous les joueurs encore présents à l'accueil
function closeGame(game, reason = "Le salon a été fermé.") {
    // Suppression sur place : la boucle de jeu et les événements partagent la même liste
    const games = store.get();
    const index = games.indexOf(game);
    if (index !== -1) games.splice(index, 1);
    const io = getIO();
    io.to(game.game_id).emit('game_closed', reason);
    io.in(game.game_id).socketsLeave(game.game_id);
    console.log(`Game ${game.game_id} closed: ${reason}`);
}

// Un joueur quitte le salon d'attente. Si c'est l'hôte, le joueur arrivé juste après lui devient l'hôte ;
// s'il ne reste personne, le salon est supprimé. Retourne true si la partie a été fermée.
function leaveLobby(game, name) {
    if (!game.users[name] || game.status !== 'waiting') return false;

    const remaining = orderedNames(game).filter((n) => n !== name);
    if (remaining.length === 0) {
        closeGame(game);
        return true;
    }

    renumber(game, remaining);
    if (game.host === name) game.host = remaining[0];
    return false;
}

// L'hôte quitte une partie lancée ou terminée : elle passe au premier joueur encore connecté
// (dans l'ordre d'arrivée). S'il n'y en a plus, elle est supprimée. Retourne true si la partie a été fermée.
function transferHost(game, connectedNames) {
    const next = orderedNames(game).find((n) => n !== game.host && connectedNames.has(n));
    if (!next) {
        closeGame(game);
        return true;
    }

    game.host = next;
    return false;
}

// Après une partie, l'hôte ramène tout le monde dans le même salon.
// Seuls les joueurs encore connectés (connectedNames) sont gardés, l'hôte en premier.
function resetToLobby(game, connectedNames) {
    const keep = orderedNames(game).filter((n) => connectedNames.has(n));
    // L'hôte garde l'id 1 : il commence la première histoire, comme à la création
    keep.sort((a, b) => (b === game.host) - (a === game.host));
    renumber(game, keep);

    game.status = 'waiting';
    game.current_round = 1;
    game.time_remaining = game.time_per_round;
    game.rounds = {};
    game.all_sent_at = null;

    delete game.teams;      // en Duo, de nouvelles équipes seront tirées au prochain lancement
    delete game.meme_pool;
    delete game.reveal;
    delete game.votes;
    delete game.results;
    delete game.images;
    delete game.ended_at;
}

module.exports = { leaveLobby, transferHost, closeGame, resetToLobby };
