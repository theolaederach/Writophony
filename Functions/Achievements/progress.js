// Function: Fait avancer les succès des joueurs (statistiques de partie) et les prévient en direct quand un succès est débloqué
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const { getIO } = require('../../socket');
const { addStats, unlockAchievements } = require('../../db/achievements');
const { membersOf } = require('../Game/modes');

// Envoie les succès débloqués à tous les onglets ouverts du joueur
async function notify(playerId, unlocked) {
    if (unlocked.length === 0) return;
    try {
        const sockets = await getIO().fetchSockets();
        for (const socket of sockets) {
            if (socket.data.user?.id === playerId) socket.emit('achievements_unlocked', unlocked);
        }
    } catch (error) {
        console.error('Achievement notification failed:', error);
    }
}

// Ajoute des statistiques à un joueur, débloque les succès atteints et le prévient
function recordProgress(playerId, increments = {}) {
    if (!playerId) return [];
    try {
        addStats(playerId, increments);
        const unlocked = unlockAchievements(playerId);
        notify(playerId, unlocked);
        return unlocked;
    } catch (error) {
        // Un problème de succès ne doit jamais bloquer la partie
        console.error(`Achievements for player ${playerId}:`, error);
        return [];
    }
}

// Joueurs d'une place (un joueur, ou les deux équipiers en Duo)
function playersOf(game, seatKey) {
    return game.users[seatKey] ? [seatKey] : membersOf(game, seatKey);
}

// Fin d'un tour d'écriture : une phrase écrite pour chaque joueur qui a écrit
function recordRound(game) {
    for (const [seatKey, entry] of Object.entries(game.rounds[game.current_round] ?? {})) {
        if (typeof entry.sentence !== 'string' || !entry.sentence.trim()) continue;
        for (const name of playersOf(game, seatKey)) {
            recordProgress(game.users[name]?.userId, { sentences_written: 1 });
        }
    }
}

// Toutes les phrases ont été écrites : partie jouée pour chacun, organisée pour l'hôte
function recordGameEnded(game) {
    // Temps de jeu en secondes (classement) ; plafonné à 3 h au cas où la date de début serait fausse
    const playSeconds = game.started_at
        ? Math.min(Math.max(0, Math.round((Date.now() - game.started_at) / 1000)), 3 * 3600)
        : 0;
    for (const user of Object.values(game.users)) {
        recordProgress(user.userId, {
            games_played: 1,
            games_hosted: user.name === game.host ? 1 : 0,
            play_seconds: playSeconds,
        });
    }
}

// Palmarès calculé (finishGame) : likes, meilleures phrases et histoires, pièces gagnées, votes donnés
// bestMessages et bestStories : listes de joueurs (un tableau de pseudos par phrase / histoire gagnante)
function recordResults(game, earnings, bestMessages, bestStories) {
    const count = (groups) => {
        const counts = {};
        for (const group of groups) {
            for (const name of new Set(group)) counts[name] = (counts[name] ?? 0) + 1;
        }
        return counts;
    };
    const votesGiven = count(Object.values(game.votes ?? {}).map((votes) => Object.keys(votes)));
    // En cas d'égalité, la meilleure phrase / histoire ne compte qu'une fois par partie
    const bestMessageCounts = count([bestMessages.flat()]);
    const bestStoryCounts = count([bestStories.flat()]);

    for (const entry of earnings) {
        recordProgress(game.users[entry.name]?.userId, {
            likes_received: entry.likes,
            coins_earned: entry.coins,
            votes_given: votesGiven[entry.name] ?? 0,
            best_messages: bestMessageCounts[entry.name] ?? 0,
            best_stories: bestStoryCounts[entry.name] ?? 0,
        });
    }
}

module.exports = { recordProgress, recordRound, recordGameEnded, recordResults };
