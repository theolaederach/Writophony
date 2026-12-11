// Function: Lit et retourne les données des parties depuis le fichier game.json
// Author: NPone29
// Date: 02/12/2026
// Version: 1.0

const fs = require('fs');
const path = require('path');

module.exports = async (filePath = path.join(__dirname, '../../Test/game.json')) => {
    return await JSON.parse(fs.readFileSync(filePath, 'utf8'));
}