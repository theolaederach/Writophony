// Function: Réglages communs du jeu (limites, récompenses), partagés entre le serveur et les pages
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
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

    // Modes de jeu, choisis par l'hôte dans le salon (voir modes.js)
    MODES: {
        classic: {
            label: 'Classique',
            description: "Continue l'histoire du joueur précédent, phrase après phrase.",
            minPlayers: 3,
        },
        word: {
            label: 'Mot imposé',
            description: 'Chaque tour, tu reçois un mot au hasard : il doit apparaître dans ta phrase.',
            minPlayers: 3,
        },
        hidden: {
            label: 'Mots cachés',
            description: 'Une partie des mots de la phrase précédente est cachée : à toi de deviner !',
            minPlayers: 3,
        },
        meme: {
            label: 'Meme',
            description: "À chaque tour, tu reçois un meme différent (une image) : ta phrase doit coller avec lui !",
            minPlayers: 3,
        },
        duo: {
            label: 'Duo',
            description: "Les joueurs sont tirés au sort par équipes de deux et écrivent chaque phrase à quatre mains.",
            minPlayers: 4,
        },
    },
    DEFAULT_MODE: 'classic',

    // Mode « Mots cachés » : pourcentage des mots de la phrase précédente qui sont cachés
    HIDDEN_OPTIONS: [10, 25, 40, 60],
    DEFAULT_HIDDEN: 25,

    // Avertissement affiché quand il reste ce nombre de secondes
    LOW_TIME_WARNING: 10,

    // Récompenses en pièces
    COINS_PER_LIKE: 1,          // pour chaque like reçu sur une de ses phrases
    BEST_MESSAGE_BONUS: 10,     // pour l'auteur de la phrase la plus likée
    BEST_STORY_BONUS: 5,        // pour chaque auteur de l'histoire la plus likée
    WORD_BONUS: 2,              // mode « Mot imposé » : pour chaque phrase qui contient le mot
};
