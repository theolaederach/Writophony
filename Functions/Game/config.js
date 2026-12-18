// Function: Réglages communs du jeu (limites, récompenses), partagés entre le serveur et les pages
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 18/12/2026
// Version: 1.0

module.exports = {
    // Nombre maximum de caractères par phrase, choisi par l'hôte dans le salon
    LENGTH_OPTIONS: [100, 150, 200, 300, 400],
    DEFAULT_LENGTH: 400,

    // Nombre de tours par joueur, choisi par l'hôte : chaque histoire fait ce nombre de fois le tour des joueurs
    LAPS_OPTIONS: [1, 2, 3],
    DEFAULT_LAPS: 1,

    // Couleurs proposées pour l'avatar dans le profil (une couleur libre est aussi possible)
    AVATAR_COLORS: ['#7c5cff', '#e5484d', '#f76b15', '#f5b82e', '#30a46c', '#12a594', '#0090ff', '#d6409f', '#8e8c99'],

    // Joueurs par partie
    MIN_PLAYERS: 3,
    MAX_PLAYERS: 8,

    // Taille du salon (joueurs max), choisie par l'hôte entre MIN_PLAYERS et MAX_PLAYERS
    SIZE_OPTIONS: [3, 4, 5, 6, 7, 8],
    DEFAULT_SIZE: 8,

    // Durées possibles d'un tour (en secondes), choisies par l'hôte dans le salon
    TIME_OPTIONS: [30, 45, 60, 90, 120],
    DEFAULT_TIME: 60,

    // Avertissement affiché quand il reste ce nombre de secondes
    LOW_TIME_WARNING: 10,

    // Récompenses en pièces
    COINS_PER_LIKE: 1,          // pour chaque like reçu sur une de ses phrases
    BEST_MESSAGE_BONUS: 10,     // pour l'auteur de la phrase la plus likée
    BEST_STORY_BONUS: 5,        // pour chaque auteur de l'histoire la plus likée
};
