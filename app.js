// Function: Fichier principal de l'application WritoPhony
// Author: NPone29
// Date: 18/11/2026
// Version: 1.0

const express = require('express');
const nunjucks = require('nunjucks');
const http = require('http');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');
const isLoggedIn = require('./Functions/isLoggedIn');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const port = 3000;

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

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


// L'inscription se fait depuis le formulaire de connexion.
app.get('/register', (req, res) => {
    if (isLoggedIn(req)) {
        res.redirect('/');
        return;
    }
    res.redirect('/login');
});

// Route pour se déconnecter (vérifie si l'utilisateur n'est pas connecté)
app.get('/logout', (req, res) => {
    if (!isLoggedIn(req)) {
        return res.redirect('/login');
    }

    res.clearCookie('token', { path: '/' });
    return res.redirect('/login');
});

// Routes pour les profils et les parties
app.use('/profiles', require('./Routes/profils'));
app.use('/games', require('./Routes/games'));
app.use('/login', require('./Routes/login'));
app.use('/api', require('./Routes/auth'));


//
app.use(express.static(__dirname + '/public'));


io.on('connection', (socket) => {
    console.log('A user connected');
});

// Démarrage du serveur
server.listen(port, () => {
  console.log(`[WritoPhony] Server is running on http://localhost:${port}`);
});
