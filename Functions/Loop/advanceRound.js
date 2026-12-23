// Function: Passe au tour suivant (ou termine la partie) et prévient les joueurs
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.0

const { passNextRound } = require('../Game/__export__');
const { emitState } = require('../Game/broadcast');
const { recordRound, recordGameEnded } = require('../Achievements/progress');

module.exports = async function advanceRound(data, game) {
    game.time_remaining = game.time_per_round;
    game.all_sent_at = null;
    // Succès : phrases écrites pendant le tour qui se termine
    recordRound(game);
    data = await passNextRound(data, game.game_id);

    if (game.status === "ended") {
        game.ended_at = Date.now();
        // L'hôte fera défiler les histoires une phrase à la fois
        game.reveal = { story: 0, line: 0, finished: false };
        game.votes = {};
        console.log(`Game ${game.game_id} has ended.`);
        recordGameEnded(game);

        // Les illustrations ne sont plus générées automatiquement : l'hôte les demande une par une
        game.images = [];
    }

    await emitState(game);
    return data;
}
