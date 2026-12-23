# Writophony

Jeu d'écriture multijoueur dans le navigateur, inspiré du « téléphone arabe » : chaque joueur commence une histoire, puis les histoires tournent et chacun écrit la phrase suivante en ne voyant que la dernière phrase écrite. À la fin, on relit toutes les histoires ensemble, on vote pour les meilleures phrases et on gagne des pièces pour la boutique de cosmétiques.

Projet scolaire réalisé par NPone29, theolaederach, aurelien-nicollas-cpnv, leonardyw et Nathan-Morael.

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Prérequis](#prérequis)
3. [Installation](#installation)
4. [Configuration (`.env`)](#configuration-env)
5. [Base de données](#base-de-données)
6. [Lancer le projet](#lancer-le-projet)
7. [Mise en production](#mise-en-production)
8. [Tests](#tests)
9. [Structure du projet](#structure-du-projet)
10. [Dépannage](#dépannage)

---

## Fonctionnalités

- **Comptes joueurs** : inscription et connexion (mots de passe hachés, sessions de 7 jours).
- **Salons** : l'hôte crée une partie, partage le code, le lien ou le QR code, et règle la partie : temps par tour, nombre de joueurs (3 à 8), tours par joueur, nombre maximum de caractères.
- **Modes de jeu** :

  | Mode | Principe |
  |---|---|
  | Classique | On continue l'histoire du joueur précédent. |
  | Mot imposé | Chaque tour, un mot tiré de la base doit apparaître dans la phrase (bonus de pièces). |
  | Mots cachés | Une partie des mots de la phrase reçue est cachée (10 à 60 %, réglable). |
  | Meme | Chaque tour, une image de meme (API Imgflip) s'ajoute au contexte. |
  | Duo | Équipes de 2 tirées au sort, qui écrivent chaque phrase ensemble en direct (4 joueurs minimum). |

- **Fin de partie** : l'hôte dévoile les histoires phrase par phrase, les joueurs votent 👍 / 👎, puis un palmarès s'affiche avec les pièces gagnées.
- **Illustrations par IA** (optionnel) : une image générée pour chaque histoire avec Cloudflare Workers AI.
- **Boutique, profil, succès et classement** : cadres, bannières, couleur d'avatar, badges et classement des joueurs.

---

## Prérequis

| Outil | Version | Remarque |
|---|---|---|
| [Node.js](https://nodejs.org/) | **22 ou plus récent** (LTS conseillée) | Requis par `better-sqlite3` et pour la lecture native du fichier `.env`. |
| npm | fourni avec Node.js | |
| Git | n'importe quelle version récente | pour récupérer le projet |

Vérifier les versions installées :

```bash
node -v   # doit afficher v22.x ou plus
npm -v
```

> **`better-sqlite3`** est un module natif. Pour les versions courantes de Node.js, il est téléchargé déjà compilé et rien d'autre n'est nécessaire. Si l'installation essaie de le compiler et échoue, il faut installer les outils de compilation :
> - **Windows** : « Desktop development with C++ » via [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/), plus Python 3 ;
> - **Linux (Debian/Ubuntu)** : `sudo apt install build-essential python3` ;
> - **macOS** : `xcode-select --install`.

Aucun serveur de base de données n'est à installer : le projet utilise **SQLite**, stocké dans un simple fichier.

---

## Installation

```bash
# 1. Récupérer le projet
git clone https://github.com/theolaederach/Writophony.git
cd Writophony

# 2. Installer les dépendances
npm install

# 3. Créer le fichier de configuration à partir de l'exemple
cp .env.example .env        # Windows PowerShell : Copy-Item .env.example .env
```

> Le fichier `.env` **doit exister**, même vide, sinon le serveur refuse de démarrer.

---

## Configuration (`.env`)

Toutes les variables sont optionnelles.

| Variable | Valeur par défaut | Rôle |
|---|---|---|
| `PORT` | `3000` | Port HTTP du serveur. |
| `NODE_ENV` | *(vide)* | Mettre `production` en production : les cookies de session deviennent `Secure` et ne sont alors envoyés **qu'en HTTPS**. |
| `COOKIE_SECURE` | `false` | `true` force les cookies `Secure` même sans `NODE_ENV=production`. |
| `CLOUDFLARE_ACCOUNT_ID` | *(vide)* | Identifiant du compte Cloudflare, pour les illustrations des histoires. |
| `CLOUDFLARE_API_TOKEN` | *(vide)* | Jeton d'API Cloudflare avec la permission **Workers AI**. |

Exemple pour le développement :

```ini
PORT=3000
CLOUDFLARE_ACCOUNT_ID=
CLOUDFLARE_API_TOKEN=
```

Exemple pour la production (derrière HTTPS) :

```ini
PORT=3000
NODE_ENV=production
CLOUDFLARE_ACCOUNT_ID=votre_id
CLOUDFLARE_API_TOKEN=votre_jeton
```

### Illustrations par IA (optionnel)

Sans les deux variables Cloudflare, le jeu fonctionne normalement, simplement sans images de fin. Pour les activer :

1. Créer un compte sur [dash.cloudflare.com](https://dash.cloudflare.com/).
2. Copier l'**Account ID** (affiché dans la colonne de droite de la page d'accueil du compte).
3. Dans *My Profile → API Tokens → Create Token*, partir du modèle **« Workers AI »** (permissions *Workers AI : Read* et *Edit* sur le compte).
4. Mettre les deux valeurs dans `.env` et redémarrer le serveur.

### Accès Internet sortant

Le serveur et les navigateurs des joueurs ont besoin d'accéder à :

- `api.imgflip.com` et `i.imgflip.com` : images du mode **Meme**. Si l'API ne répond pas, le jeu utilise à la place des memes en texte stockés dans la base.
- `api.cloudflare.com` : illustrations, seulement si elles sont configurées.
- `fonts.googleapis.com` : icônes de l'interface.

---

## Base de données

Le projet utilise **SQLite** via `better-sqlite3`. **Il n'y a rien à installer ni à lancer à la main** :

- Au **premier démarrage**, le fichier `db/src/writophony.db` est créé automatiquement à partir de `db/src/create_database.sql`, avec les cosmétiques de la boutique.
- À **chaque démarrage**, les tables ajoutées depuis sont créées si elles manquent (sessions, mots du mode « Mot imposé », memes de secours, succès…), sans toucher aux données existantes. Une mise à jour du code n'exige donc aucune migration manuelle.

| Fichier | Contenu |
|---|---|
| `db/src/create_database.sql` | Schéma de départ : joueurs, sessions, cosmétiques, quêtes. |
| `db/src/game_modes.sql` | Mots du mode « Mot imposé » et memes de secours. Ce fichier est rejoué à chaque démarrage, sans créer de doublons. |
| `db/src/writophony.db` | La base elle-même. **Elle n'est pas versionnée** (voir `.gitignore`). |

### Ajouter des mots pour le mode « Mot imposé »

Ajouter des lignes dans `db/src/game_modes.sql`, puis redémarrer le serveur :

```sql
INSERT OR IGNORE INTO words (word) VALUES ('trombone'), ('licorne');
```

### Réinitialiser la base

⚠️ **Attention, cela supprime tous les comptes, pièces et cosmétiques achetés.**

```bash
# arrêter le serveur, puis :
rm db/src/writophony.db      # Windows PowerShell : Remove-Item db/src/writophony.db
npm start                    # la base est recréée vide
```

### Sauvegarder la base

Arrêter le serveur et copier `db/src/writophony.db`. Il est aussi possible de faire la copie sans arrêter le serveur, avec l'outil `sqlite3` :

```bash
sqlite3 db/src/writophony.db ".backup 'sauvegarde-$(date +%F).db'"
```

---

## Lancer le projet

```bash
# Mode développement : redémarre tout seul à chaque modification de fichier
npm run dev

# Mode normal
npm start
```

Ouvrir ensuite **http://localhost:3000**, créer un compte et créer une partie.

### Jouer à plusieurs

- **Sur un même ordinateur** : il faut **un compte par joueur**. Ouvrir chaque joueur dans un navigateur différent ou dans une fenêtre de navigation privée, car un même navigateur partage la session.
- **Sur un réseau local** : les autres joueurs ouvrent `http://<adresse-IP-du-serveur>:3000`. Pour trouver l'adresse IP, utiliser `ipconfig` sous Windows ou `ip a` sous Linux. Il faut parfois autoriser Node.js dans le pare-feu.
  En HTTP sur un réseau local, **ne pas** mettre `NODE_ENV=production`, sinon la connexion ne fonctionne pas (voir [Dépannage](#dépannage)).

Une partie se lance à partir de **3 joueurs** (4 pour le mode Duo).

---

## Mise en production

### Points importants à connaître

1. **Une seule instance du serveur.** Les parties en cours sont gardées **en mémoire**. Il ne faut donc pas lancer plusieurs instances (par exemple pas de mode `cluster` avec PM2). Un redémarrage termine les parties en cours, mais les comptes et les pièces restent en base.
2. **HTTPS obligatoire avec `NODE_ENV=production`**, car les cookies de session sont alors marqués `Secure`.
3. **WebSockets** : le jeu utilise Socket.IO. Le reverse proxy doit transmettre les en-têtes `Upgrade` et `Connection` (voir la configuration Nginx ci-dessous).
4. **Le fichier `db/src/writophony.db` doit être accessible en écriture** par l'utilisateur qui lance le serveur, et il doit être sauvegardé régulièrement.

### 1. Installer sur le serveur (exemple : Ubuntu)

```bash
# Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs git

# Projet
sudo mkdir -p /opt/writophony && sudo chown $USER /opt/writophony
git clone https://github.com/theolaederach/Writophony.git /opt/writophony
cd /opt/writophony
npm ci                       # installe exactement les versions de package-lock.json

# Configuration
cp .env.example .env
nano .env                    # PORT=3000, NODE_ENV=production, clés Cloudflare…

# Premier lancement pour vérifier (Ctrl+C pour arrêter)
npm start
```

### 2. Garder le serveur allumé

**Option A : systemd** (conseillé sous Linux). Créer `/etc/systemd/system/writophony.service` :

```ini
[Unit]
Description=Writophony
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/writophony
ExecStart=/usr/bin/node app.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo chown -R www-data /opt/writophony     # pour que la base soit accessible en écriture
sudo systemctl daemon-reload
sudo systemctl enable --now writophony
sudo systemctl status writophony           # état
journalctl -u writophony -f                # journaux en direct
```

**Option B : PM2** (fonctionne aussi sous Windows)

```bash
npm install -g pm2
pm2 start app.js --name writophony         # une seule instance, pas de "-i max"
pm2 save
pm2 startup                                # démarrage automatique au boot
pm2 logs writophony
```

### 3. Reverse proxy Nginx + HTTPS

Fichier `/etc/nginx/sites-available/writophony` :

```nginx
server {
    listen 80;
    server_name writophony.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        # WebSockets (Socket.IO)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/writophony /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Certificat HTTPS gratuit (Let's Encrypt)
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d writophony.example.com
```

Ne pas ouvrir le port 3000 au public : seul Nginx (ports 80 et 443) doit être accessible.

### 4. Mettre à jour

```bash
cd /opt/writophony
git pull
npm ci
sudo systemctl restart writophony          # ou : pm2 restart writophony
```

Il n'y a pas de migration à lancer : la base se met à jour toute seule au démarrage. Il vaut mieux mettre à jour quand aucune partie n'est en cours, car un redémarrage les termine.

---

## Tests

```bash
npm test
```

Les tests utilisent le module de test intégré à Node.js (`node --test`). `Test/modes.test.js` travaille sans base de données. En revanche, le test des routes HTTP de `Test/auth.test.js` charge l'application entière et ouvre donc `db/src/writophony.db` : **ne pas lancer les tests sur le serveur de production**.

| Fichier | Ce qui est testé |
|---|---|
| `Test/auth.test.js` | Comptes, mots de passe, sessions et routes de connexion. |
| `Test/modes.test.js` | Modes de jeu : équipes Duo, mots cachés, mot imposé, memes, rotation des histoires. |

---

## Structure du projet

```
app.js                  Point d'entrée : serveur Express, Socket.IO, routes, boucle de jeu
loop.js                 Boucle du jeu (une fois par seconde : chrono, fin des tours)
socket.js               Instance Socket.IO partagée
api/api.js              Événements WebSocket du jeu (créer, rejoindre, écrire, voter…)
Routes/                 Routes HTTP (parties, profils, succès, classement…)
Functions/
  Game/                 Logique d'une partie (création, tours, modes, palmarès, images)
    config.js           Réglages du jeu : durées, limites, modes, récompenses
    modes.js            Règles des modes de jeu
  Loop/                 Étapes de la boucle de jeu
  Achievements/         Succès et badges
db/
  database.js           Ouverture et mise à jour automatique de la base SQLite
  src/*.sql             Schéma et données de départ
Views/                  Pages HTML (templates Nunjucks)
public/                 CSS, scripts du navigateur, images et cosmétiques
Test/                   Tests automatisés
```

La plupart des réglages du jeu (durées proposées, nombre de joueurs, récompenses en pièces, pourcentages du mode « Mots cachés »…) se modifient dans `Functions/Game/config.js`.

---

## Dépannage

| Problème | Cause et solution |
|---|---|
| `ENOENT: no such file or directory, open '.env'` au démarrage | Le fichier `.env` manque : `cp .env.example .env`. |
| `process.loadEnvFile is not a function`, ou erreur de version pendant `npm install` | Node.js est trop ancien : installer la version 22 ou plus récente. |
| Erreur de compilation de `better-sqlite3` pendant `npm install` | Installer les outils de compilation (voir [Prérequis](#prérequis)), puis `npm rebuild better-sqlite3`. |
| `NODE_MODULE_VERSION` mismatch après un changement de version de Node | `npm rebuild better-sqlite3`, ou supprimer `node_modules` puis `npm install`. |
| La connexion réussit mais on revient toujours à la page de connexion | `NODE_ENV=production` (ou `COOKIE_SECURE=true`) sans HTTPS : les cookies ne sont pas envoyés. Passer en HTTPS, ou retirer ces variables pour un usage local. |
| `EADDRINUSE: address already in use :::3000` | Le port est déjà pris : arrêter l'autre programme ou changer `PORT` dans `.env`. |
| Le jeu se fige ou se reconnecte en boucle derrière un proxy | Les WebSockets ne passent pas : ajouter les en-têtes `Upgrade` et `Connection` (voir la configuration Nginx). |
| Les memes s'affichent en texte au lieu d'images | Imgflip est inaccessible depuis le serveur, ou `i.imgflip.com` est bloqué sur le réseau des joueurs. |
| Pas d'illustration en fin de partie | Les variables Cloudflare sont absentes ou incorrectes : le message d'erreur apparaît dans les journaux du serveur. |
| `SQLITE_READONLY` / `attempt to write a readonly database` | L'utilisateur qui lance le serveur n'a pas le droit d'écrire dans `db/src/` : corriger les droits (`chown`). |
