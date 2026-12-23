// Function: Gère une seconde de jeu pour une partie (chrono, fin de tour, suppression des parties terminées)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.0

const { getIO } = require('../../socket');
const { closeGame } = require('../Game/lobby');
const advanceRound = require('./advanceRound');

// Temps pendant lequel les histoires restent consultables après la fin d'une partie
const ENDED_GAME_TTL_MS = 5 * 60 * 1000;

// Quand tout le monde a écrit, on attend encore un peu pour laisser le dernier joueur modifier sa phrase
const ALL_SENT_GRACE_MS = 3 * 1000;

module.exports = async function tickGame(data, game) {
    const io = getIO();

    if (game.status === "playing") {
        // Tout le monde a écrit : inutile d'attendre la fin du chrono (après un court délai pour modifier)
        const entries = Object.values(game.rounds[game.current_round] ?? {});
        if (entries.length > 0 && entries.every((entry) => entry.sentence)) {
            game.all_sent_at ??= Date.now();
            if (Date.now() - game.all_sent_at >= ALL_SENT_GRACE_MS) return advanceRound(data, game);
        } else {
            game.all_sent_at = null;
        }

        // Enlever 1 seconde du temps restant
        game.time_remaining -= 1;

        if (game.time_remaining === 0) {
            // Les joueurs envoient ce qu'ils ont écrit ; on leur laisse 1 seconde de marge
            io.to(game.game_id).emit('endRound');
        } else if (game.time_remaining < 0) {
            return advanceRound(data, game);
        }

        io.to(game.game_id).emit('tick', Math.max(0, game.time_remaining));

    } else if (game.status === "ended" && Date.now() - game.ended_at > ENDED_GAME_TTL_MS) {
        // Plus personne ne s'en sert : la partie est supprimée et les joueurs restants renvoyés à l'accueil
        closeGame(game, "Le salon a été fermé après une longue inactivité.");
    }

    return data;
}
