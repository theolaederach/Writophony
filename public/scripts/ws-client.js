// Function: Ouvre la connexion WebSocket partagée par les scripts des pages (accueil.js, salon.js)
// Author: aurelien-nicollas-cpnv, NPone29, theolaederach, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.2

const socket = io();

socket.on('connect', () => {
  console.log('Connected to server');
});

socket.on('connect_error', (error) => {
  console.error('Connexion refusée :', error.message);
});
