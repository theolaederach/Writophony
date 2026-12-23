-- SQLite schema for writophony

PRAGMA foreign_keys = ON;

DROP TABLE IF EXISTS players_quests;
DROP TABLE IF EXISTS players_cosmetics;
DROP TABLE IF EXISTS auth_sessions;
DROP TABLE IF EXISTS quests;
DROP TABLE IF EXISTS players;
DROP TABLE IF EXISTS cosmetics;
DROP TABLE IF EXISTS words;
DROP TABLE IF EXISTS memes;
-- Les tables words et memes sont créées et remplies par game_modes.sql

-- Registered players
CREATE TABLE players (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    money         INTEGER NOT NULL DEFAULT 0 CHECK (money >= 0),
    banner_id     INTEGER REFERENCES cosmetics (id) ON DELETE SET NULL,
    frame_id      INTEGER REFERENCES cosmetics (id) ON DELETE SET NULL,
    avatar_color  TEXT,
    created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Opaque login sessions; only the token digest is stored
CREATE TABLE auth_sessions (
    token_hash TEXT PRIMARY KEY CHECK (length(token_hash) = 64),
    player_id  INTEGER NOT NULL,
    created_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at INTEGER NOT NULL,
    CONSTRAINT fk_auth_sessions_player_id
        FOREIGN KEY (player_id) REFERENCES players (id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Cosmetics sold in the shop (rarity: 1 = common, 2 = rare, ...)
CREATE TABLE cosmetics (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL UNIQUE,
    path        TEXT    NOT NULL,
    type        INTEGER NOT NULL DEFAULT 1 CHECK (rarity >= 1),
    price       INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
    rarity      INTEGER NOT NULL DEFAULT 1 CHECK (rarity >= 1),
    isBuyable   BOOLEAN NOT NULL DEFAULT True
);

-- Cosmetics owned by players (a player can own a cosmetic only once)
CREATE TABLE players_cosmetics (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    players_id   INTEGER NOT NULL,
    cosmetics_id INTEGER NOT NULL,
    CONSTRAINT uq_players_cosmetics_players_id_cosmetics_id
        UNIQUE (players_id, cosmetics_id),
    CONSTRAINT fk_players_cosmetics_players_id
        FOREIGN KEY (players_id) REFERENCES players (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_players_cosmetics_cosmetics_id
        FOREIGN KEY (cosmetics_id) REFERENCES cosmetics (id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Achievements that give money and/or a cosmetic
CREATE TABLE quests (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT NOT NULL UNIQUE,
    description      TEXT,
    money_reward     INTEGER CHECK (money_reward IS NULL OR money_reward >= 0),
    cosmetics_reward INTEGER,
    CONSTRAINT fk_quests_cosmetics_reward
        FOREIGN KEY (cosmetics_reward) REFERENCES cosmetics (id)
        ON DELETE SET NULL ON UPDATE CASCADE
);

-- Quests completed by players
CREATE TABLE players_quests (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    players_id   INTEGER NOT NULL,
    quests_id    INTEGER NOT NULL,
    completed_at TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_players_quests_players_id_quests_id
        UNIQUE (players_id, quests_id),
    CONSTRAINT fk_players_quests_players_id
        FOREIGN KEY (players_id) REFERENCES players (id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_players_quests_quests_id
        FOREIGN KEY (quests_id) REFERENCES quests (id)
        ON DELETE CASCADE ON UPDATE CASCADE
);

-- Indexes on foreign keys (the UNIQUE constraints already cover players_id)
CREATE INDEX idx_players_cosmetics_cosmetics_id ON players_cosmetics (cosmetics_id);
CREATE INDEX idx_players_quests_quests_id ON players_quests (quests_id);
CREATE INDEX idx_quests_cosmetics_reward ON quests (cosmetics_reward);
CREATE INDEX idx_auth_sessions_expires_at ON auth_sessions (expires_at);


-- Insérer les cosmétiques de base
INSERT INTO cosmetics (name, path, type, price, rarity) VALUES
    /* BANNERS – type = 2 */
    ('Nebuleuse Violette',   'banners/01_nebuleuse_violette.png',   2, 63, 4),
    ('Ciel Bleu',            'banners/02_ciel_bleu.png',            2, 24, 2),
    ('Flammes Rouges',       'banners/03_flammes_rouges.png',       2, 40, 3),
    ('Nature Verte',         'banners/04_nature_verte.png',         2, 5, 1),
    ('Océan Cyan',           'banners/05_ocean_cyan.png',           2, 23, 2),
    ('Montagnes Lunaires',   'banners/06_montagnes_lunaires.png',   2, 42, 3),
    ('Noir Minimal',         'banners/07_noir_minimal.png',         2, 19, 2),
    ('Fleurs de Cerisier',   'banners/08_fleurs_de_cerisier.png',   2, 7, 1),
    ('Espace Bleu',          'banners/09_espace_bleu.png',          2, 45, 3),
    ('Géométrie Cyber',      'banners/10_geometrie_cyber.png',      2, 60, 4),
    /* FRAMES – type = 1 */
    ('Chrome',               'frames/01_chrome.png',               1, 6, 1),
    ('Arcane Violet',        'frames/02_arcane_violet.png',        1, 49, 3),
    ('Or Guild',             'frames/03_or_guild.png',             1, 67, 4),
    ('Glace',                'frames/04_glace.png',                1, 34, 2),
    ('Flammes',              'frames/05_flammes.png',              1, 27, 2),
    ('Nature',               'frames/06_nature.png',               1, 7, 1),
    ('Cyberpunk',            'frames/07_cyberpunk.png',            1, 86, 4),
    ('Gothique',             'frames/08_gothique.png',             1, 56, 3),
    ('Fleurs',               'frames/09_fleurs.png',               1, 23, 2),
    ('Royal',                'frames/10_royal.png',                1, 8, 1);
