// Function: Prépare l'état d'une partie pour chaque joueur et l'envoie aux joueurs de la partie
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.1

const { getIO } = require('../../socket');
const { get_money } = require('../../db/users.js');
const config = require('./config');
const { getPlayerLook } = require('../playerLook');
const modes = require('./modes');
const { getLastSentence } = modes;

// Reconstruit chaque histoire du début à la fin, avec l'auteur de chaque phrase
// (l'auteur est une place : un joueur, ou une équipe en Duo ; members liste ses joueurs)
// Chaque phrase a un identifiant "tour:auteur" utilisé pour les likes
function buildStories(game) {
    return modes.seats(game).map((owner) => ({
        owner: owner.key,
        members: owner.members,
        lines: Object.keys(game.rounds)
            .map(Number)
            .sort((a, b) => a - b)
            .map((round) => {
                const found = Object.entries(game.rounds[round]).find(([, e]) => e.story === owner.id);
                if (!found) return null;
                const [author, entry] = found;
                return {
                    id: `${round}:${author}`,
                    author,
                    members: modes.membersOf(game, author),
                    // Joueur qui a envoyé la phrase (utile en Duo pour afficher son avatar)
                    by: entry.by ?? author,
                    sentence: entry.sentence,
                    // Mode Mot imposé : le mot et s'il a été placé
                    ...modes.lineTwist(game, entry),
                };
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
    const seatKey = modes.seatOf(game, playerName);
    const entry = game.rounds[game.current_round]?.[seatKey];
    const playing = game.status === 'playing';
    const ended = game.status === 'ended';
    const mode = modes.modeOf(game);
    const seatList = modes.seats(game);
    // Places dont la phrase du tour est déjà envoyée
    const sentSeats = new Set(
        Object.entries(game.rounds[game.current_round] ?? {}).filter(([, e]) => e.sentence).map(([key]) => key)
    );

    return {
        gameId: game.game_id,
        status: game.status,
        host: game.host,
        players: [...users].sort((a, b) => a.id - b.id).map((u) => u.name),
        // Couleur, cadre et bannière de chaque joueur ; la bannière du salon est celle de l'hôte
        looks,
        round: game.current_round,
        // Dans le salon, le nombre de tours dépend encore du nombre de joueurs (et des équipes en Duo)
        roundsCount: game.status === 'waiting' ? modes.seatCount(game) * (game.laps ?? 1) : game.rounds_count,
        // Mode de jeu et réglages du mode
        mode,
        modeLabel: config.MODES[mode].label,
        modeDescription: config.MODES[mode].description,
        minPlayersMode: config.MODES[mode].minPlayers,
        hiddenPercent: game.hidden_percent ?? config.DEFAULT_HIDDEN,
        // Partie privée : rejointe seulement avec le code, le lien ou le QR code
        private: Boolean(game.private),
        wordBonus: config.WORD_BONUS,
        // Places dans l'ordre des histoires (un joueur, ou une équipe en Duo)
        seats: seatList.map((seat) => ({ name: seat.key, members: seat.members })),
        teammates: playing || ended ? modes.membersOf(game, seatKey).filter((name) => name !== playerName) : [],
        // Mode « Mot imposé » : le mot à placer ; mode « Meme » : le meme du joueur pour ce tour
        word: playing ? entry?.word ?? null : null,
        meme: playing && entry ? entry.meme ?? null : null,
        timeRemaining: Math.max(0, game.time_remaining),
        timePerRound: game.time_per_round,
        maxLength: game.max_length ?? config.DEFAULT_LENGTH,
        laps: game.laps ?? 1,
        minPlayers: config.MIN_PLAYERS,
        maxPlayers: game.max_players ?? config.MAX_PLAYERS,
        lowTime: config.LOW_TIME_WARNING,
        // Mode « Mots cachés » : la phrase précédente arrive déjà masquée (les mots cachés ne quittent pas le serveur)
        previous: playing && entry ? entry.shown ?? getLastSentence(game, entry.story) : null,
        submitted: Boolean(entry?.sentence),
        // Joueurs qui ont déjà envoyé leur phrase pour ce tour (sans dévoiler la phrase)
        sentBy: playing
            ? seatList.filter((seat) => sentSeats.has(seat.key)).flatMap((seat) => seat.members)
            : null,
        // Phrase déjà envoyée : permet de la reprendre pour la modifier
        mySentence: playing ? entry?.sentence || null : null,
        // Mode Duo : brouillon commun de l'équipe
        myDraft: playing ? entry?.draft || null : null,
        storiesCount: seatList.length,
        stories: ended ? withVotes(game, revealedStories(game), playerName) : null,
        // Avancement du défilement des histoires, contrôlé par l'hôte
        reveal: ended ? game.reveal : null,
        // Statut des images générées pour chaque histoire (les images sont servies par /games/:id/images/:n)
        // null = pas encore demandée par l'hôte ; "pending", "ready" ou "error" sinon
        images: ended ? Array.from({ length: modes.seats(game).length }, (_, i) => game.images?.[i]?.status ?? null) : null,
        // L'hôte peut demander une illustration (clés Cloudflare présentes dans .env)
        imagesEnabled: ended && require('./storyImage').isEnabled(),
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
