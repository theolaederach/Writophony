// Function: Fichier de routes pour l'api
// Author: aurelien-nicollas-cpnv
// Date: 04/12/2026
// Version: 1.0

const express = require('express');
const apiRouter = express.Router();
const api = require('../api/api')
// const isLoggedIn = require('../Functions/isLoggedIn');

apiRouter.get('/', (req, res) => {
    api.test()
});



module.exports = apiRouter;