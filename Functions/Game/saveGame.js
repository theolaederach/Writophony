// Function: Enregistre les données des parties (en mémoire)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.1

const store = require('./store');

module.exports = async (data) => {
    store.set(data);
}
