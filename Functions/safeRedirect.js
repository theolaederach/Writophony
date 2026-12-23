// Function: Vérifie l'adresse de retour après la connexion (seulement une page de ce site, jamais un autre site)
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

// "/games/ABC123" est accepté ; "https://...", "//site.com" ou "/\site.com" sont refusés
module.exports = function safeRedirect(next, fallback = "/") {
  if (typeof next !== "string" || next.length > 200) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f]/.test(next)) return fallback;
  return next;
};
