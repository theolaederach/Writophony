// Function: Enregistre les données des parties dans le fichier game.json
// Author: NPone29
// Date: 02/12/2026
// Version: 1.0

const fs = require('fs');
const path = require('path');
const filePath = path.join(__dirname, '../../Test/game.json');

module.exports = async (data) => {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}