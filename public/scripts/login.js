// Function: Gère la page de connexion et d'inscription (bascule entre les deux, vérification et envoi du formulaire)
// Author: theolaederach, NPone29, Nathan-Morael, leonardyw
// Date: 18/12/2026
// Version: 1.1

(function () {
  const form = document.getElementById('auth-form');
  const title = document.getElementById('title');
  const lead = document.getElementById('lead');
  const submit = document.getElementById('submit');
  const switchButton = document.getElementById('switch');
  const footerText = document.getElementById('footer-text');
  const message = document.getElementById('message');
  const username = document.getElementById('username');
  const password = document.getElementById('password');
  const usernameHint = document.getElementById('username-hint');
  const passwordHint = document.getElementById('password-hint');
  const params = new URLSearchParams(window.location.search);
  let mode = params.get('mode') === 'signup' ? 'signup' : 'login';
  // Page demandée avant la connexion (ex. lien d'une partie) : le serveur vérifie qu'elle est sur ce site
  const next = params.get('next');

  function setMode(nextMode) {
    mode = nextMode;
    const signingUp = mode === 'signup';
    title.textContent = signingUp ? 'Créer un compte' : 'Connexion';
    lead.textContent = signingUp
      ? 'Choisissez un pseudo et un mot de passe pour commencer.'
      : 'Saisissez vos identifiants pour accéder à votre espace.';
    submit.textContent = signingUp ? 'Créer mon compte' : 'Se connecter';
    footerText.textContent = signingUp ? 'Déjà un compte ?' : 'Pas encore de compte ?';
    switchButton.textContent = signingUp ? 'Se connecter' : 'Créer un compte';
    password.autocomplete = signingUp ? 'new-password' : 'current-password';
    usernameHint.hidden = !signingUp;
    passwordHint.hidden = !signingUp;
    message.textContent = '';
    message.className = 'message';
    username.removeAttribute('aria-invalid');
    password.removeAttribute('aria-invalid');
  }

  switchButton.addEventListener('click', function () {
    setMode(mode === 'login' ? 'signup' : 'login');
  });

  document.getElementById('toggle').addEventListener('click', function () {
    const showing = password.type === 'text';
    password.type = showing ? 'password' : 'text';
    this.setAttribute('aria-label', showing ? 'Afficher le mot de passe' : 'Masquer le mot de passe');
  });

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    message.textContent = '';
    message.className = 'message';
    username.removeAttribute('aria-invalid');
    password.removeAttribute('aria-invalid');

    const name = username.value.trim();
    const secret = password.value;
    if (mode === 'signup' && !/^[A-Za-z0-9_-]{3,20}$/.test(name)) {
      username.setAttribute('aria-invalid', 'true');
      message.textContent = 'Le pseudo doit contenir 3 à 20 lettres, chiffres, _ ou -.';
      message.classList.add('error');
      username.focus();
      return;
    }
    if (!secret || (mode === 'signup' && secret.length < 4) || secret.length > 128) {
      password.setAttribute('aria-invalid', 'true');
      message.textContent = mode === 'signup'
        ? 'Le mot de passe doit contenir au moins 4 caractères.'
        : 'Saisissez votre mot de passe.';
      message.classList.add('error');
      password.focus();
      return;
    }

    submit.disabled = true;
    try {
      const response = await fetch(mode === 'signup' ? '/auth/signup' : '/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: name, password: secret, next: next })
      });
      const result = await response.json();
      if (!response.ok) {
        message.textContent = result.error || 'La demande a échoué. Réessayez.';
        message.classList.add('error');
        return;
      }
      window.location.assign(result.redirect || '/');
    } catch (error) {
      message.textContent = 'Impossible de joindre le serveur. Réessayez.';
      message.classList.add('error');
    } finally {
      submit.disabled = false;
    }
  });

  setMode(mode);
})();
