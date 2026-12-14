// github.js — Lecture et écriture de fichiers du dépôt via l'API REST GitHub

const API = 'https://api.github.com';

function versBase64(texte) {
  const octets = new TextEncoder().encode(texte);
  let binaire = '';
  for (let i = 0; i < octets.length; i += 0x8000) {
    binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  }
  return btoa(binaire);
}

function depuisBase64(texte) {
  const binaire = atob(texte.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binaire, (c) => c.charCodeAt(0)));
}

function messageErreur(statut) {
  switch (statut) {
    case 401: return 'jeton GitHub invalide ou expiré.';
    case 403: return 'accès refusé par GitHub (vérifie les droits du jeton).';
    case 404: return 'dépôt ou fichier introuvable (ou jeton sans accès à ce dépôt).';
    case 409:
    case 422: return 'conflit : le fichier a changé sur GitHub entre-temps.';
    default: return `erreur GitHub (${statut}).`;
  }
}

async function appel(jeton, chemin, options = {}) {
  let reponse;
  try {
    reponse = await fetch(API + chemin, {
      ...options,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('GitHub est injoignable (connexion internet ?).');
  }
  if (!reponse.ok) {
    const erreur = new Error(messageErreur(reponse.status));
    erreur.statut = reponse.status;
    throw erreur;
  }
  return reponse.json();
}

const cheminContenu = (depot, chemin) => `/repos/${depot}/contents/${chemin.split('/').map(encodeURIComponent).join('/')}`;

/** Lit un fichier : { sha, contenu }. */
export async function lireFichier({ jeton, depot, branche, chemin }) {
  const donnees = await appel(jeton, `${cheminContenu(depot, chemin)}?ref=${encodeURIComponent(branche)}`);
  return { sha: donnees.sha, contenu: depuisBase64(donnees.content || '') };
}

/** Écrit un fichier (un commit). Retourne le nouveau sha. `sha` absent = création. */
export async function ecrireFichier({ jeton, depot, branche, chemin, contenu, sha, message }) {
  const corps = { message, content: versBase64(contenu), branch: branche };
  if (sha) corps.sha = sha;
  const donnees = await appel(jeton, cheminContenu(depot, chemin), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  });
  return donnees.content.sha;
}

/** Vérifie que le jeton peut écrire dans le dépôt. */
export async function verifierAcces({ jeton, depot }) {
  const donnees = await appel(jeton, `/repos/${depot}`);
  if (donnees.permissions && !donnees.permissions.push) {
    throw new Error('ce jeton peut lire le dépôt mais pas y écrire (droit « Contents : Read and write » manquant).');
  }
  return donnees;
}
