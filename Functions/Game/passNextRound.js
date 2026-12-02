// Function: Passe la partie au tour suivant (ou la termine) et prépare la rotation des histoires
// Author: NPone29
// Date: 02/12/2026
// Version: 1.0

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

    // Une histoire par joueur présent dans la partie
    const n = Object.keys(game.users).length;

    if (!game.rounds[game.current_round]) {
        game.rounds[game.current_round] = {};
    }

    for (const user of Object.values(game.users)) {
        // Story du tour précédent ; à défaut, chaque joueur commence par sa propre histoire
        const previousStory = game.rounds[previousRound]?.[user.name]?.story ?? user.id;
        const nextStory = previousStory >= n ? 1 : previousStory + 1;

        game.rounds[game.current_round][user.name] = {
            sentence: "",
            story: nextStory
        };
    }

    return data;
}
