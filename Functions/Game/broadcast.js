// Function: Prépare l'état d'une partie pour chaque joueur et l'envoie aux joueurs de la partie
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.0

const { getIO } = require('../../socket');

// Dernière phrase écrite dans une histoire avant le tour en cours ("" si personne n'a écrit)
function getLastSentence(game, storyId) {
    for (let round = game.current_round - 1; round >= 1; round--) {
        const entry = Object.values(game.rounds[round] ?? {}).find((e) => e.story === storyId);
        if (entry) return entry.sentence;
    }
    return null;
}

// Reconstruit chaque histoire du début à la fin, avec l'auteur de chaque phrase
function buildStories(game) {
    const users = Object.values(game.users);

    return users.map((owner) => ({
        owner: owner.name,
        lines: Object.keys(game.rounds)
            .map(Number)
            .sort((a, b) => a - b)
            .map((round) => {
                const found = Object.entries(game.rounds[round]).find(([, e]) => e.story === owner.id);
                return found ? { author: found[0], sentence: found[1].sentence } : null;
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

// État de la partie vu par un joueur (chaque joueur reçoit sa propre phrase précédente)
function stateFor(game, playerName) {
    const users = Object.values(game.users);
    const entry = game.rounds[game.current_round]?.[playerName];

    return {
        gameId: game.game_id,
        status: game.status,
        host: users.find((u) => u.id === 1)?.name,
        players: users.map((u) => u.name),
        round: game.current_round,
        roundsCount: game.rounds_count,
        timeRemaining: Math.max(0, game.time_remaining),
        timePerRound: game.time_per_round,
        previous: game.status === 'playing' && entry ? getLastSentence(game, entry.story) : null,
        submitted: Boolean(entry?.sentence),
        stories: game.status === 'ended' ? revealedStories(game) : null,
        // Avancement du défilement des histoires, contrôlé par l'hôte
        reveal: game.status === 'ended' ? game.reveal : null,
    };
}

// Envoie à chaque joueur connecté à la partie son propre état
async function emitState(game) {
    const sockets = await getIO().in(game.game_id).fetchSockets();
    for (const socket of sockets) {
        socket.emit('state', stateFor(game, socket.data.user.name));
    }
}

module.exports = { getLastSentence, buildStories, stateFor, emitState };
