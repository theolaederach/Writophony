// Function: Prépare l'état d'une partie pour chaque joueur et l'envoie aux joueurs de la partie
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 18/12/2026
// Version: 1.1

const { getIO } = require('../../socket');
const { get_money } = require('../../db/users.js');
const config = require('./config');
const { getPlayerLook } = require('../playerLook');

// Dernière phrase écrite dans une histoire avant le tour en cours ("" si personne n'a écrit)
function getLastSentence(game, storyId) {
    for (let round = game.current_round - 1; round >= 1; round--) {
        const entry = Object.values(game.rounds[round] ?? {}).find((e) => e.story === storyId);
        if (entry) return entry.sentence;
    }
    return null;
}

// Reconstruit chaque histoire du début à la fin, avec l'auteur de chaque phrase
// Chaque phrase a un identifiant "tour:auteur" utilisé pour les likes
function buildStories(game) {
    const users = Object.values(game.users);

    return users.map((owner) => ({
        owner: owner.name,
        lines: Object.keys(game.rounds)
            .map(Number)
            .sort((a, b) => a - b)
            .map((round) => {
                const found = Object.entries(game.rounds[round]).find(([, e]) => e.story === owner.id);
                return found
                    ? { id: `${round}:${found[0]}`, author: found[0], sentence: found[1].sentence }
                    : null;
            })
            .filter(Boolean),
    }));
}

// Seulement la partie des histoires déjà dévoilée par l'hôte (pas de spoiler dans les données envoyées)
function revealedStories(game) {
    const stories = buildStories(game);
    const reveal = game.reveal;
    if (!reveal || reveal.finished) return stories;

    return stories.slice(0, reveal.story + 1).map((story, index) =>
        index < reveal.story ? story : { ...story, lines: story.lines.slice(0, reveal.line + 1) }
    );
}

// Nombre de likes et de dislikes d'une phrase
function countVotes(game, lineId) {
    const values = Object.values(game.votes?.[lineId] ?? {});
    return {
        likes: values.filter((v) => v === 1).length,
        dislikes: values.filter((v) => v === -1).length,
    };
}

// Ajoute les votes (et le vote du joueur qui regarde) à chaque phrase
function withVotes(game, stories, viewer) {
    return stories.map((story) => ({
        ...story,
        lines: story.lines.map((line) => ({
            ...line,
            ...countVotes(game, line.id),
            myVote: game.votes?.[line.id]?.[viewer] ?? 0,
        })),
    }));
}

// Apparence de chaque joueur (couleur d'avatar, cadre, bannière), lue en base à chaque envoi
function getLooks(game) {
    const looks = {};
    for (const user of Object.values(game.users)) looks[user.name] = getPlayerLook(user.userId, user.name);
    return looks;
}

// État de la partie vu par un joueur (chaque joueur reçoit sa propre phrase précédente)
function stateFor(game, playerName, looks = getLooks(game)) {
    const users = Object.values(game.users);
    const entry = game.rounds[game.current_round]?.[playerName];
    const ended = game.status === 'ended';

    return {
        gameId: game.game_id,
        status: game.status,
        host: game.host,
        players: [...users].sort((a, b) => a.id - b.id).map((u) => u.name),
        // Couleur, cadre et bannière de chaque joueur ; la bannière du salon est celle de l'hôte
        looks,
        round: game.current_round,
        roundsCount: game.rounds_count,
        timeRemaining: Math.max(0, game.time_remaining),
        timePerRound: game.time_per_round,
        maxLength: game.max_length ?? config.DEFAULT_LENGTH,
        laps: game.laps ?? 1,
        minPlayers: config.MIN_PLAYERS,
        maxPlayers: game.max_players ?? config.MAX_PLAYERS,
        lowTime: config.LOW_TIME_WARNING,
        previous: game.status === 'playing' && entry ? getLastSentence(game, entry.story) : null,
        submitted: Boolean(entry?.sentence),
        // Joueurs qui ont déjà envoyé leur phrase pour ce tour (sans dévoiler la phrase)
        sentBy: game.status === 'playing'
            ? Object.entries(game.rounds[game.current_round] ?? {}).filter(([, e]) => e.sentence).map(([name]) => name)
            : null,
        // Phrase déjà envoyée : permet de la reprendre pour la modifier
        mySentence: game.status === 'playing' ? entry?.sentence || null : null,
        stories: ended ? withVotes(game, revealedStories(game), playerName) : null,
        // Avancement du défilement des histoires, contrôlé par l'hôte
        reveal: ended ? game.reveal : null,
        // Statut des images générées pour chaque histoire (les images sont servies par /games/:id/images/:n)
        images: ended && game.images ? game.images.map((image) => image.status) : null,
        // Palmarès et pièces gagnées, une fois toutes les histoires lues
        results: ended ? game.results ?? null : null,
        myMoney: ended && game.results ? get_money(game.users[playerName]?.userId) : null,
    };
}

// Envoie à chaque joueur connecté à la partie son propre état
async function emitState(game) {
    const sockets = await getIO().in(game.game_id).fetchSockets();
    const looks = getLooks(game);
    for (const socket of sockets) {
        socket.emit('state', stateFor(game, socket.data.user.name, looks));
    }
}

module.exports = { getLooks, getLastSentence, buildStories, revealedStories, countVotes, stateFor, emitState };
