// Function: Mode « Meme » : tire des images de memes au hasard avec l'API d'Imgflip (une par joueur et par tour)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0
//
// L'API https://api.imgflip.com/get_memes est gratuite et sans clé : elle renvoie les 100 modèles
// de memes les plus utilisés (images sans texte). La liste est gardée en mémoire quelques heures.
// Si l'API ne répond pas, on se rabat sur les memes en texte de la base (table memes).

const API_URL = 'https://api.imgflip.com/get_memes';
const CACHE_MS = 6 * 60 * 60 * 1000;
const TIMEOUT_MS = 5 * 1000;

let cache = { memes: [], fetchedAt: 0 };

async function fetchMemes() {
    if (cache.memes.length && Date.now() - cache.fetchedAt < CACHE_MS) return cache.memes;

    const response = await fetch(API_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Imgflip a répondu ${response.status}`);
    const json = await response.json();
    const memes = (json?.data?.memes ?? [])
        .filter((m) => typeof m.url === 'string' && m.url.startsWith('https://'))
        .map(({ name, url, width, height }) => ({ name, url, width, height }));
    if (!memes.length) throw new Error("Imgflip n'a renvoyé aucun meme.");

    cache = { memes, fetchedAt: Date.now() };
    return memes;
}

function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

// count memes différents : [{ name, url, width, height }] (url = null pour un meme en texte de secours)
async function pickMemes(count) {
    try {
        const memes = shuffle(await fetchMemes());
        return Array.from({ length: count }, (_, i) => memes[i % memes.length]);
    } catch (error) {
        console.error('Memes Imgflip indisponibles, memes en texte utilisés :', error.message);
        const { randomMemes } = require('../../db/gameModes');
        const texts = randomMemes(count);
        return Array.from({ length: count }, (_, i) => ({ name: texts[i % texts.length] ?? 'Meme mystère', url: null }));
    }
}

module.exports = { pickMemes };
