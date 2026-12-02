// Function: Permet de retourner les données d'une nouvelle partie de jeu
// Author: NPone29
// Date: 02/12/2026
// Version: 1.0

module.exports = async (host, player_count, rounds_count, time_per_round = 60) => {
  
    const createId = require('./generateGameId');

    const start_data = {
        "game_id": await createId(),
        "status": "waiting",
        "player_count": player_count,
        "rounds_count": rounds_count,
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

    return start_data
}