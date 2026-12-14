// app.js — Point d'entrée : charge livre.json, initialise le lecteur et le mode édition

import { Lecteur } from './lecteur.js';
import { Editeur } from './editeur.js';
import { normaliserLivre } from './modele.js';

async function chargerLivre() {
  const reponse = await fetch('data/livre.json', { cache: 'no-store' });
  if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
  return normaliserLivre(await reponse.json());
}

try {
  const livre = await chargerLivre();
  const lecteur = new Lecteur(livre);
  await lecteur.demarrer();
  new Editeur(lecteur).initialiser();
} catch (erreur) {
  console.error(erreur);
  document.getElementById('app').innerHTML =
    '<p class="erreur-chargement">Oups… le journal n\'a pas pu être chargé. Réessaie dans un instant.</p>';
}
