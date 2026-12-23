// Function: Supprime une partie des données et retourne les données mises à jour
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 02/12/2026
// Version: 1.0

module.exports = async (data, gameId) => {

    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
    } else {

        // Trouver l'index de la partie à supprimer
        const gameIndex = data.findIndex(game => game.game_id === gameId);

        if (gameIndex === -1) {
            console.error(`Game with ID ${gameId} not found.`);
        } else {
            // Supprimer la partie du tableau
            data.splice(gameIndex, 1);
        }
    }

    return data;

}