// modele.js — Modèle de données du livre : validation, normalisation, sérialisation

export const TYPES_BLOCS = ['texte', 'gain', 'perte'];

export function nouvelId(prefixe) {
  return `${prefixe}-${Math.random().toString(36).slice(2, 9)}`;
}

const texte = (v) => (typeof v === 'string' ? v : v == null ? '' : String(v));

function normaliserBloc(bloc) {
  if (bloc.type === 'texte') return { type: 'texte', contenu: texte(bloc.contenu) };
  if (bloc.type === 'gain' || bloc.type === 'perte') {
    return { type: bloc.type, libelle: texte(bloc.libelle), valeur: texte(bloc.valeur) };
  }
  // Type inconnu (ajouté plus tard, ex. image) : conservé tel quel
  return { ...bloc };
}

/** Vérifie et complète un livre (ids manquants, champs vides). Lève une erreur s'il est invalide. */
export function normaliserLivre(brut) {
  if (!brut || typeof brut !== 'object' || !Array.isArray(brut.chapitres)) {
    throw new Error('ce fichier ne ressemble pas à un livre (il manque la liste « chapitres »).');
  }
  return {
    titre: texte(brut.titre) || 'Mon journal',
    sousTitre: texte(brut.sousTitre),
    auteur: texte(brut.auteur),
    couverture: texte(brut.couverture),
    chapitres: brut.chapitres.map((ch, i) => {
      if (!ch || typeof ch !== 'object') throw new Error(`le chapitre ${i + 1} est invalide.`);
      return {
        id: texte(ch.id) || nouvelId('ch'),
        nom: texte(ch.nom),
        paragraphes: (Array.isArray(ch.paragraphes) ? ch.paragraphes : [])
          .filter((p) => p && typeof p === 'object')
          .map((p) => ({
            id: texte(p.id) || nouvelId('p'),
            titre: texte(p.titre),
            sousTitre: texte(p.sousTitre),
            blocs: (Array.isArray(p.blocs) ? p.blocs : [])
              .filter((b) => b && typeof b === 'object' && typeof b.type === 'string')
              .map(normaliserBloc),
          })),
      };
    }),
  };
}

export function serialiserLivre(livre) {
  return JSON.stringify(livre, null, 2) + '\n';
}
