// Function: Fichier de routes pour les parties
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.1

const express = require('express');
const gamesRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');
const { getData } = require('../Functions/Game/__export__');
const getPageData = require('../Functions/pageData');

// Route pour afficher la page des parties
gamesRouter.get('/', isLoggedIn, (req, res) => {
    res.send('Redirect to the games page');
});

// Page du salon d'une partie (id générer automatiquement par le serveur)
gamesRouter.get('/:id', isLoggedIn, async (req, res) => {
    const game = (await getData()).find((g) => g.game_id === req.params.id);
    if (!game) return res.redirect('/');
    res.render('salon.html', { ...getPageData(req.user), gameId: game.game_id });
});

module.exports = gamesRouter;