// Function: Ajoute une nouvelle partie de jeu aux données et retourne les données mises à jour
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.2

const createId = require('./generateGameId');

const config = require('./config');

module.exports = async (data, host, time_per_round = config.DEFAULT_TIME, max_length = config.DEFAULT_LENGTH, laps = config.DEFAULT_LAPS, max_players = config.DEFAULT_SIZE) => {

    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    const start_data = {
        "game_id": await createId(),
        "status": "waiting",
        "laps": laps,
        "rounds_count": laps,
        "max_length": max_length,
        "max_players": max_players,
        "mode": config.DEFAULT_MODE,
        "hidden_percent": config.DEFAULT_HIDDEN,
        "current_round": 1,
        "host": host.name,
        "time_per_round": time_per_round,
        "time_remaining": time_per_round,
        "users": {
            [host.name]: {
                "id": 1,
                "name": host.name,
                "userId": host.userId,
            }
        },
        "rounds": {
        }
    }

    data.push(start_data);
    return data;
}
