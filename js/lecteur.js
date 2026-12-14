// lecteur.js — Affichage couverture, sommaire, chapitres et navigation page par page

import { paginerLivre } from './pagination.js';
import { echapper } from './format.js';
import { stickersPour, washiPour, ICONE_CADENAS, COINS_COUVERTURE, COEUR } from './decors.js';

const CLE_POSITION = 'journal-position';
const CLE_ANIMATIONS = 'journal-animations';
const LARGEUR_PANNEAU = 420;
const PHOTO_COEUR = 'assets/images/photo-coeur.jpg'; // photo de la couverture (si le livre n'en donne pas)
const DUREE_FEUILLE = 750; // ms, doit correspondre à --duree-feuille dans journal.css

const lire = (cle) => {
  try { return localStorage.getItem(cle); } catch { return null; }
};
const ecrire = (cle, valeur) => {
  try { localStorage.setItem(cle, valeur); } catch { /* stockage indisponible */ }
};

export class Lecteur {
  constructor(livre) {
    this.livre = livre;
    this.pages = [];
    this.index = -1; // -1 = couverture, 0 = sommaire
    this.double = false;
    this.direction = 0;
    this.animations = lire(CLE_ANIMATIONS) !== 'non';
    const $ = (id) => document.getElementById(id);
    this.el = {
      barre: $('barre'),
      couverture: $('couverture'),
      livre: $('livre'),
      pages: $('pages'),
      onglets: $('onglets'),
      navigation: $('navigation'),
      precedent: $('precedent'),
      suivant: $('suivant'),
      choix: $('choix-chapitre'),
      indicateur: $('indicateur'),
      sommaire: $('bouton-sommaire'),
      animations: $('bouton-animations'),
      mesure: $('mesure-contenu'),
    };
  }

  async demarrer() {
    if (document.fonts?.ready) await document.fonts.ready;
    this.lierEvenements();
    this.calculerTaille();
    this.paginer();
    this.lireHash();
    this.afficher();
  }

  /** Remplace le livre (mode édition) en gardant la position de lecture. */
  definirLivre(livre) {
    const position = this.position();
    this.livre = livre;
    this.paginer();
    this.restaurer(position);
    this.afficher();
  }

  /** Recalcule la taille des pages (redimensionnement, ouverture du panneau d'édition). */
  recalculer() {
    const position = this.position();
    this.calculerTaille();
    this.paginer();
    this.restaurer(position);
    this.afficher();
  }

  // ---------- Taille et pagination ----------

  calculerTaille() {
    const corps = document.body.classList;
    const panneau =
      corps.contains('mode-edition') && !corps.contains('apercu') && window.innerWidth >= 900 ? LARGEUR_PANNEAU : 0;
    const largeur = window.innerWidth - panneau;
    const avecOnglets = largeur >= 700;
    const reserve = avecOnglets ? 56 : 0;
    this.double = largeur >= 1024;

    const hauteur = Math.max(380, Math.min(window.innerHeight - 56 - 76 - 16, 880));
    const maxLargeur = (largeur - 32 - reserve) / (this.double ? 2 : 1);
    const largeurPage = Math.max(260, Math.min(Math.round(hauteur * 0.72), Math.floor(maxLargeur)));

    const racine = document.documentElement.style;
    racine.setProperty('--page-l', `${largeurPage}px`);
    racine.setProperty('--page-h', `${hauteur}px`);
    corps.toggle('double', this.double);
    corps.toggle('sans-onglets', !avecOnglets);
  }

  paginer() {
    this.pages = paginerLivre(this.livre, this.el.mesure);
    this.construireNavigationChapitres();
  }

  construireNavigationChapitres() {
    const chapitres = this.livre.chapitres;
    this.el.choix.innerHTML =
      '<option value="sommaire">Sommaire</option>' +
      chapitres.map((c, i) => `<option value="${i}">${i + 1}. ${echapper(c.nom || 'Sans titre')}</option>`).join('');
    this.el.onglets.innerHTML = chapitres
      .map(
        (c, i) =>
          `<button type="button" class="onglet onglet-${i % 5}" data-chapitre="${i}" title="${echapper(c.nom || 'Sans titre')}" aria-label="Chapitre ${i + 1} : ${echapper(c.nom || 'Sans titre')}">${i + 1}</button>`,
      )
      .join('');
  }

  premierePage(chapitre) {
    return this.pages.findIndex((p) => p.chapitre === chapitre);
  }

  // ---------- Position ----------

  position() {
    if (this.index < 0) return { couverture: true };
    const p = this.pages[this.index];
    if (!p || p.type === 'sommaire') return { sommaire: true };
    return { chapitre: p.chapitre, page: p.page };
  }

  restaurer(position) {
    if (!position || position.couverture) this.index = -1;
    else if (position.sommaire) this.index = 0;
    else {
      let i = this.pages.findIndex((p) => p.chapitre === position.chapitre && p.page === position.page);
      if (i < 0) {
        const pagesChapitre = this.pages.filter((p) => p.chapitre === position.chapitre);
        i = pagesChapitre.length ? this.pages.indexOf(pagesChapitre[pagesChapitre.length - 1]) : this.pages.length - 1;
      }
      this.index = Math.max(0, i);
    }
    history.replaceState(null, '', this.hashPour(this.index));
  }

  hashPour(index) {
    if (index < 0) return '#/couverture';
    if (index === 0) return '#/sommaire';
    const p = this.pages[index];
    return p ? `#/chapitre/${p.chapitre + 1}/page/${p.page}` : '#/sommaire';
  }

  lireHash() {
    const hash = location.hash;
    const m = hash.match(/^#\/chapitre\/(\d+)(?:\/page\/(\d+))?$/);
    if (hash === '#/sommaire') this.index = 0;
    else if (m) {
      const chapitre = Number(m[1]) - 1;
      const page = Number(m[2] || 1);
      let i = this.pages.findIndex((p) => p.chapitre === chapitre && p.page === page);
      if (i < 0) i = this.premierePage(chapitre);
      this.index = i < 0 ? 0 : i;
    } else this.index = -1;
  }

  // ---------- Navigation ----------

  debut() {
    return this.double ? this.index - (this.index % 2) : this.index;
  }

  aller(index, direction = 0) {
    this.direction = direction;
    const hash = this.hashPour(index);
    if (location.hash === hash) {
      this.index = index;
      this.afficher();
    } else {
      location.hash = hash;
    }
  }

  suivant() {
    if (this.index < 0) return this.aller(0, 1);
    const cible = this.debut() + (this.double ? 2 : 1);
    if (cible < this.pages.length) this.aller(cible, 1);
  }

  precedent() {
    if (this.index < 0) return;
    const debut = this.debut();
    if (debut === 0) return this.aller(-1, -1);
    this.aller(Math.max(0, debut - (this.double ? 2 : 1)), -1);
  }

  lierEvenements() {
    window.addEventListener('hashchange', () => {
      this.lireHash();
      this.afficher();
    });
    this.el.suivant.addEventListener('click', () => this.suivant());
    this.el.precedent.addEventListener('click', () => this.precedent());
    this.el.sommaire.addEventListener('click', () => this.aller(0));
    this.el.choix.addEventListener('change', () => {
      const v = this.el.choix.value;
      this.aller(v === 'sommaire' ? 0 : Math.max(0, this.premierePage(Number(v))));
    });
    this.el.onglets.addEventListener('click', (e) => {
      const onglet = e.target.closest('[data-chapitre]');
      if (onglet) this.aller(Math.max(0, this.premierePage(Number(onglet.dataset.chapitre))));
    });

    this.el.animations.setAttribute('aria-pressed', String(this.animations));
    this.el.animations.addEventListener('click', () => {
      this.animations = !this.animations;
      this.el.animations.setAttribute('aria-pressed', String(this.animations));
      ecrire(CLE_ANIMATIONS, this.animations ? 'oui' : 'non');
    });

    window.addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea, select, dialog, [contenteditable]')) return;
      if (e.key === 'ArrowRight') this.suivant();
      else if (e.key === 'ArrowLeft') this.precedent();
    });

    // Balayage sur mobile
    const zone = document.getElementById('app');
    let depart = null;
    zone.addEventListener('touchstart', (e) => {
      depart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    zone.addEventListener('touchend', (e) => {
      if (!depart) return;
      const dx = e.changedTouches[0].clientX - depart.x;
      const dy = e.changedTouches[0].clientY - depart.y;
      depart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) this.suivant();
        else this.precedent();
      }
    }, { passive: true });

    let minuterie;
    window.addEventListener('resize', () => {
      clearTimeout(minuterie);
      minuterie = setTimeout(() => this.recalculer(), 200);
    });
  }

  // ---------- Affichage ----------

  afficher() {
    const direction = this.direction;
    this.direction = 0;
    const surCouverture = this.index < 0;
    const livreVisible = !this.el.livre.hidden;
    // Pages affichées juste avant (pour la feuille qui se tourne)
    const anciennes = [...this.el.pages.querySelectorAll(':scope > article.page')].map((e) => e.outerHTML);
    this.el.couverture.hidden = !surCouverture;
    this.el.livre.hidden = surCouverture;
    this.el.barre.hidden = surCouverture;
    this.el.navigation.hidden = surCouverture;

    if (surCouverture) {
      this.rendreCouverture();
      return;
    }

    const debut = this.debut();
    const visibles = this.double ? [debut, debut + 1] : [debut];
    this.el.pages.innerHTML = visibles
      .map((i, k) => this.rendrePage(i, this.double ? (k === 0 ? 'gauche' : 'droite') : 'seule'))
      .join('');

    const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (direction && this.animations && !mouvementReduit && livreVisible && anciennes.length === visibles.length) {
      this.tournerFeuille(direction, anciennes);
    }

    this.majControles(visibles);
    const p = this.pages[this.index];
    if (p?.type === 'contenu') ecrire(CLE_POSITION, this.hashPour(this.index));
  }

  /**
   * Animation de la feuille qui se tourne. Les nouvelles pages sont déjà en place :
   * on pose par-dessus une « feuille » à deux faces (ancienne page devant, nouvelle derrière)
   * qui pivote autour de la reliure, et un cache avec l'ancienne page de l'autre côté
   * tant que la feuille ne l'a pas recouverte.
   */
  tournerFeuille(direction, anciennes) {
    const nouvelles = [...this.el.pages.querySelectorAll(':scope > article.page')].map((e) => e.outerHTML);
    const dosPapier = '<article class="page seule vide dos-papier" aria-hidden="true"></article>';
    let devant, derriere, sens, gauche, cache = null;

    if (this.double) {
      if (direction > 0) {
        // La page de droite se soulève et vient se poser à gauche
        devant = anciennes[1]; derriere = nouvelles[0]; sens = 'vers-gauche'; gauche = 'var(--page-l)';
        cache = { html: anciennes[0], gauche: '0px' };
      } else {
        devant = anciennes[0]; derriere = nouvelles[1]; sens = 'vers-droite'; gauche = '0px';
        cache = { html: anciennes[1], gauche: 'var(--page-l)' };
      }
    } else if (direction > 0) {
      // Une seule page : l'ancienne s'envole vers la gauche
      devant = anciennes[0]; derriere = dosPapier; sens = 'vers-gauche envol'; gauche = '0px';
    } else {
      // Une seule page : la nouvelle revient de la gauche par-dessus l'ancienne
      devant = nouvelles[0]; derriere = dosPapier; sens = 'retour'; gauche = '0px';
      cache = { html: anciennes[0], gauche: '0px' };
    }

    const morceau = (html, classe, left) => {
      const div = document.createElement('div');
      div.className = classe;
      div.style.left = left;
      div.setAttribute('aria-hidden', 'true');
      div.inert = true;
      div.innerHTML = html;
      return div;
    };

    const feuille = morceau('', `feuille ${sens}`, gauche);
    feuille.style.setProperty('--duree-feuille', `${DUREE_FEUILLE}ms`);
    feuille.append(morceau(devant, 'feuille-face avant', ''), morceau(derriere, 'feuille-face dos', ''));
    const dessous = cache ? morceau(cache.html, 'feuille-cache', cache.gauche) : null;

    if (dessous) this.el.pages.append(dessous);
    this.el.pages.append(feuille);

    const finir = () => {
      feuille.remove();
      dessous?.remove();
    };
    feuille.addEventListener('animationend', (e) => {
      if (e.target === feuille) finir();
    });
    setTimeout(finir, DUREE_FEUILLE + 400); // sécurité si l'événement ne vient pas
  }

  rendrePage(i, cote) {
    const p = this.pages[i];
    if (!p) return `<article class="page ${cote} vide" aria-hidden="true">${washiPour(i)}</article>`;
    const contenu = p.type === 'sommaire' ? this.htmlSommaire() : p.html;
    return `<article class="page ${cote}${p.type === 'sommaire' ? ' page-sommaire' : ''}" aria-label="Page ${i + 1}">
      ${washiPour(i)}<span aria-hidden="true">${stickersPour(i)}</span>
      <div class="page-contenu">${contenu}</div>
      <footer class="numero-page" aria-hidden="true">— ${i + 1} —</footer>
    </article>`;
  }

  htmlSommaire() {
    const chapitres = this.livre.chapitres;
    if (!chapitres.length) {
      return '<h2 class="titre-sommaire">Sommaire</h2><p class="texte">Le journal est encore tout vide… ✿</p>';
    }
    const items = chapitres
      .map((c, i) => {
        const page = this.premierePage(i);
        return `<li><a href="${this.hashPour(page)}"><span class="sommaire-num">${i + 1}.</span> <span class="sommaire-nom">${echapper(c.nom || 'Sans titre')}</span><span class="sommaire-page">p. ${page + 1}</span></a></li>`;
      })
      .join('');
    return `<h2 class="titre-sommaire">Sommaire</h2><ol class="liste-sommaire">${items}</ol>`;
  }

  rendreCouverture() {
    const l = this.livre;
    const position = lire(CLE_POSITION);
    const reprise = position && position.startsWith('#/chapitre/');
    this.el.couverture.innerHTML = `
      <div class="couverture-livre">
        <div class="couverture-cadre">
          ${COINS_COUVERTURE}
          ${this.htmlPhotoCoeur(l.couverture || PHOTO_COEUR)}
          <h1 class="couverture-titre">${echapper(l.titre || 'Mon journal')}</h1>
          ${l.sousTitre ? `<p class="couverture-sous-titre">${echapper(l.sousTitre)}</p>` : ''}
          ${l.auteur ? `<p class="couverture-auteur">${echapper(l.auteur)}</p>` : ''}
          <div class="couverture-actions">
            <a class="bouton principal" href="#/sommaire">Ouvrir le journal</a>
            ${reprise ? `<a class="bouton" href="${echapper(position)}">Reprendre la lecture</a>` : ''}
          </div>
        </div>
        <div class="couverture-fermoir" aria-hidden="true">${ICONE_CADENAS}</div>
      </div>`;
  }

  /** Photo découpée en forme de cœur, avec un liseré blanc. */
  htmlPhotoCoeur(src) {
    return `<svg class="couverture-coeur" viewBox="0.4 3.9 23.2 17.6" aria-hidden="true" focusable="false">
      <defs><clipPath id="coeur-photo"><path d="${COEUR}"/></clipPath></defs>
      <image href="${echapper(src)}" x="1.2" y="2.6" width="21.6" height="21.6" preserveAspectRatio="xMidYMid slice" clip-path="url(#coeur-photo)"/>
      <path d="${COEUR}" fill="none" stroke="#FFFBF7" stroke-width="0.8" stroke-linejoin="round"/>
    </svg>`;
  }

  majControles(visibles) {
    const dernier = visibles[visibles.length - 1];
    this.el.suivant.disabled = dernier >= this.pages.length - 1;
    this.el.precedent.disabled = false;

    const p = this.pages[this.index];
    if (!p || p.type === 'sommaire') {
      this.el.indicateur.textContent = 'Sommaire';
      this.el.choix.value = 'sommaire';
    } else {
      this.el.indicateur.textContent = `Chapitre ${p.chapitre + 1} – page ${p.page} / ${p.total}`;
      this.el.choix.value = String(p.chapitre);
    }
    for (const onglet of this.el.onglets.children) {
      const actif = p?.type === 'contenu' && Number(onglet.dataset.chapitre) === p.chapitre;
      onglet.classList.toggle('actif', actif);
      if (actif) onglet.setAttribute('aria-current', 'true');
      else onglet.removeAttribute('aria-current');
    }
  }
}
