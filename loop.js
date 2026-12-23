// Function: Fichier de boucle pour le jeu
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.3

const { getData, saveGame } = require('./Functions/Game/__export__');
const tickGame = require('./Functions/Loop/tickGame');

// Fonction pour attendre un certain temps
const timeWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Fonction principale de la boucle du jeu
const gameLoop = async () => {
    while (true) {
        // attendre 1 seconde
        await timeWait(1000);

        let data = await getData();

        // Boucle pour chaque partie (copie de la liste, car une partie peut être supprimée)
        for (const game of [...data]) {
            try {
                data = await tickGame(data, game);
            } catch (error) {
                // Une erreur dans une partie ne doit pas arrêter les autres
                console.error(`Game ${game.game_id}:`, error);
            }
        }

        await saveGame(data);
    }
}

module.exports = gameLoop;
