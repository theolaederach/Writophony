// Function: Fichier de test pour les fonctions de jeu
// Author: NPone29, Nathan-Morael, leonardyw
// Date: 04/12/2026
// Version: 1.0

const { startGame, getData, saveGame, createGame, userJoin } = require('../../Functions/Game/__export__');

async function test() {
    let data = await getData(); 
    console.log(data)
    data = await startGame(data, "FGX7UZS")

    await saveGame(data)
}

async function test2() {
    let data = await getData(); 
    console.log(data)
    data = await createGame(data, {
        "name": "Test",
        "userId": "123456"
    })
    await saveGame(data)
}

async function test3() {
    let data = await getData(); 
    console.log(data)
    data = await userJoin(data, "FGX7UZS", {
        "name": "Test3",
        "userId": "321231"
    })

    await saveGame(data)
}

test()
//test2()
//test3()