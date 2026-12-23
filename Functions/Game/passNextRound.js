// Function: Passe la partie au tour suivant (ou la termine) et prépare la rotation des histoires
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 02/12/2026
// Version: 1.0

const { seats, prepareRound } = require('./modes');

module.exports = async (data, gameId) => {
    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    const game = data.find(game => game.game_id === gameId);
    if (!game) {
        console.error(`Game with ID ${gameId} not found.`);
        return data;
    }

    // Vérifier si le jeu est terminé
    if (game.current_round >= game.rounds_count) {
        console.log(`Game ${game.game_id} has ended.`);
        game.status = "ended";
        return data;
    }

    // Passer au tour suivant
    const previousRound = game.current_round;
    game.current_round += 1;

    // Une histoire par place (joueur, ou équipe en Duo)
    const n = seats(game).length;

    if (!game.rounds[game.current_round]) {
        game.rounds[game.current_round] = {};
    }

    for (const seat of seats(game)) {
        // Story du tour précédent ; à défaut, chaque place commence par sa propre histoire
        const previousStory = game.rounds[previousRound]?.[seat.key]?.story ?? seat.id;
        const nextStory = previousStory >= n ? 1 : previousStory + 1;

        game.rounds[game.current_round][seat.key] = {
            sentence: "",
            story: nextStory
        };
    }

    // Mot à placer, meme, phrase précédente masquée… selon le mode
    prepareRound(game);

    return data;
}
