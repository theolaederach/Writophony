// Function: Regroupe et exporte toutes les fonctions liées aux parties de jeu
// Author: NPone29
// Date: 02/12/2026
// Version: 1.0

const createGame = require('./createGame');
const addSentenceGame = require('./addSentenceGame');
const deleteGame = require('./deleteGame');
const generateGameId = require('./generateGameId');
const getData = require('./getGames');
const saveGame = require('./saveGame');
const passNextRound = require('./passNextRound');

module.exports = {
    createGame,
    addSentenceGame,
    deleteGame,
    generateGameId,
    getData,
    saveGame,
    passNextRound
}