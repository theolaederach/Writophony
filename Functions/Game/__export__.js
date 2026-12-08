// Function: Regroupe et exporte toutes les fonctions liées aux parties de jeu
// Author: NPone29
// Date: 04/12/2026
// Version: 1.1

const createGame = require('./createGame');
const addSentenceGame = require('./addSentenceGame');
const deleteGame = require('./deleteGame');
const generateGameId = require('./generateGameId');
const getData = require('./getGames');
const saveGame = require('./saveGame');
const passNextRound = require('./passNextRound');
const startGame = require('./startGame');
const userJoin = require('./userJoin');

module.exports = {
    createGame,
    addSentenceGame,
    deleteGame,
    generateGameId,
    getData,
    saveGame,
    passNextRound,
    startGame,
    userJoin
}
