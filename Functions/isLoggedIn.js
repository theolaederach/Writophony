// Function: Réserve une page aux joueurs connectés ; les autres passent par la connexion puis reviennent sur la page demandée
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.1

function isLoggedIn(req, res, next) {
    if (req.user) {
        return next();
    }
    // Lien de partie ouvert sans être connecté : on revient sur la partie après la connexion
    const wanted = req.method === 'GET' && req.originalUrl !== '/' ? req.originalUrl : null;
    return res.redirect(wanted ? `/login?next=${encodeURIComponent(wanted)}` : '/login');
}

module.exports = isLoggedIn;
