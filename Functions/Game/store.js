// Function: Stocke les parties en mémoire (partagé entre le serveur et la boucle de jeu)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.0

let games = [];

module.exports = {
    get: () => games,
    set: (data) => {
        games = data;
    }
};
