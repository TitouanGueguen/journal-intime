// setup.js — Page de configuration : chiffre le jeton GitHub et enregistre data/config.json

import { chiffrerJeton } from './crypto.js';
import { lireFichier, ecrireFichier, verifierAcces } from './github.js';

const CHEMIN_CONFIG = 'data/config.json';
const $ = (id) => document.getElementById(id);

function afficher(message, type, configJson) {
  $('resultat').hidden = false;
  $('message').textContent = message;
  $('message').className = `message ${type}`;
  $('secours').hidden = !configJson;
  if (configJson) $('config-json').value = configJson;
  $('resultat').scrollIntoView({ behavior: 'smooth' });
}

$('formulaire').addEventListener('submit', async (e) => {
  e.preventDefault();
  const depot = $('depot').value.trim();
  const branche = $('branche').value.trim();
  const jeton = $('jeton').value.trim();
  const mdp = $('mdp').value;

  if (mdp !== $('mdp2').value) {
    afficher('Les deux mots de passe ne sont pas identiques.', 'erreur');
    return;
  }
  if (mdp.length < 12) {
    afficher('Le mot de passe doit faire au moins 12 caractères.', 'erreur');
    return;
  }

  const bouton = $('valider');
  bouton.disabled = true;
  bouton.textContent = 'Chiffrement…';

  let configJson;
  try {
    await verifierAcces({ jeton, depot });
    const chiffre = await chiffrerJeton(jeton, mdp);
    const config = { depot, branche, fichier: 'data/livre.json', ...chiffre };
    configJson = JSON.stringify(config, null, 2) + '\n';

    let sha;
    try {
      sha = (await lireFichier({ jeton, depot, branche, chemin: CHEMIN_CONFIG })).sha;
    } catch (erreur) {
      if (erreur.statut !== 404) throw erreur;
    }
    await ecrireFichier({
      jeton,
      depot,
      branche,
      chemin: CHEMIN_CONFIG,
      contenu: configJson,
      sha,
      message: 'Configuration du mode édition',
    });

    $('formulaire').reset();
    afficher(
      "C'est enregistré ! Attends 1 à 2 minutes que le site se mette à jour, puis ouvre le journal et clique sur le petit cadenas en bas à droite (ou Ctrl + Maj + E).",
      'succes',
    );
  } catch (erreur) {
    afficher(`Problème : ${erreur.message}`, 'erreur', configJson);
  } finally {
    bouton.disabled = false;
    bouton.textContent = 'Chiffrer et enregistrer';
  }
});
