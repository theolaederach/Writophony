// Function: Liste des succès (et des badges qu'ils donnent) : statistique suivie, objectif et récompense en pièces
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

// Niveaux des badges (couleur affichée dans le profil)
const TIERS = {
    1: { key: 'bronze', label: 'Bronze' },
    2: { key: 'silver', label: 'Argent' },
    3: { key: 'gold', label: 'Or' },
    4: { key: 'diamond', label: 'Diamant' },
};

// Catégories, dans l'ordre d'affichage
const CATEGORIES = {
    writing: 'Écriture',
    games: 'Parties',
    likes: 'Popularité',
    votes: 'Votes',
    collection: 'Collection',
};

// Statistiques suivies pour chaque joueur (colonnes de la table player_stats, sauf cosmetics_owned qui est calculée)
const STATS = {
    sentences_written: 'Phrases écrites',
    games_played: 'Parties jouées',
    games_hosted: 'Parties organisées',
    likes_received: 'Likes reçus',
    votes_given: 'Votes donnés',
    best_messages: 'Phrases les plus likées',
    best_stories: 'Histoires les plus likées',
    coins_earned: 'Pièces gagnées en partie',
    cosmetics_owned: 'Cosmétiques possédés',
};

// code : identifiant fixe (ne pas le changer, il est enregistré en base)
const ACHIEVEMENTS = [
    // Écriture
    { code: 'sentences_1', category: 'writing', stat: 'sentences_written', goal: 1, reward: 5, tier: 1, icon: '✏️', name: 'Premiers mots', description: 'Écris ta première phrase.' },
    { code: 'sentences_10', category: 'writing', stat: 'sentences_written', goal: 10, reward: 10, tier: 1, icon: '📝', name: 'Plume en herbe', description: 'Écris 10 bouts de phrase.' },
    { code: 'sentences_50', category: 'writing', stat: 'sentences_written', goal: 50, reward: 25, tier: 2, icon: '🖋️', name: 'Écrivain', description: 'Écris 50 bouts de phrase.' },
    { code: 'sentences_200', category: 'writing', stat: 'sentences_written', goal: 200, reward: 60, tier: 3, icon: '📚', name: 'Romancier', description: 'Écris 200 bouts de phrase.' },
    { code: 'sentences_500', category: 'writing', stat: 'sentences_written', goal: 500, reward: 150, tier: 4, icon: '🏛️', name: 'Légende de la plume', description: 'Écris 500 bouts de phrase.' },

    // Parties
    { code: 'games_1', category: 'games', stat: 'games_played', goal: 1, reward: 5, tier: 1, icon: '🎲', name: 'Bienvenue !', description: 'Termine ta première partie.' },
    { code: 'games_10', category: 'games', stat: 'games_played', goal: 10, reward: 20, tier: 2, icon: '🎮', name: 'Habitué', description: 'Termine 10 parties.' },
    { code: 'games_50', category: 'games', stat: 'games_played', goal: 50, reward: 60, tier: 3, icon: '🔥', name: 'Accro', description: 'Termine 50 parties.' },
    { code: 'games_100', category: 'games', stat: 'games_played', goal: 100, reward: 120, tier: 4, icon: '👑', name: 'Pilier du salon', description: 'Termine 100 parties.' },
    { code: 'host_1', category: 'games', stat: 'games_hosted', goal: 1, reward: 5, tier: 1, icon: '🏠', name: 'Maître des lieux', description: "Termine une partie en tant qu'hôte." },
    { code: 'host_10', category: 'games', stat: 'games_hosted', goal: 10, reward: 25, tier: 2, icon: '🎤', name: 'Animateur', description: "Termine 10 parties en tant qu'hôte." },

    // Popularité
    { code: 'likes_1', category: 'likes', stat: 'likes_received', goal: 1, reward: 5, tier: 1, icon: '👍', name: 'Premier fan', description: 'Reçois ton premier like.' },
    { code: 'likes_25', category: 'likes', stat: 'likes_received', goal: 25, reward: 20, tier: 2, icon: '💖', name: 'Populaire', description: 'Reçois 25 likes.' },
    { code: 'likes_100', category: 'likes', stat: 'likes_received', goal: 100, reward: 50, tier: 3, icon: '⭐', name: 'Star', description: 'Reçois 100 likes.' },
    { code: 'likes_500', category: 'likes', stat: 'likes_received', goal: 500, reward: 150, tier: 4, icon: '🌟', name: 'Icône', description: 'Reçois 500 likes.' },
    { code: 'best_message_1', category: 'likes', stat: 'best_messages', goal: 1, reward: 15, tier: 2, icon: '💬', name: 'Phrase culte', description: 'Écris la phrase la plus likée d\'une partie.' },
    { code: 'best_message_10', category: 'likes', stat: 'best_messages', goal: 10, reward: 60, tier: 3, icon: '🎯', name: 'Roi de la punchline', description: 'Écris 10 fois la phrase la plus likée.' },
    { code: 'best_story_1', category: 'likes', stat: 'best_stories', goal: 1, reward: 10, tier: 2, icon: '📖', name: 'Co-auteur à succès', description: "Participe à l'histoire la plus likée d'une partie." },
    { code: 'best_story_10', category: 'likes', stat: 'best_stories', goal: 10, reward: 50, tier: 3, icon: '🏆', name: 'Best-seller', description: "Participe 10 fois à l'histoire la plus likée." },
    { code: 'coins_100', category: 'likes', stat: 'coins_earned', goal: 100, reward: 20, tier: 2, icon: '💰', name: 'Tirelire', description: 'Gagne 100 pièces en partie.' },

    // Votes
    { code: 'votes_10', category: 'votes', stat: 'votes_given', goal: 10, reward: 5, tier: 1, icon: '🗳️', name: 'Critique', description: 'Vote pour 10 phrases.' },
    { code: 'votes_100', category: 'votes', stat: 'votes_given', goal: 100, reward: 25, tier: 2, icon: '⚖️', name: 'Membre du jury', description: 'Vote pour 100 phrases.' },

    // Collection
    { code: 'cosmetics_1', category: 'collection', stat: 'cosmetics_owned', goal: 1, reward: 5, tier: 1, icon: '🛍️', name: 'Coquet', description: 'Achète ton premier cosmétique.' },
    { code: 'cosmetics_5', category: 'collection', stat: 'cosmetics_owned', goal: 5, reward: 20, tier: 2, icon: '🎨', name: 'Collectionneur', description: 'Possède 5 cosmétiques.' },
    { code: 'cosmetics_20', category: 'collection', stat: 'cosmetics_owned', goal: 20, reward: 100, tier: 4, icon: '💎', name: 'Garde-robe complète', description: 'Possède les 20 cosmétiques.' },
];

module.exports = { ACHIEVEMENTS, TIERS, CATEGORIES, STATS };
