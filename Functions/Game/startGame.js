// Function: Démarre une partie et prépare le premier tour pour chaque joueur
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 18/12/2026
// Version: 1.2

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

    if (Object.keys(game.users).length < 3) {
        console.error('Not enough players to start the game.');
        return data;
    }

    game.status = "playing"
    game.rounds_count = Object.keys(game.users).length * (game.laps ?? 1);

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