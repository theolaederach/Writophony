// Function: Ajoute un utilisateur à la partie correspondante et retourne les données mises à jour
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.3

const { MAX_PLAYERS } = require('./config');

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

    // Un joueur ne peut rejoindre qu'une seule fois, et seulement avant le début
    if (game.users[user.name] || game.status !== "waiting" || Object.keys(game.users).length >= (game.max_players ?? MAX_PLAYERS)) {
        return data;
    }

    // Ajouter l'utilisateur au jeu
    game.users[user.name] = {
        id: Object.keys(game.users).length + 1,
        name: user.name,
        userId: user.userId
    };
    // Un tour par joueur, multiplié par le nombre de tours choisi par l'hôte
    game.rounds_count = Object.keys(game.users).length * (game.laps ?? 1);
    
    return data;
}