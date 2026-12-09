// Function: Démarre une partie et prépare le premier tour pour chaque joueur
// Author: NPone29
// Date: 04/12/2026
// Version: 1.0

module.exports = async (data, gameId) => {

    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    const game = data.find(game => game.game_id === gameId);
    if (!game) {
        console.error('Game not found.');
        return data;
    }

    if(game.users.length < 3) {
        console.error('Not enough players to start the game.');
        return data;
    }

    game.status = "playing"

    if (!game.rounds[game.current_round]) {
        game.rounds[game.current_round] = {};
    }

    for (const user of Object.values(game.users)) {
        game.rounds[game.current_round][user.name] = {
            sentence: "",
            story: user.id
        };
    }

    return data;
}