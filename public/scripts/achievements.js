// Function: Popup « Succès & badges » du profil : avancement, récupération des récompenses et notifications de succès débloqués
// Author: NPone29, theolaederach, aurelien-nicollas-cpnv, Nathan-Morael, leonardyw
// Date: 23/12/2026
// Version: 1.0

(function () {
  const body = document.getElementById('achievements-body');
  const toasts = document.getElementById('achievement-toasts');
  if (!body) return;

  let filter = 'all';
  let lastState = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Pièces, compteur de succès, badges et statistiques ailleurs dans la page (profil, boutique)
  function updatePage(state) {
    if (typeof state.money === 'number') {
      document.querySelectorAll('.shop-balance strong').forEach(function (balance) {
        balance.textContent = state.money;
      });
    }
    document.querySelectorAll('[data-achievements-count]').forEach(function (count) {
      count.textContent = state.unlockedCount + '/' + state.total;
    });
    state.stats.forEach(function (stat) {
      document.querySelectorAll('[data-stat="' + stat.key + '"]').forEach(function (node) {
        node.textContent = stat.value;
      });
    });
    document.querySelectorAll('[data-claim-pill]').forEach(function (pill) {
      pill.hidden = state.toClaim === 0;
      pill.textContent = state.toClaim + ' à récupérer';
    });
    document.querySelectorAll('[data-badge-strip]').forEach(function (strip) {
      strip.replaceChildren();
      if (state.badges.length === 0) {
        strip.appendChild(el('span', 'badge-empty', "Aucun badge pour l'instant : joue une partie pour débloquer tes premiers succès !"));
      }
      state.badges.slice(0, 8).forEach(function (badge) {
        const node = el('span', 'badge badge--' + badge.tierKey, badge.icon);
        node.title = badge.name + ' (' + badge.tierLabel + ')';
        strip.appendChild(node);
      });
    });
  }

  function renderCard(achievement) {
    const card = el('article', 'achievement');
    if (achievement.unlocked) card.classList.add('is-unlocked');
    if (achievement.unlocked && !achievement.claimed) card.classList.add('is-claimable');

    const icon = el('div', 'achievement-icon badge badge--' + achievement.tierKey, achievement.icon);
    icon.title = 'Badge ' + achievement.tierLabel;
    card.appendChild(icon);

    const info = el('div', 'achievement-info');
    const title = el('div', 'achievement-name', achievement.name);
    title.appendChild(el('span', 'achievement-tier achievement-tier--' + achievement.tierKey, achievement.tierLabel));
    info.appendChild(title);
    info.appendChild(el('div', 'achievement-desc', achievement.description));

    const bar = el('div', 'profile-bar achievement-bar');
    const fill = el('i');
    fill.style.width = Math.round((achievement.progress / achievement.goal) * 100) + '%';
    bar.appendChild(fill);
    info.appendChild(bar);
    info.appendChild(el('div', 'achievement-progress', achievement.progress + ' / ' + achievement.goal));
    card.appendChild(info);

    const side = el('div', 'achievement-side');
    const reward = el('div', 'shop-price');
    reward.appendChild(el('span', 'coin'));
    reward.appendChild(document.createTextNode('+' + achievement.reward));
    side.appendChild(reward);

    const button = el('button', 'shop-btn');
    button.type = 'button';
    if (!achievement.unlocked) {
      button.disabled = true;
      button.textContent = 'Verrouillé';
    } else if (achievement.claimed) {
      button.disabled = true;
      button.textContent = 'Récupéré';
    } else {
      button.dataset.claim = achievement.code;
      button.textContent = 'Récupérer';
    }
    side.appendChild(button);
    card.appendChild(side);
    return card;
  }

  function render(state) {
    lastState = state;
    updatePage(state);
    body.replaceChildren();

    // Résumé : avancement global
    const summary = el('section', 'achievements-summary');
    const percent = state.total ? Math.round((state.unlockedCount / state.total) * 100) : 0;
    const row = el('div', 'profile-level-row');
    row.appendChild(el('span', '', 'Succès débloqués'));
    row.appendChild(el('strong', '', state.unlockedCount + ' / ' + state.total + ' (' + percent + ' %)'));
    summary.appendChild(row);
    const bar = el('div', 'profile-bar');
    const fill = el('i');
    fill.style.width = percent + '%';
    bar.appendChild(fill);
    summary.appendChild(bar);
    body.appendChild(summary);

    // Statistiques suivies
    const stats = el('div', 'achievements-stats');
    state.stats.forEach(function (stat) {
      const item = el('div', 'profile-stat');
      item.appendChild(el('strong', '', String(stat.value)));
      item.appendChild(el('span', '', stat.label));
      stats.appendChild(item);
    });
    body.appendChild(stats);

    // Filtres
    const filters = el('div', 'achievements-filters');
    [['all', 'Tous'], ['claim', 'À récupérer (' + state.toClaim + ')'], ['unlocked', 'Débloqués'], ['locked', 'À débloquer']].forEach(function (f) {
      const button = el('button', 'achievements-filter' + (filter === f[0] ? ' is-active' : ''), f[1]);
      button.type = 'button';
      button.dataset.filter = f[0];
      filters.appendChild(button);
    });
    body.appendChild(filters);

    const visible = state.achievements.filter(function (a) {
      if (filter === 'claim') return a.unlocked && !a.claimed;
      if (filter === 'unlocked') return a.unlocked;
      if (filter === 'locked') return !a.unlocked;
      return true;
    });

    if (visible.length === 0) {
      body.appendChild(el('p', 'achievements-loading', 'Rien à afficher ici pour le moment.'));
      return;
    }

    // Succès groupés par catégorie
    Object.keys(state.categories).forEach(function (category) {
      const list = visible.filter(function (a) { return a.category === category; });
      if (list.length === 0) return;
      const head = el('div', 'profile-section-head');
      head.appendChild(el('h3', '', state.categories[category]));
      body.appendChild(head);
      const grid = el('div', 'achievements-list');
      list.forEach(function (a) { grid.appendChild(renderCard(a)); });
      body.appendChild(grid);
    });
  }

  async function load() {
    if (!lastState) body.replaceChildren(el('p', 'achievements-loading', 'Chargement…'));
    try {
      const response = await fetch('/achievements', { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error();
      render(await response.json());
    } catch (e) {
      body.replaceChildren(el('p', 'achievements-loading', 'Impossible de charger les succès.'));
    }
  }
  window.loadAchievements = load;

  body.addEventListener('click', async function (event) {
    const filterButton = event.target.closest('[data-filter]');
    if (filterButton) {
      filter = filterButton.dataset.filter;
      if (lastState) render(lastState);
      return;
    }

    const button = event.target.closest('[data-claim]');
    if (!button || button.disabled) return;
    button.disabled = true;
    try {
      const response = await fetch('/achievements/' + encodeURIComponent(button.dataset.claim) + '/claim', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) {
        button.disabled = false;
        alert(data.error || 'Erreur inconnue');
        return;
      }
      render(data);
    } catch (e) {
      button.disabled = false;
      alert('Erreur réseau');
    }
  });

  // Notification quand un succès est débloqué (en partie, après un achat…)
  function showToast(achievement) {
    const toast = el('div', 'achievement-toast');
    toast.appendChild(el('span', 'badge badge--' + achievement.tierKey, achievement.icon));
    const text = el('div', 'achievement-toast-text');
    text.appendChild(el('small', '', 'Succès débloqué !'));
    text.appendChild(el('strong', '', achievement.name));
    text.appendChild(el('span', '', '+' + achievement.reward + ' pièces à récupérer dans ton profil'));
    toast.appendChild(text);
    toasts.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add('is-visible'); });
    setTimeout(function () {
      toast.classList.remove('is-visible');
      setTimeout(function () { toast.remove(); }, 300);
    }, 5000);
  }

  if (typeof socket !== 'undefined') {
    socket.on('achievements_unlocked', function (list) {
      if (!Array.isArray(list)) return;
      list.forEach(showToast);
      load(); // met à jour le profil (badges, compteur, pièces à récupérer)
    });
  }
})();
