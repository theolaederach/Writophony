// Function: Fichier de boucle pour le jeu
// Author: NPone29
// Date: 02/12/2026
// Version: 1.0

const { createGame, addSentenceGame, deleteGame, getData, saveGame, passNextRound } = require('./Functions/Game/__export__');

// Fonction pour attendre un certain temps
const timeWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Fonction principale de la boucle du jeu
const gameLoop = async () => {
    while (true) {
        // attendre 1 seconde
        await timeWait(1000)

        let data = await getData();
        console.log(data)

        // Boucle pour chaque partie en cours
        for (const game of Object.values(data)) {

            if(game.status === "playing") {
                // Enlever 1 seconde du temps restant
                game.time_remaining -= 1;

                // Vérifier si le temps restant est supérieur à 0
                if (game.time_remaining > 0) {
                    console.log(`Game ${game.game_id} has ${game.time_remaining} seconds remaining.`);
                } else if (game.time_remaining <= 0) {

                    // A ajouter: logique de l'enregistrement des phrases de chaque joueur
                    // Besoin: liste des utilisateurs avec leur phrase. Avec cela, on peut utiliser la fonction addSentenceGame

                    // Passer au tour suivant (passNextRound met status à "ended" si c'était le dernier tour)
                    game.time_remaining = game.time_per_round;
                    data = await passNextRound(data, game.game_id);
                }

                // Sauvegarder les nouvelles data dans le fichier game.json
                saveGame(data);

            } else if(game.status === "ended") {
                // A ajouter: logique du jeu pour afficher l'histoire du jeu et les scores finaux
                console.log(`Game ${game.game_id} has ended.`);
                data = await deleteGame(data, game.game_id);

                saveGame(data);
            }

        }
    }
}

//module.exports = gameLoop;
gameLoop();