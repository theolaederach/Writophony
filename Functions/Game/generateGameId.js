// Function: Génère un ID unique pour chaque partie (ce code a été repris de mon générateur d'ID pour mon bot Discord.)
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 27/11/2026
// Version: 1.0

module.exports = async (id_number = 6) => {
    let caracters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"];
    let ID = []
    for(let i = 0;i <= id_number;i++) ID.push(caracters[Math.floor(Math.random() * caracters.length)])

    return ID.join("")
}