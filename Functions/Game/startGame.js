// Function: Démarre une partie et prépare le premier tour pour chaque joueur
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.2

const config = require('./config');
const { modeOf, isDuo, seats, formTeams, prepareRound } = require('./modes');
const { pickMemes } = require('./memeImages');

module.exports = async (data, gameId) => {

    if (!data || !Array.isArray(data)) {
        console.error('Invalid game data format. Expected an array.');
        return data;
    }

    const game = data.find(game => game.game_id === gameId);
    if (!game) {
        console.error('Game not found.');
        return data;
    }

    if (Object.keys(game.users).length < config.MODES[modeOf(game)].minPlayers) {
        console.error('Not enough players to start the game.');
        return data;
    }

    // Mode Meme : un meme différent par joueur et par tour, tous tirés d'un coup au lancement
    // (avant tout le reste, car l'appel à l'API prend du temps : un joueur peut arriver ou l'hôte relancer entre-temps)
    let memes = null;
    if (modeOf(game) === 'meme') {
        const players = Object.keys(game.users).length;
        memes = await pickMemes(Math.min(100, players * players * (game.laps ?? 1)));
        if (game.status !== 'waiting') return data;
    }

    // Mode Duo : les équipes sont tirées au sort au lancement
    if (isDuo(game)) formTeams(game);
    else delete game.teams;

    game.status = "playing"
    // Temps de jeu (classement) : compté du lancement jusqu'à la fin de l'écriture
    game.started_at = Date.now();
    game.rounds_count = seats(game).length * (game.laps ?? 1);
    game.meme_pool = memes;

    if (!game.rounds[game.current_round]) {
        game.rounds[game.current_round] = {};
    }

    // Chaque place (joueur, ou équipe en Duo) commence sa propre histoire
    for (const seat of seats(game)) {
        game.rounds[game.current_round][seat.key] = {
            sentence: "",
            story: seat.id
        };
    }

    // Mot à placer, meme… selon le mode
    prepareRound(game);

    return data;
}