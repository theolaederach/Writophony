// Function: Un joueur quitte la partie (bouton, retour à l'accueil ou déconnexion) : départ du salon ou transfert de l'hôte
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.0

const { getIO } = require('../../socket');
const { leaveLobby, transferHost } = require('./lobby');

// Dans le salon d'attente, le joueur est retiré. Pendant ou après une partie, il garde sa place
// (ses phrases font partie des histoires) mais, si c'est l'hôte, la partie passe au joueur suivant
// encore connecté. Retourne true si la partie a été supprimée.
module.exports = async function playerLeaves(game, name) {
  if (game.status === 'waiting') return leaveLobby(game, name);
  if (game.host !== name) return false;

  const sockets = await getIO().in(game.game_id).fetchSockets();
  return transferHost(game, new Set(sockets.map((s) => s.data.user.name)));
};
