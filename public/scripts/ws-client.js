// Function: Fichier pour gérer les requêtes WebSockets côté client
// Author: aurelien-nicollas-cpnv, NPone29
// Date: 11/12/2026
// Version: 1.1

const socket = io()
// Il faudra modifié avec le vrai id
const sentence = document.getElementById("form_sentence")

socket.on('connect', () => {
    console.log('Connected to server');
});

function test() {
  let a = socket.emit("createGame", "{host: 'moi', player_count:2, rounds_count:1, time_per_round:60}", (reponseDuServeur) => {
    console.log("Statut :", reponseDuServeur); // Ex: "Sauvegarde réussie"
  });
  console.log(a)
}

socket.on('test', (data) => {
  console.log('Reçu :', data);
});

socket.on('endRound', async () => {
  try {
    const reponse = await fetch("/api/postSentence", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        "sentence": sentence.textContent
      }),
    });

    if (!reponse.ok) {
      throw new Error(`Erreur HTTP : ${reponse.status}`);
    }

    const resultat = await reponse.json();
    console.log("Réponse du serveur :", resultat);
  } catch (erreur) {
    console.error("Échec de la requête :", erreur);
  }
})