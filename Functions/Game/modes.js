// Function: Règles propres à chaque mode de jeu (équipes du mode Duo, mot imposé, mots cachés, memes)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0
//
// Une « place » (seat) est ce qui écrit une phrase à chaque tour et possède une histoire :
// un joueur dans les modes solo, une équipe dans le mode Duo. game.rounds[tour] est indexé par la clé de la place.

const config = require('./config');

function modeOf(game) {
    return config.MODES[game.mode] ? game.mode : config.DEFAULT_MODE;
}

function isDuo(game) {
    return modeOf(game) === 'duo';
}

function orderedUsers(game) {
    return Object.values(game.users).sort((a, b) => a.id - b.id);
}

// Places de la partie, dans l'ordre des histoires : [{ key, id, members }]
function seats(game) {
    if (isDuo(game) && game.teams) return game.teams;
    return orderedUsers(game).map((user) => ({ key: user.name, id: user.id, members: [user.name] }));
}

// Nombre de places (avant le lancement en Duo : équipes de deux, la dernière peut en avoir trois)
function seatCount(game) {
    if (isDuo(game)) return game.teams ? game.teams.length : Math.floor(Object.keys(game.users).length / 2);
    return Object.keys(game.users).length;
}

// Clé de la place d'un joueur (son pseudo, ou le nom de son équipe)
function seatOf(game, playerName) {
    return seats(game).find((seat) => seat.members.includes(playerName))?.key ?? null;
}

function membersOf(game, seatKey) {
    return seats(game).find((seat) => seat.key === seatKey)?.members ?? [seatKey];
}

function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// Mode Duo : équipes de deux tirées au sort (avec un nombre impair, la dernière équipe a trois joueurs)
function formTeams(game) {
    const names = shuffle(orderedUsers(game).map((user) => user.name));
    const groups = [];
    for (let i = 0; i + 1 < names.length; i += 2) groups.push(names.slice(i, i + 2));
    if (names.length % 2 === 1) groups[groups.length - 1].push(names[names.length - 1]);

    game.teams = groups.map((members, index) => ({ key: members.join(' & '), id: index + 1, members }));
}

// Dernière phrase écrite dans une histoire avant le tour en cours (null si c'est le premier tour)
function getLastSentence(game, storyId) {
    for (let round = game.current_round - 1; round >= 1; round--) {
        const entry = Object.values(game.rounds[round] ?? {}).find((e) => e.story === storyId);
        if (entry) return entry.sentence;
    }
    return null;
}

// Mode « Mots cachés » : remplace environ percent % des mots par des tirets bas
// (au moins un mot caché, et jamais tous, dès que la phrase a deux mots ou plus)
function maskSentence(text, percent) {
    if (!text) return text;
    const parts = text.split(/(\s+)/);
    const wordIndexes = parts.map((part, index) => (/[\p{L}\p{N}]/u.test(part) ? index : -1)).filter((i) => i >= 0);
    if (wordIndexes.length < 2) return text;

    const count = Math.min(wordIndexes.length - 1, Math.max(1, Math.round((wordIndexes.length * percent) / 100)));
    for (const index of shuffle(wordIndexes).slice(0, count)) {
        // La ponctuation autour du mot reste visible
        parts[index] = parts[index].replace(/[\p{L}\p{N}'’-]+/u, (word) => '_'.repeat(Math.min(8, Math.max(3, word.length))));
    }
    return parts.join('');
}

// Texte sans accents, en minuscules, les tirets remplacés par des espaces (pour comparer des mots)
function normalize(text) {
    return String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-’']/g, ' ');
}

// Mode « Mot imposé » : la phrase contient-elle le mot ? (accents et majuscules ignorés, « chats » compte pour « chat »)
function containsWord(sentence, word) {
    if (!word || !sentence) return false;
    const escaped = normalize(word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}`).test(normalize(sentence));
}

// Prépare les entrées du tour en cours selon le mode : mot à placer, meme à utiliser, phrase précédente masquée
function prepareRound(game) {
    const entries = Object.values(game.rounds[game.current_round] ?? {});
    const mode = modeOf(game);

    if (mode === 'word') {
        // Chargé seulement ici : les règles des modes restent utilisables sans base de données (tests)
        const { randomWords } = require('../../db/gameModes');
        const picks = randomWords(entries.length);
        entries.forEach((entry, index) => {
            entry.word = picks.length ? picks[index % picks.length] : null;
        });
    }

    if (mode === 'meme') {
        // Un meme différent pour chaque joueur, à chaque tour (tirés au lancement dans game.meme_pool)
        const pool = game.meme_pool ?? [];
        const offset = (game.current_round - 1) * entries.length;
        entries.forEach((entry, index) => {
            entry.meme = pool.length ? pool[(offset + index) % pool.length] : null;
        });
    }

    if (mode === 'hidden') {
        const percent = game.hidden_percent ?? config.DEFAULT_HIDDEN;
        for (const entry of entries) {
            const previous = getLastSentence(game, entry.story);
            if (previous) entry.shown = maskSentence(previous, percent);
        }
    }
}

// Ce que le mode a ajouté à une phrase, montré dans les histoires de fin
function lineTwist(game, entry) {
    const mode = modeOf(game);
    if (mode === 'word' && entry.word) return { word: entry.word, wordUsed: containsWord(entry.sentence, entry.word) };
    // Mode Meme : le meme que le joueur avait reçu pour écrire cette phrase ({ name, url })
    if (mode === 'meme' && entry.meme) return { meme: entry.meme };
    return {};
}

module.exports = {
    modeOf,
    isDuo,
    seats,
    seatCount,
    seatOf,
    membersOf,
    formTeams,
    getLastSentence,
    maskSentence,
    containsWord,
    prepareRound,
    lineTwist,
};
