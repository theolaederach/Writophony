// Function: Fichier de boucle pour le jeu
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.2

const { deleteGame, getData, saveGame, passNextRound } = require('./Functions/Game/__export__');
const { emitState } = require('./Functions/Game/broadcast');
const { getIO } = require('./socket');

// Temps pendant lequel les histoires restent consultables après la fin d'une partie
const ENDED_GAME_TTL_MS = 5 * 60 * 1000;

// Fonction pour attendre un certain temps
const timeWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Passe au tour suivant (ou termine la partie) et prévient les joueurs
async function advanceRound(data, game) {
    game.time_remaining = game.time_per_round;
    data = await passNextRound(data, game.game_id);

    if (game.status === "ended") {
        game.ended_at = Date.now();
        // L'hôte fera défiler les histoires une phrase à la fois
        game.reveal = { story: 0, line: 0, finished: false };
        console.log(`Game ${game.game_id} has ended.`);
    }

    await emitState(game);
    return data;
}

// Gère une seconde de jeu pour une partie
async function tickGame(data, game) {
    const io = getIO();

    if (game.status === "playing") {
        // Tout le monde a écrit : inutile d'attendre la fin du chrono
        const entries = Object.values(game.rounds[game.current_round] ?? {});
        if (entries.length > 0 && entries.every((entry) => entry.sentence)) {
            return advanceRound(data, game);
        }

        // Enlever 1 seconde du temps restant
        game.time_remaining -= 1;

        if (game.time_remaining === 0) {
            // Les joueurs envoient ce qu'ils ont écrit ; on leur laisse 1 seconde de marge
            io.to(game.game_id).emit('endRound');
        } else if (game.time_remaining < 0) {
            return advanceRound(data, game);
        }

        io.to(game.game_id).emit('tick', Math.max(0, game.time_remaining));

    } else if (game.status === "ended" && Date.now() - game.ended_at > ENDED_GAME_TTL_MS) {
        data = await deleteGame(data, game.game_id);
    }

    return data;
}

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

// La boucle est lancée par app.js (même processus que le serveur, mêmes données en mémoire)
module.exports = gameLoop;
