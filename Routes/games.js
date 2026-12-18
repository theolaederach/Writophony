// Function: Fichier de routes pour les parties
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 18/12/2026
// Version: 1.2

const express = require('express');
const gamesRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');
const { getData } = require('../Functions/Game/__export__');
const getPageData = require('../Functions/pageData');
const config = require('../Functions/Game/config');

// Route pour afficher la page des parties
gamesRouter.get('/', isLoggedIn, (req, res) => {
    res.send('Redirect to the games page');
});

// Page du salon d'une partie (id générer automatiquement par le serveur)
gamesRouter.get('/:id', isLoggedIn, async (req, res) => {
    const game = (await getData()).find((g) => g.game_id === req.params.id);
    if (!game) return res.redirect('/');
    res.render('salon.html', {
        ...getPageData(req.user),
        gameId: game.game_id,
        timeOptions: config.TIME_OPTIONS,
        lengthOptions: config.LENGTH_OPTIONS,
        lapsOptions: config.LAPS_OPTIONS,
        sizeOptions: config.SIZE_OPTIONS,
        maxLength: game.max_length ?? config.DEFAULT_LENGTH,
    });
});

// Illustration générée pour une histoire (réservée aux joueurs de la partie)
gamesRouter.get('/:id/images/:story', isLoggedIn, async (req, res) => {
    const game = (await getData()).find((g) => g.game_id === req.params.id);
    const image = game?.images?.[Number(req.params.story)];

    if (!game || !game.users[req.user.name]) return res.sendStatus(404);
    if (!image || image.status !== 'ready') return res.sendStatus(404);

    res.set('Cache-Control', 'private, max-age=600');
    res.type(image.type).send(image.data);
});

module.exports = gamesRouter;