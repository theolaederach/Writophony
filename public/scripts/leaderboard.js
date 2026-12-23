// Function: Popup « Classement » : meilleurs joueurs par catégorie (likes, pièces, parties, temps de jeu…) et place du joueur connecté
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

(function () {
  const body = document.getElementById('leaderboard-body');
  if (!body) return;

  let category = 'likes';
  let lastBoard = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // 3725 secondes -> « 1 h 02 min »
  function formatValue(value, format) {
    if (format !== 'duration') return String(value);
    const minutes = Math.floor(value / 60);
    if (minutes < 1) return value + ' s';
    if (minutes < 60) return minutes + ' min';
    return Math.floor(minutes / 60) + ' h ' + String(minutes % 60).padStart(2, '0') + ' min';
  }

  function medal(rank) {
    return { 1: '🥇', 2: '🥈', 3: '🥉' }[rank] || String(rank);
  }

  function renderRow(row, format) {
    const item = el('li', 'leaderboard-row');
    if (row.rank <= 3) item.classList.add('leaderboard-row--top' + row.rank);
    if (row.isMe) item.classList.add('is-me');

    item.appendChild(el('span', 'leaderboard-rank', medal(row.rank)));
    item.appendChild(createPlayerAvatar(row.name, row.look, 'player-avatar--sm'));
    const name = el('span', 'leaderboard-name', row.name);
    if (row.isMe) name.appendChild(el('small', '', ' (toi)'));
    item.appendChild(name);
    item.appendChild(el('strong', 'leaderboard-value', formatValue(row.value, format)));
    return item;
  }

  function render(board) {
    lastBoard = board;
    category = board.category;
    body.replaceChildren();

    // Onglets des catégories
    const tabs = el('div', 'achievements-filters leaderboard-tabs');
    board.categories.forEach(function (c) {
      const button = el('button', 'achievements-filter' + (c.key === board.category ? ' is-active' : ''), c.icon + ' ' + c.label);
      button.type = 'button';
      button.dataset.category = c.key;
      tabs.appendChild(button);
    });
    body.appendChild(tabs);

    // Ma place
    const mine = el('div', 'achievements-summary leaderboard-me');
    mine.appendChild(el('span', '', board.icon + ' ' + board.label));
    mine.appendChild(
      el('strong', '', board.me
        ? 'Ta place : ' + board.me.rank + (board.me.rank === 1 ? 'er' : 'e') + ' / ' + board.players + ' · ' + formatValue(board.me.value, board.format)
        : 'Pas encore classé : joue une partie !'),
    );
    body.appendChild(mine);

    if (board.top.length === 0) {
      body.appendChild(el('p', 'achievements-loading', 'Personne n\'est encore classé dans cette catégorie.'));
      return;
    }

    const list = el('ol', 'leaderboard-list');
    board.top.forEach(function (row) { list.appendChild(renderRow(row, board.format)); });
    body.appendChild(list);
  }

  async function load() {
    if (!lastBoard) body.replaceChildren(el('p', 'achievements-loading', 'Chargement…'));
    try {
      const response = await fetch('/leaderboard?category=' + encodeURIComponent(category), { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error();
      render(await response.json());
    } catch (e) {
      body.replaceChildren(el('p', 'achievements-loading', 'Impossible de charger le classement.'));
    }
  }
  window.loadLeaderboard = load;

  body.addEventListener('click', function (event) {
    const tab = event.target.closest('[data-category]');
    if (!tab || tab.dataset.category === category) return;
    category = tab.dataset.category;
    load();
  });
})();
