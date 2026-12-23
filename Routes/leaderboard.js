// Function: Route du classement des joueurs (une catégorie à la fois)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const express = require('express');
const leaderboardRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');
const { getLeaderboard } = require('../db/leaderboard');
const { getPlayerLook } = require('../Functions/playerLook');

// GET /leaderboard?category=likes : meilleurs joueurs de la catégorie et place du joueur connecté
leaderboardRouter.get('/', isLoggedIn, (req, res) => {
    const board = getLeaderboard(String(req.query.category ?? ''), req.user.id);
    res.json({
        ...board,
        top: board.top.map((row) => ({
            name: row.name,
            value: row.value,
            rank: row.rank,
            isMe: row.id === req.user.id,
            look: getPlayerLook(row.id, row.name),
        })),
        me: board.me && { ...board.me, name: req.user.name },
    });
});

module.exports = leaderboardRouter;
