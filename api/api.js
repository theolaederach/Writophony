// Function: Fichier de gestion de l'api
// Author: aurelien-nicollas-cpnv
// Date: 04/12/2026
// Version: 1.0

const socket_module = require('../socket')
console.log(socket_module)
const { request } = require('express');

let socket = socket_module.getIO();

// Importation des fonctions
const {
  createGame,
  addSentenceGame,
  deleteGame,
  generateGameId,
  getData,
  saveGame,
  passNextRound,
  userJoin
} = require('../functions/Game/__export__');

// Notification de connexion côté serveur
socket.on('connection', (io) => {
    console.log('A user connected');

    socket.on("join_game", (username) => {
        let data = getData();
        data = userJoin(username)
        saveGame(data);
    })
});

function test() {
    setInterval(() => {
        socket.emit('test', "test")
    }, 1000)
}

socket.on('createGame', (data) => {
    //createGame(host, player_count, rounds_count, time_per_round)
    console.log(data);
    console.log('recived')
});

module.exports = { test }