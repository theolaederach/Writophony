// Function: Tests des modes de jeu (équipes Duo, mots cachés, mot imposé, déroulement des tours)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const assert = require('node:assert/strict');
const test = require('node:test');
const Database = require('better-sqlite3');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const modes = require('../Functions/Game/modes');
const startGame = require('../Functions/Game/startGame');
const passNextRound = require('../Functions/Game/passNextRound');

function makeGame(names, mode, extra = {}) {
    const users = {};
    names.forEach((name, index) => (users[name] = { id: index + 1, name, userId: index + 1 }));
    return { game_id: 'TEST', status: 'waiting', laps: 1, current_round: 1, mode, users, rounds: {}, ...extra };
}

test('containsWord ignore accents, majuscules et accepte les pluriels', () => {
    assert.equal(modes.containsWord('Une FUSEE décolle', 'fusée'), true);
    assert.equal(modes.containsWord('Trois croissants chauds', 'croissant'), true);
    assert.equal(modes.containsWord('Le sous marin coule', 'sous-marin'), true);
    assert.equal(modes.containsWord('Un rebanane', 'banane'), false);
    assert.equal(modes.containsWord('', 'banane'), false);
});

test('maskSentence cache le bon nombre de mots, jamais tous', () => {
    const sentence = 'un deux trois quatre cinq six sept huit neuf dix';
    const hidden = (text) => text.split(' ').filter((w) => /^_+$/.test(w)).length;
    assert.equal(hidden(modes.maskSentence(sentence, 10)), 1);
    assert.equal(hidden(modes.maskSentence(sentence, 40)), 4);
    assert.equal(hidden(modes.maskSentence('deux mots', 100)), 1);
    assert.equal(modes.maskSentence('Seul.', 60), 'Seul.');
    // La ponctuation reste visible
    assert.match(modes.maskSentence('Bonjour, toi!', 60), /,|!/);
});

test('Duo : équipes de deux, la dernière de trois avec un nombre impair', () => {
    const game = makeGame(['a', 'b', 'c', 'd', 'e'], 'duo');
    assert.equal(modes.seatCount(game), 2);
    modes.formTeams(game);
    assert.deepEqual(game.teams.map((t) => t.members.length), [2, 3]);
    assert.deepEqual(game.teams.flatMap((t) => t.members).sort(), ['a', 'b', 'c', 'd', 'e']);
    for (const team of game.teams) {
        for (const member of team.members) assert.equal(modes.seatOf(game, member), team.key);
    }
});

test('Duo : une histoire par équipe, qui tourne entre les équipes', async () => {
    const game = makeGame(['a', 'b', 'c', 'd', 'e', 'f'], 'duo');
    await startGame([game], 'TEST');
    assert.equal(game.status, 'playing');
    assert.equal(game.rounds_count, 3);
    assert.deepEqual(Object.keys(game.rounds[1]).sort(), game.teams.map((t) => t.key).sort());

    for (const entry of Object.values(game.rounds[1])) entry.sentence = 'x';
    await passNextRound([game], 'TEST');
    const stories = Object.values(game.rounds[2]).map((e) => e.story).sort();
    assert.deepEqual(stories, [1, 2, 3]);
});

test('Duo : il faut au moins 4 joueurs', async () => {
    const game = makeGame(['a', 'b', 'c'], 'duo');
    await startGame([game], 'TEST');
    assert.equal(game.status, 'waiting');
});

test('Mots cachés : la phrase reçue est masquée au tour suivant', async () => {
    const game = makeGame(['a', 'b', 'c'], 'hidden', { hidden_percent: 60 });
    await startGame([game], 'TEST');
    game.rounds[1].a.sentence = 'le chat mange une pomme rouge';
    game.rounds[1].b.sentence = 'il pleut';
    game.rounds[1].c.sentence = 'fin';
    await passNextRound([game], 'TEST');

    const entry = Object.values(game.rounds[2]).find((e) => e.story === 1);
    assert.notEqual(entry.shown, 'le chat mange une pomme rouge');
    assert.equal(entry.shown.split(' ').length, 6);
    assert.match(entry.shown, /_{3,}/);
});

test('game_modes.sql se rejoue sans doublon et fournit assez de mots et de memes', () => {
    const sql = readFileSync(path.join(__dirname, '../db/src/game_modes.sql'), 'utf8');
    const database = new Database(':memory:');
    try {
        database.exec(sql);
        database.exec(sql);
        const words = database.prepare('SELECT COUNT(*) AS n FROM words').get().n;
        const memes = database.prepare('SELECT COUNT(*) AS n FROM memes').get().n;
        assert.ok(words >= 8, 'au moins un mot par joueur');
        assert.ok(memes >= 8, 'au moins un meme par joueur');
    } finally {
        database.close();
    }
});

test('Meme : chaque joueur reçoit un meme différent à chaque tour, affiché avant sa phrase', async () => {
    const realFetch = global.fetch;
    const ids = Array.from({ length: 20 }, (_, i) => `m${i}`);
    global.fetch = async () => ({
        ok: true,
        json: async () => ({ data: { memes: ids.map((id) => ({ name: `Meme ${id}`, url: `https://i.imgflip.com/${id}.jpg` })) } }),
    });
    try {
        const game = makeGame(['a', 'b', 'c'], 'meme');
        await startGame([game], 'TEST');
        const seen = [];
        for (let round = 1; round <= 3; round++) {
            const entries = Object.values(game.rounds[round]);
            const urls = entries.map((entry) => entry.meme?.url);
            assert.ok(urls.every(Boolean), `tour ${round} : chacun a un meme`);
            assert.equal(new Set(urls).size, 3, `tour ${round} : trois memes différents`);
            seen.push(...urls);
            for (const entry of entries) entry.sentence = 'x';
            if (round < 3) await passNextRound([game], 'TEST');
        }
        assert.equal(new Set(seen).size, 9, 'aucun meme ne revient pendant la partie');

        // Dans les histoires de fin, chaque phrase porte le meme reçu par son auteur
        const { buildStories } = require('../Functions/Game/broadcast');
        const lines = buildStories(game).flatMap((story) => story.lines);
        assert.ok(lines.every((line) => line.meme && line.meme.url));
    } finally {
        global.fetch = realFetch;
    }
});
