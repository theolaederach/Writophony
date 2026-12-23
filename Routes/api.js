// Function: Fichier de routes pour l'api
// Author: aurelien-nicollas-cpnv, theolaederach, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.1

const express = require('express');
const apiRouter = express.Router();
require('../api/api'); // Enregistre les événements WebSocket du jeu

apiRouter.get('/', (req, res) => {
    res.json({ status: 'ok' });
});

module.exports = apiRouter;
