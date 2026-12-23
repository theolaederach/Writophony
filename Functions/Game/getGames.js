// Function: Retourne les données des parties (stockées en mémoire)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.1

const store = require('./store');

module.exports = async () => {
    return store.get();
}
