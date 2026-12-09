// Function: Ajoute une nouvelle partie de jeu aux données et retourne les données mises à jour
// Author: NPone29
// Date: 04/12/2026
// Version: 1.1

const createId = require('./generateGameId');

module.exports = async (data, host, time_per_round = 60) => {

    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    const start_data = {
        "game_id": await createId(),
        "status": "waiting",
        "rounds_count": 1,
        "current_round": 1,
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
