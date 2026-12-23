// Function: Routes des succès et badges : avancement du joueur connecté et récupération des récompenses
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const express = require('express');
const achievementsRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');
const { getAchievementsState, claimAchievement } = require('../db/achievements');
const { recordProgress } = require('../Functions/Achievements/progress');
const { get_money } = require('../db/users');

// Succès, badges et statistiques du joueur connecté
achievementsRouter.get('/', isLoggedIn, (req, res) => {
    // Rattrape les succès atteints sans avoir été débloqués (ex. cosmétiques achetés avant l'ajout des succès)
    recordProgress(req.user.id);
    res.json({ ...getAchievementsState(req.user.id), money: get_money(req.user.id) });
});

// Récupérer les pièces d'un succès débloqué
achievementsRouter.post('/:code/claim', isLoggedIn, (req, res) => {
    try {
        const reward = claimAchievement(req.user.id, String(req.params.code));
        res.json({ ...getAchievementsState(req.user.id), money: get_money(req.user.id), reward });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

module.exports = achievementsRouter;
