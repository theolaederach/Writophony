-- Contenu des modes de jeu (exécuté à chaque démarrage : ne crée et n'ajoute que ce qui manque)

-- Mode « Mot imposé » : mots à placer dans sa phrase
CREATE TABLE IF NOT EXISTS words (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    word TEXT    NOT NULL UNIQUE
);

-- Mode « Meme » : situations ajoutées au contexte de la phrase reçue
CREATE TABLE IF NOT EXISTS memes (
    id   INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT    NOT NULL UNIQUE
);

INSERT OR IGNORE INTO words (word) VALUES
    ('baguette'), ('dinosaure'), ('licorne'), ('fromage'), ('fusée'),
    ('pingouin'), ('parapluie'), ('pirate'), ('banane'), ('sorcière'),
    ('aspirateur'), ('trampoline'), ('volcan'), ('moustache'), ('raclette'),
    ('robot'), ('chaussette'), ('dragon'), ('croissant'), ('fantôme'),
    ('tracteur'), ('kangourou'), ('trompette'), ('cactus'), ('extraterrestre'),
    ('hamster'), ('château'), ('pizza'), ('ninja'), ('girafe'),
    ('sous-marin'), ('vampire'), ('escargot'), ('télécommande'), ('chocolat'),
    ('magicien'), ('tornade'), ('poulet'), ('princesse'), ('météorite'),
    ('grand-mère'), ('accordéon'), ('saucisson'), ('yéti'), ('karaoké'),
    ('boussole'), ('crocodile'), ('wifi'), ('fondue'), ('trottinette');

INSERT OR IGNORE INTO memes (text) VALUES
    ('This is fine 🔥 : tout brûle mais tout va bien.'),
    ('C''est pas faux.'),
    ('Quand tu te rends compte que c''est lundi demain.'),
    ('Ah bah bravo, il fallait pas le faire.'),
    ('Personne : … Absolument personne : …'),
    ('Le chat qui crie sur la table 🐱 : « Je n''ai rien fait ! »'),
    ('Ça va bien se passer.'),
    ('Et c''est là que tout a basculé…'),
    ('Moi, avant : 😎 / Moi, après : 😱'),
    ('Instant gênance.'),
    ('Mais il est où le problème ?'),
    ('Le petit hamster qui se retourne, l''air dramatique.'),
    ('Oups, j''ai appuyé sur le mauvais bouton.'),
    ('POV : tu as oublié pourquoi tu es entré dans la pièce.'),
    ('Il a dit « Trust me bro ».'),
    ('Plot twist : c''était un rêve depuis le début.'),
    ('Quelqu''un a commandé une pizza ?'),
    ('Le chien qui fait « Hmm » en penchant la tête.'),
    ('Calme-toi, c''est que du fromage.'),
    ('Tout le monde applaudit lentement 👏.'),
    ('Erreur 404 : logique introuvable.'),
    ('Pendant ce temps, à Vera Cruz…'),
    ('Ce n''est pas un bug, c''est une fonctionnalité.'),
    ('Le boss final apparaît.');
