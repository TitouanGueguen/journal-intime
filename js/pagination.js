// pagination.js — Découpage automatique du contenu en pages selon la taille de l'écran
//
// Le contenu de chaque chapitre est transformé en « unités » (titre, entête de paragraphe,
// texte, case gain/perte) que l'on verse une à une dans une page invisible de la même taille
// que les vraies pages. Quand ça déborde, on ferme la page et on en commence une nouvelle.
//
// Règles : un chapitre commence sur une nouvelle page ; un titre de paragraphe n'est jamais
// seul en bas de page ; une case gain/perte n'est jamais coupée ; un long texte continue
// sur la page suivante.

import { echapper, formater, marqueursEquilibres } from './format.js';
import { ICONES } from './decors.js';

function htmlCase(bloc) {
  const gain = bloc.type === 'gain';
  return `<div class="case case-${bloc.type}" role="note" aria-label="${gain ? 'Gain' : 'Perte'}">
    <span class="case-icone">${gain ? ICONES.coeur : ICONES.coeurBrise}</span>
    <span class="case-signe" aria-hidden="true">${gain ? '+' : '−'}</span>
    <span class="case-libelle">${echapper(bloc.libelle)}</span>
    ${bloc.valeur ? `<span class="case-valeur">${echapper(bloc.valeur)}</span>` : ''}
  </div>`;
}

const htmlTexte = (source, suite) => `<p class="texte${suite ? ' suite' : ''}">${formater(source)}</p>`;

function unitesDuChapitre(chapitre, index) {
  const unites = [
    {
      html: `<h2 class="titre-chapitre"><span class="chapitre-num">Chapitre ${index + 1}</span><span class="chapitre-nom">${echapper(chapitre.nom || 'Sans titre')}</span></h2>`,
      garder: true,
    },
  ];
  for (const para of chapitre.paragraphes) {
    unites.push({
      html: `<header class="entete-para"><h3 class="titre-para"><span>${echapper(para.titre)}</span></h3>${
        para.sousTitre ? `<p class="sous-titre">${echapper(para.sousTitre)}</p>` : ''
      }</header>`,
      garder: true,
    });
    for (const bloc of para.blocs) {
      if (bloc.type === 'texte') {
        if (bloc.contenu.trim()) unites.push({ texte: bloc.contenu.trim() });
      } else if (bloc.type === 'gain' || bloc.type === 'perte') {
        unites.push({ html: htmlCase(bloc) });
      }
    }
  }
  return unites;
}

function paginerUnites(unites, zone) {
  const pages = [];
  let elements = []; // { html, garder }
  zone.innerHTML = '';

  const deborde = () => zone.scrollHeight > zone.clientHeight + 1;
  const ajouter = (html) => {
    zone.insertAdjacentHTML('beforeend', html);
    return zone.lastElementChild;
  };

  // Ferme la page ; les titres restés seuls en bas passent sur la page suivante
  const fermer = () => {
    let k = elements.length;
    while (k > 0 && elements[k - 1].garder) k--;
    const report = k > 0 ? elements.slice(k) : [];
    const gardes = k > 0 ? elements.slice(0, k) : elements;
    pages.push(gardes.map((e) => e.html).join(''));
    elements = [];
    zone.innerHTML = '';
    for (const e of report) {
      ajouter(e.html);
      elements.push(e);
    }
  };

  for (const unite of unites) {
    if (unite.texte !== undefined) {
      let reste = unite.texte;
      let suite = false;
      while (reste) {
        const html = htmlTexte(reste, suite);
        const el = ajouter(html);
        if (!deborde()) {
          elements.push({ html, garder: false });
          break;
        }
        el.remove();

        // Plus grand début de texte qui tient sur la page (recherche dichotomique)
        const mots = reste.split(/(\s+)/);
        const essai = (n) => mots.slice(0, n).join('').trimEnd();
        let bas = 0;
        let haut = mots.length;
        while (bas < haut) {
          const milieu = Math.ceil((bas + haut) / 2);
          const test = ajouter(htmlTexte(essai(milieu), suite));
          const tient = !deborde();
          test.remove();
          if (tient) bas = milieu;
          else haut = milieu - 1;
        }
        let n = bas;
        while (n > 0 && !marqueursEquilibres(essai(n))) n--;

        if (n === 0) {
          if (elements.length) {
            fermer();
            continue;
          }
          n = 1; // un seul mot géant : on le place quand même
        }
        const morceau = essai(n);
        elements.push({ html: htmlTexte(morceau, suite), garder: false });
        fermer();
        reste = mots.slice(n).join('').trimStart();
        suite = true;
      }
      continue;
    }

    // Unité insécable (titre, entête, case)
    const el = ajouter(unite.html);
    if (!deborde()) {
      elements.push({ html: unite.html, garder: !!unite.garder });
      continue;
    }
    el.remove();
    if (elements.length) fermer();
    ajouter(unite.html);
    elements.push({ html: unite.html, garder: !!unite.garder });
  }

  if (elements.length) pages.push(elements.map((e) => e.html).join(''));
  zone.innerHTML = '';
  return pages;
}

/**
 * Retourne la liste à plat des pages du livre :
 *   [{ type: 'sommaire' }, { type: 'contenu', chapitre, page, total, html }, ...]
 */
export function paginerLivre(livre, zone) {
  const pages = [{ type: 'sommaire' }];
  livre.chapitres.forEach((chapitre, i) => {
    const contenus = paginerUnites(unitesDuChapitre(chapitre, i), zone);
    contenus.forEach((html, k) => {
      pages.push({ type: 'contenu', chapitre: i, page: k + 1, total: contenus.length, html });
    });
  });
  return pages;
}
