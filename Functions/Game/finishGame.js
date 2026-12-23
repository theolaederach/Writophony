// Function: Calcule le palmarès de fin de partie (likes) et verse les pièces gagnées aux joueurs
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.0

const { buildStories, countVotes } = require('./broadcast');
const { add_money } = require('../../db/users.js');
const config = require('./config');
const { modeOf } = require('./modes');
const { recordResults } = require('../Achievements/progress');

// Garde tous les éléments ex æquo ayant le plus de likes (aucun si personne n'a de like)
function bestOf(items) {
    const max = Math.max(0, ...items.map((item) => item.likes));
    return max > 0 ? items.filter((item) => item.likes === max) : [];
}

module.exports = (game) => {
    // Les pièces ne sont versées qu'une seule fois
    if (game.results) return game.results;

    const stories = buildStories(game);
    const earnings = {};
    for (const name of Object.keys(game.users)) earnings[name] = { name, likes: 0, coins: 0 };

    // Une phrase rapporte à tous les joueurs de sa place (les deux équipiers en Duo)
    const credit = (members, likes, coins) => {
        for (const member of members) {
            if (!earnings[member]) continue;
            earnings[member].likes += likes;
            earnings[member].coins += coins;
        }
    };

    const lines = [];
    const storyScores = stories.map((story, storyIndex) => {
        let likes = 0;
        for (const line of story.lines) {
            const votes = countVotes(game, line.id);
            likes += votes.likes;
            lines.push({ ...line, ...votes, owner: story.owner, storyIndex });

            // +1 pièce par like reçu
            credit(line.members, votes.likes, votes.likes * config.COINS_PER_LIKE);

            // Mode « Mot imposé » : bonus pour chaque phrase qui contient le mot
            if (line.wordUsed) credit(line.members, 0, config.WORD_BONUS);
        }
        return { owner: story.owner, storyIndex, likes, authors: [...new Set(story.lines.flatMap((l) => l.members))] };
    });

    // Bonus pour la (ou les) phrase(s) la plus likée
    const bestMessages = bestOf(lines);
    for (const line of bestMessages) credit(line.members, 0, config.BEST_MESSAGE_BONUS);

    // Bonus pour chaque auteur de la (ou des) histoire(s) la plus likée
    const bestStories = bestOf(storyScores);
    for (const story of bestStories) {
        for (const author of story.authors) {
            if (earnings[author]) earnings[author].coins += config.BEST_STORY_BONUS;
        }
    }

    // Versement des pièces sur les comptes
    for (const entry of Object.values(earnings)) {
        const userId = game.users[entry.name]?.userId;
        if (userId) add_money(userId, entry.coins);
    }

    // Succès : likes reçus, pièces gagnées, votes donnés, meilleures phrases et histoires
    recordResults(
        game,
        Object.values(earnings),
        bestMessages.map((line) => line.members ?? [line.author]),
        bestStories.map((story) => story.authors),
    );

    game.results = {
        bestMessages: bestMessages.map(({ author, by, sentence, likes, owner }) => ({ author, by, sentence, likes, owner })),
        bestStories: bestStories.map(({ owner, storyIndex, likes }) => ({ owner, storyIndex, likes })),
        earnings: Object.values(earnings).sort((a, b) => b.coins - a.coins || b.likes - a.likes),
        bonuses: {
            perLike: config.COINS_PER_LIKE,
            bestMessage: config.BEST_MESSAGE_BONUS,
            bestStory: config.BEST_STORY_BONUS,
            word: modeOf(game) === 'word' ? config.WORD_BONUS : null,
        },
    };
    return game.results;
};
