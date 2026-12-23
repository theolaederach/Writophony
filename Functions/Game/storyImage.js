// Function: Génère l'illustration d'une histoire, quand l'hôte la demande, avec Cloudflare Workers AI
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 16/12/2026
// Version: 1.0
//
// Configuration (fichier .env à la racine, voir .env.example) :
//   CLOUDFLARE_ACCOUNT_ID : identifiant du compte Cloudflare
//   CLOUDFLARE_API_TOKEN  : jeton d'API avec la permission "Workers AI"
// Sans ces deux variables, la partie fonctionne normalement, simplement sans image.

const { buildStories } = require('./broadcast');

const MODEL = '@cf/black-forest-labs/flux-1-schnell';
const MAX_PROMPT_LENGTH = 2000;    // le modèle accepte 2048 caractères au maximum
const TIMEOUT_MS = 60 * 1000;

function isEnabled() {
    return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
}

// Texte envoyé au modèle : une consigne de style suivie de l'histoire complète
function buildPrompt(story) {
    const text = story.lines.map((line) => line.sentence).filter(Boolean).join(' ');
    if (!text) return null;
    const prompt = `Illustration colorée et amusante, style livre d'images, sans aucun texte, qui représente cette histoire : ${text}`;
    return prompt.slice(0, MAX_PROMPT_LENGTH);
}

// Appelle l'API Cloudflare et retourne l'image (Buffer + type)
async function generateImage(prompt) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/${MODEL}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt, steps: 4 }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Cloudflare AI a répondu ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }

    const json = await response.json();
    const base64 = json?.result?.image;
    if (!base64) throw new Error('Cloudflare AI n\'a pas renvoyé d\'image.');

    const data = Buffer.from(base64, 'base64');
    // PNG commence par 0x89 'P' ; sinon c'est du JPEG
    const type = data[0] === 0x89 && data[1] === 0x50 ? 'image/png' : 'image/jpeg';
    return { data, type };
}

// Génère l'illustration d'une seule histoire, à la demande de l'hôte (bouton dans les résultats).
// game.images[index] passe à "pending", puis à "ready" ou "error" ; onUpdate prévient les joueurs.
// Retourne false si la demande est refusée (images désactivées, histoire vide, image déjà en cours ou prête).
function generateStoryImage(game, index, onUpdate) {
    if (!isEnabled()) return false;

    const story = buildStories(game)[index];
    const prompt = story ? buildPrompt(story) : null;
    if (!prompt) return false;

    game.images ??= [];
    const current = game.images[index]?.status;
    if (current === 'pending' || current === 'ready') return false;

    const images = game.images;
    images[index] = { status: 'pending' };

    generateImage(prompt)
        .then(({ data, type }) => {
            images[index] = { status: 'ready', data, type };
        })
        .catch((error) => {
            console.error(`Image de l'histoire ${index + 1} (partie ${game.game_id}) :`, error.message);
            images[index] = { status: 'error' };
        })
        .then(() => {
            // L'hôte a pu relancer une partie entre-temps : cette image ne concerne plus personne
            if (game.images === images) return onUpdate();
        })
        .catch((error) => console.error(error));

    return true;
}

module.exports = { generateStoryImage, isEnabled };
