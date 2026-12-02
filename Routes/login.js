// Function: Fichier de routes pour les parties
// Author: theolaederach
// Date: 02/12/2026
// Version: 1.0

const express = require('express');
const loginRouter = express.Router();
const isLoggedIn = require('../Functions/isLoggedIn');

// Route pour le login (vérifie si l'utilisateur est déjà connecté)
const path = require('node:path');

loginRouter.get('/', (req, res) => {
  if (isLoggedIn(req)) {
    return res.redirect('/');
  }
  res.sendFile(path.join(__dirname, '..', 'Views', 'login.html'));
});

module.exports = loginRouter;
