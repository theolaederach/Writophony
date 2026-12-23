// Function: Ajoute les phrases des joueurs du tour en cours à la partie correspondante et retourne les données mises à jour
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 02/12/2026
// Version: 1.0

module.exports = async (data, gameId, sentence) => {

    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    // Trouver la partie correspondante
    const game = data.find(game => game.game_id === gameId);

    if (!game) {
        console.error(`Game with ID ${gameId} not found.`);
        return data;
    }


    if (!game.rounds[game.current_round]) {
        game.rounds[game.current_round] = {};
    }

    Object.values(game.users).forEach(user => {
        game.rounds[game.current_round][user.name] = {
            sentence: sentence[user.name]?.sentence ?? "No sentence provided",
            story: game.rounds[game.current_round][user.name]?.story ?? user.id
        };

    })

    return data
}