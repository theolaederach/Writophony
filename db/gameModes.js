// Function: Lecture en base des mots (mode « Mot imposé ») et des memes (mode « Meme »)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

const { db } = require("./database.js");

const randomWordsQuery = db.prepare("SELECT word FROM words ORDER BY RANDOM() LIMIT ?");
const randomMemesQuery = db.prepare("SELECT text FROM memes ORDER BY RANDOM() LIMIT ?");

// count mots différents tirés au hasard (moins s'il n'y en a pas assez en base)
function randomWords(count) {
  return randomWordsQuery.all(count).map((row) => row.word);
}

// count memes différents tirés au hasard
function randomMemes(count) {
  return randomMemesQuery.all(count).map((row) => row.text);
}

module.exports = { randomWords, randomMemes };
