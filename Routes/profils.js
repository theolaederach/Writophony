// Function: Fichier de routes pour les profils d'utilisateurs
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 18/11/2026
// Version: 1.0

const express = require('express');
const profilsRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');

// Route pour afficher la page profil de l'utilisateur connecté
profilsRouter.get('/', isLoggedIn, (req, res) => {
    res.send('Your own profils page');
});

// Route pour afficher la page profil d'un utilisateur spécifique
profilsRouter.get('/:id', isLoggedIn, (req, res) => {
    const userId = req.params.id;

    res.send(`Profils page for user with ID: ${userId}`);
})

module.exports = profilsRouter;