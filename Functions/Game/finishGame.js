// Function: Calcule le palmarès de fin de partie (likes) et verse les pièces gagnées aux joueurs
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv
// Date: 16/12/2026
// Version: 1.0

const { buildStories, countVotes } = require('./broadcast');
const { add_money } = require('../../db/users.js');
const config = require('./config');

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

    const lines = [];
    const storyScores = stories.map((story, storyIndex) => {
        let likes = 0;
        for (const line of story.lines) {
            const votes = countVotes(game, line.id);
            likes += votes.likes;
            lines.push({ ...line, ...votes, owner: story.owner, storyIndex });

            // +1 pièce par like reçu
            if (earnings[line.author]) {
                earnings[line.author].likes += votes.likes;
                earnings[line.author].coins += votes.likes * config.COINS_PER_LIKE;
            }
        }
        return { owner: story.owner, storyIndex, likes, authors: [...new Set(story.lines.map((l) => l.author))] };
    });

    // Bonus pour la (ou les) phrase(s) la plus likée
    const bestMessages = bestOf(lines);
    for (const line of bestMessages) {
        if (earnings[line.author]) earnings[line.author].coins += config.BEST_MESSAGE_BONUS;
    }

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

    game.results = {
        bestMessages: bestMessages.map(({ author, sentence, likes, owner }) => ({ author, sentence, likes, owner })),
        bestStories: bestStories.map(({ owner, storyIndex, likes }) => ({ owner, storyIndex, likes })),
        earnings: Object.values(earnings).sort((a, b) => b.coins - a.coins || b.likes - a.likes),
        bonuses: {
            perLike: config.COINS_PER_LIKE,
            bestMessage: config.BEST_MESSAGE_BONUS,
            bestStory: config.BEST_STORY_BONUS,
        },
    };
    return game.results;
};
