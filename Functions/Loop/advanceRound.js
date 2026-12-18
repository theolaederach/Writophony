// Function: Passe au tour suivant (ou termine la partie) et prévient les joueurs
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 18/12/2026
// Version: 1.0

const { passNextRound } = require('../Game/__export__');
const { emitState } = require('../Game/broadcast');
const { generateStoryImages } = require('../Game/storyImage');

module.exports = async function advanceRound(data, game) {
    game.time_remaining = game.time_per_round;
    game.all_sent_at = null;
    data = await passNextRound(data, game.game_id);

    if (game.status === "ended") {
        game.ended_at = Date.now();
        // L'hôte fera défiler les histoires une phrase à la fois
        game.reveal = { story: 0, line: 0, finished: false };
        game.votes = {};
        console.log(`Game ${game.game_id} has ended.`);

        // Les illustrations sont générées pendant que l'hôte fait défiler les histoires
        generateStoryImages(game, () => emitState(game)).catch((error) => console.error(error));
    }

    await emitState(game);
    return data;
}
