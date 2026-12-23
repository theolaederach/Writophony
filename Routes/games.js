// Function: Fichier de routes pour les parties
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.2

const express = require('express');
const gamesRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');
const { getData } = require('../Functions/Game/__export__');
const getPageData = require('../Functions/pageData');
const config = require('../Functions/Game/config');
const QRCode = require('qrcode');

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
        modes: config.MODES,
        hiddenOptions: config.HIDDEN_OPTIONS,
        maxLength: game.max_length ?? config.DEFAULT_LENGTH,
    });
});

// QR code du lien de la partie (affiché dans le salon pour que les amis la rejoignent, même si elle est privée)
gamesRouter.get('/:id/qr.svg', isLoggedIn, async (req, res) => {
    const game = (await getData()).find((g) => g.game_id === req.params.id);
    if (!game || !game.users[req.user.name]) return res.sendStatus(404);

    // Adresse utilisée par l'hôte : ouvre le site avec l'IP du PC (ex. http://192.168.1.20:3000) pour que les téléphones y accèdent
    const url = `${req.protocol}://${req.get('host')}/games/${encodeURIComponent(game.game_id)}`;
    const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' });
    res.set('Cache-Control', 'private, max-age=600');
    res.type('image/svg+xml').send(svg);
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