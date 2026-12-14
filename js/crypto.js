// crypto.js — Chiffrement / déchiffrement du jeton GitHub avec le mot de passe (Web Crypto)
//
// Clé AES-GCM 256 bits dérivée du mot de passe avec PBKDF2-SHA256.
// Un mauvais mot de passe fait échouer le déchiffrement (AES-GCM vérifie l'intégrité).

export const ITERATIONS = 250000;

const encodeur = new TextEncoder();

const versBase64 = (octets) => btoa(String.fromCharCode(...new Uint8Array(octets)));
const depuisBase64 = (texte) => Uint8Array.from(atob(texte), (c) => c.charCodeAt(0));

async function deriverCle(motDePasse, sel, iterations) {
  const base = await crypto.subtle.importKey('raw', encodeur.encode(motDePasse), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: sel, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Chiffre le jeton ; retourne les champs à placer dans data/config.json. */
export async function chiffrerJeton(jeton, motDePasse, iterations = ITERATIONS) {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cle = await deriverCle(motDePasse, sel, iterations);
  const chiffre = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, encodeur.encode(jeton));
  return { jetonChiffre: versBase64(chiffre), sel: versBase64(sel), iv: versBase64(iv), iterations };
}

/** Déchiffre le jeton. Lève Error('mdp') si le mot de passe est faux. */
export async function dechiffrerJeton(config, motDePasse) {
  const cle = await deriverCle(motDePasse, depuisBase64(config.sel), config.iterations || ITERATIONS);
  try {
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: depuisBase64(config.iv) }, cle, depuisBase64(config.jetonChiffre));
    return new TextDecoder().decode(clair);
  } catch {
    throw new Error('mdp');
  }
}
