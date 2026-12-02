const $ = (id) => document.getElementById(id);
const form = $("auth-form");
const username = $("username");
const password = $("password");
const message = $("message");
const submit = $("submit");

const USERNAME_RE = /^[A-Za-z0-9_-]{3,20}$/;

// ---------- Bascule connexion / inscription ----------
const texts = {
  login: {
    title: "Connexion",
    lead: "Saisissez vos identifiants pour accéder à votre espace.",
    submit: "Se connecter",
    busy: "Connexion en cours…",
    footer: "Pas encore de compte ?",
    switch: "Créer un compte",
    autocomplete: "current-password",
    doc: "Connexion – Writophony",
  },
  signup: {
    title: "Créer un compte",
    lead: "Choisissez un pseudo et un mot de passe pour rejoindre Writophony.",
    submit: "Créer mon compte",
    busy: "Création en cours…",
    footer: "Vous disposez déjà d’un compte ?",
    switch: "Se connecter",
    autocomplete: "new-password",
    doc: "Inscription – Writophony",
  },
};

let mode = "login";

function setMode(next) {
  mode = next;
  const t = texts[mode];
  const isSignup = mode === "signup";

  $("title").textContent = t.title;
  $("lead").textContent = t.lead;
  submit.textContent = t.submit;
  $("footer-text").textContent = t.footer;
  $("switch").textContent = t.switch;
  password.autocomplete = t.autocomplete;
  document.title = t.doc;

  $("username-hint").hidden = !isSignup;
  $("password-hint").hidden = !isSignup;

  username.removeAttribute("aria-invalid");
  password.removeAttribute("aria-invalid");
  show("", "");
  username.focus();
}

$("switch").addEventListener("click", () =>
  setMode(mode === "login" ? "signup" : "login"),
);

// ---------- Affichage du mot de passe ----------
$("toggle").addEventListener("click", () => {
  const visible = password.type === "text";
  password.type = visible ? "password" : "text";
  $("toggle").setAttribute(
    "aria-label",
    visible ? "Afficher le mot de passe" : "Masquer le mot de passe",
  );
});

function show(text, type) {
  message.textContent = text;
  message.className = "message " + type;
}

// ---------- Soumission ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  username.removeAttribute("aria-invalid");
  password.removeAttribute("aria-invalid");

  const pseudo = username.value.trim();

  if (!pseudo || !password.value) {
    if (!pseudo) username.setAttribute("aria-invalid", "true");
    if (!password.value) password.setAttribute("aria-invalid", "true");
    return show(
      "Veuillez renseigner votre pseudo et votre mot de passe.",
      "error",
    );
  }

  if (mode === "signup") {
    if (!USERNAME_RE.test(pseudo)) {
      username.setAttribute("aria-invalid", "true");
      return show(
        "Le pseudo doit comporter de 3 à 20 caractères (lettres, chiffres, « _ » ou « - »).",
        "error",
      );
    }
    if (password.value.length < 4) {
      password.setAttribute("aria-invalid", "true");
      return show(
        "Le mot de passe doit comporter au moins 4 caractères.",
        "error",
      );
    }
  }

  submit.disabled = true;
  submit.textContent = texts[mode].busy;
  show("", "");

  const endpoint = mode === "login" ? "/api/login" : "/api/register";
  const body = { username: pseudo, password: password.value };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    const data = await res.json();

    if (!res.ok) {
      (res.status === 409 ? username : password).setAttribute(
        "aria-invalid",
        "true",
      );
      return show(data.error || "Une erreur est survenue.", "error");
    }

    show(
      mode === "login"
        ? "Connexion réussie. Redirection…"
        : "Compte créé avec succès. Redirection…",
      "success",
    );
    setTimeout(() => {
      window.location.href = "/";
    }, 800);
  } catch {
    show(
      "Le serveur est injoignable. Veuillez réessayer ultérieurement.",
      "error",
    );
  } finally {
    submit.disabled = false;
    submit.textContent = texts[mode].submit;
  }
});
