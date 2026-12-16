// Function: Ajoute un utilisateur à la partie correspondante et retourne les données mises à jour
// Author: NPone29
// Date: 04/12/2026
// Version: 1.1

module.exports = async (data, gameId, user) => {
    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    const game = data.find(game => game.game_id === gameId);
    if (!game) {
        console.error(`Game with ID ${gameId} not found.`);
        return data;
    }

    game.rounds_count += 1;

    // Ajouter l'utilisateur au jeu
    game.users[user.name] = {
        id: Object.keys(game.users).length + 1,
        name: user.name,
        userId: user.userId
    };
    
    return data;
}