// Function: Fichier principal de l'application WritoPhony
// Author: NPone29
// Date: 11/12/2026
// Version: 1.1

const express = require('express');
const nunjucks = require('nunjucks');
const http = require('http');
const socket = require('./socket');
const isLoggedIn = require('./Functions/isLoggedIn');
const { players } = require("./db/users.js");

const app = express();
const server = http.createServer(app);
const io = socket.init(server);
const port = 3000;

// Configuration de Nunjucks (permet de pouvoir utiliser des templates HTML)
nunjucks.configure('Views', {
    autoescape: true,
    express: app,
    watch: true
})

// Route principale
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/Views/base.html');
});

// Route pour le login (vérifie si l'utilisateur est déjà connecté)
app.get('/login', (req, res) => {
    if (isLoggedIn()) {
        res.redirect('/');
        return;
    }
    res.send('Login page');
});

// Route pour s'inscrire (vérifie si l'utilisateur est déjà connecté)
app.get('/register', (req, res) => {
    if (isLoggedIn()) {
        res.redirect('/');
        return;
    }
    res.send('Register page');
});

// Route pour se déconnecter (vérifie si l'utilisateur n'est pas connecté)
app.get('/logout', (req, res) => {
    if(!isLoggedIn()) {
        res.redirect('/login');
        return;
    }

    res.send('Logout page');
});

// Routes pour les profils et les parties
app.use('/profiles', require('./routes/profils'));
app.use('/games', require('./routes/games'));
app.use('/api', require('./routes/api'))


//
app.use(express.static(__dirname + '/public'));


// Démarrage du serveur
server.listen(port, () => {
  console.log(`[WritoPhony] Server is running on http://localhost:${port}`);
});