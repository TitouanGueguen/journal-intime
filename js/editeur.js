// editeur.js — Mode édition : ajout, modification, déplacement et suppression du contenu
//
// Déverrouillage : le mot de passe déchiffre le jeton GitHub stocké (chiffré) dans
// data/config.json. Sans le bon mot de passe, impossible d'obtenir le jeton, donc
// impossible d'écrire dans le dépôt.

import { dechiffrerJeton } from './crypto.js';
import { lireFichier, ecrireFichier } from './github.js';
import { confirmer, demanderMotDePasse, notifier, ouvrirModale } from './modale.js';
import { normaliserLivre, serialiserLivre, nouvelId } from './modele.js';
import { ICONE_CADENAS } from './decors.js';

const CLE_JETON = 'journal-jeton';
const CLE_BROUILLON = 'journal-brouillon';

const NOMS_BLOCS = { texte: 'Texte', gain: 'Case gain', perte: 'Case perte' };

/** Petit utilitaire de création d'éléments. */
function el(balise, attributs = {}, ...enfants) {
  const noeud = document.createElement(balise);
  for (const [cle, valeur] of Object.entries(attributs)) {
    if (cle === 'class') noeud.className = valeur;
    else if (cle.startsWith('on')) noeud.addEventListener(cle.slice(2), valeur);
    else if (valeur !== false && valeur != null) noeud.setAttribute(cle, valeur === true ? '' : valeur);
  }
  noeud.append(...enfants.flat().filter((e) => e != null && e !== false));
  return noeud;
}

function champ(libelle, valeur, surSaisie, options = {}) {
  const id = nouvelId('champ');
  const entree = options.multiligne
    ? el('textarea', { id, rows: options.lignes || 4, placeholder: options.indice || '' })
    : el('input', { id, type: 'text', placeholder: options.indice || '' });
  entree.value = valeur || '';
  entree.addEventListener('input', () => surSaisie(entree.value));
  return el('div', { class: 'champ' }, el('label', { for: id }, libelle), entree);
}

export class Editeur {
  constructor(lecteur) {
    this.lecteur = lecteur;
    this.actif = false;
    this.ouverts = new Set();
    this.minuterie = null;
    this.publication = false;
  }

  initialiser() {
    const cadenas = document.getElementById('cadenas');
    cadenas.innerHTML = ICONE_CADENAS;
    cadenas.addEventListener('click', () => this.ouvrir());
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        this.ouvrir();
      }
    });
    document.getElementById('retour-edition').addEventListener('click', () => this.retourEdition());

    const jeton = sessionStorage.getItem(CLE_JETON);
    if (jeton) {
      this.activer(jeton).catch((e) => notifier(e.message, 'erreur', 8000));
    }
  }

  async chargerConfig() {
    const reponse = await fetch('data/config.json', { cache: 'no-store' });
    if (!reponse.ok) throw new Error('Configuration du mode édition introuvable.');
    return reponse.json();
  }

  // ---------- Déverrouillage ----------

  async ouvrir() {
    if (this.actif) {
      this.retourEdition();
      return;
    }
    let config;
    try {
      config = await this.chargerConfig();
    } catch (e) {
      notifier(e.message, 'erreur');
      return;
    }
    if (!config.jetonChiffre) {
      const { valeur } = await ouvrirModale({
        titre: 'Mode édition non configuré',
        corps: 'Ouvre la page de configuration pour choisir ton mot de passe et enregistrer ton jeton GitHub.',
        boutons: [
          { texte: 'Ouvrir la configuration', valeur: 'setup', classe: 'principal' },
          { texte: 'Fermer', valeur: 'non', annuler: true },
        ],
      });
      if (valeur === 'setup') location.href = 'setup.html';
      return;
    }

    let erreur = '';
    for (;;) {
      const motDePasse = await demanderMotDePasse(erreur);
      if (motDePasse === null) return;
      let jeton;
      try {
        jeton = await dechiffrerJeton(config, motDePasse);
      } catch {
        erreur = 'Mot de passe incorrect.';
        continue;
      }
      try {
        sessionStorage.setItem(CLE_JETON, jeton);
        await this.activer(jeton, config);
      } catch (e) {
        notifier(e.message, 'erreur', 8000);
      }
      return;
    }
  }

  async activer(jeton, config) {
    config = config || (await this.chargerConfig());
    this.config = {
      depot: config.depot,
      branche: config.branche || 'main',
      chemin: config.fichier || 'data/livre.json',
    };
    this.jeton = jeton;

    let fichier;
    try {
      fichier = await lireFichier({ jeton, ...this.config });
    } catch (e) {
      sessionStorage.removeItem(CLE_JETON);
      throw new Error(`Lecture du livre sur GitHub impossible : ${e.message}`);
    }
    this.sha = fichier.sha;
    this.base = serialiserLivre(normaliserLivre(JSON.parse(fichier.contenu)));
    this.livre = JSON.parse(this.base);

    const brouillon = localStorage.getItem(CLE_BROUILLON);
    if (brouillon && brouillon !== this.base) {
      const reprendre = await confirmer(
        'Des modifications non publiées ont été retrouvées dans ce navigateur. Veux-tu les reprendre ?',
        { texteOk: 'Reprendre le brouillon', texteAnnuler: 'Les ignorer', titre: 'Brouillon trouvé' },
      );
      if (reprendre) {
        try {
          this.livre = normaliserLivre(JSON.parse(brouillon));
        } catch {
          notifier('Le brouillon était illisible, il a été ignoré.', 'erreur');
        }
      } else localStorage.removeItem(CLE_BROUILLON);
    }

    this.actif = true;
    document.body.classList.add('mode-edition');
    this.construirePanneau();
    this.lecteur.livre = this.livre;
    this.lecteur.recalculer();
    this.majStatut();
    notifier('Mode édition activé ✿');
  }

  // ---------- Panneau ----------

  construirePanneau() {
    this.panneau = document.getElementById('panneau-edition');
    this.panneau.hidden = false;
    this.panneau.innerHTML = `
      <div class="panneau-entete">
        <h2>✎ Mode édition</h2>
        <p class="panneau-statut" id="statut-edition" role="status"></p>
        <div class="panneau-actions">
          <button type="button" class="bouton principal" data-action="publier">Publier</button>
          <button type="button" class="bouton" data-action="apercu">Aperçu lecteur</button>
          <button type="button" class="bouton" data-action="annuler">Annuler les changements</button>
          <button type="button" class="bouton" data-action="exporter">Exporter</button>
          <button type="button" class="bouton" data-action="importer">Importer</button>
          <button type="button" class="bouton discret" data-action="quitter">Quitter l'édition</button>
        </div>
      </div>
      <div class="panneau-corps" id="panneau-corps"></div>`;
    this.panneau.querySelector('.panneau-actions').addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]')?.dataset.action;
      const actions = {
        publier: () => this.publier(),
        apercu: () => this.apercu(),
        annuler: () => this.annuler(),
        exporter: () => this.exporter(),
        importer: () => this.importer(),
        quitter: () => this.quitter(),
      };
      actions[action]?.();
    });
    this.rendreCorps();
  }

  maj(objet, cle) {
    return (valeur) => {
      objet[cle] = valeur;
      this.modifie(false);
    };
  }

  outils(liste, index, quoi) {
    return el(
      'div',
      { class: 'outils' },
      el('button', { type: 'button', class: 'outil', title: 'Monter', 'aria-label': `Monter ${quoi}`, disabled: index === 0, onclick: () => this.deplacer(liste, index, -1) }, '↑'),
      el('button', { type: 'button', class: 'outil', title: 'Descendre', 'aria-label': `Descendre ${quoi}`, disabled: index === liste.length - 1, onclick: () => this.deplacer(liste, index, 1) }, '↓'),
      el('button', { type: 'button', class: 'outil danger', title: 'Supprimer', 'aria-label': `Supprimer ${quoi}`, onclick: () => this.supprimer(liste, index, quoi) }, '✕'),
    );
  }

  rendreCorps() {
    const corps = document.getElementById('panneau-corps');
    if (!corps) return;
    const defilement = this.panneau.scrollTop;
    const l = this.livre;

    const sectionLivre = el(
      'section',
      { class: 'section-edition' },
      el('h3', {}, 'Le livre'),
      champ('Titre', l.titre, this.maj(l, 'titre')),
      champ('Sous-titre', l.sousTitre, this.maj(l, 'sousTitre')),
      champ('Auteur', l.auteur, this.maj(l, 'auteur')),
      champ('Image de couverture (adresse, optionnelle)', l.couverture, this.maj(l, 'couverture'), { indice: 'assets/images/couverture.webp' }),
    );

    corps.replaceChildren(
      sectionLivre,
      el('h3', { class: 'titre-section' }, 'Chapitres'),
      ...l.chapitres.map((ch, i) => this.rendreChapitre(ch, i)),
      el('button', { type: 'button', class: 'bouton ajout', onclick: () => this.ajouterChapitre() }, '+ Chapitre'),
    );
    this.panneau.scrollTop = defilement;
  }

  rendreChapitre(ch, i) {
    const liste = this.livre.chapitres;
    const titre = el('span', { class: 'resume-titre' }, `Chapitre ${i + 1} – ${ch.nom || 'Sans titre'}`);
    const details = el('details', { class: 'chapitre-edition' }, el('summary', {}, titre));
    if (this.ouverts.has(ch.id)) details.open = true;
    details.addEventListener('toggle', () => (details.open ? this.ouverts.add(ch.id) : this.ouverts.delete(ch.id)));

    details.append(
      el(
        'div',
        { class: 'ligne-titre' },
        el('button', { type: 'button', class: 'lien', onclick: () => this.voirChapitre(i) }, 'Voir dans le livre →'),
        this.outils(liste, i, `le chapitre « ${ch.nom || 'Sans titre'} » et tout son contenu`),
      ),
      champ('Nom du chapitre', ch.nom, (v) => {
        ch.nom = v;
        titre.textContent = `Chapitre ${i + 1} – ${v || 'Sans titre'}`;
        this.modifie(false);
      }),
      ...ch.paragraphes.map((p, j) => this.rendreParagraphe(ch, p, j)),
      el('button', {
        type: 'button',
        class: 'bouton ajout',
        onclick: () => {
          ch.paragraphes.push({ id: nouvelId('p'), titre: 'Nouveau paragraphe', sousTitre: '', blocs: [{ type: 'texte', contenu: '' }] });
          this.modifie(true);
        },
      }, '+ Paragraphe'),
    );
    return details;
  }

  rendreParagraphe(ch, p, j) {
    const ajouter = (bloc) => () => {
      p.blocs.push(bloc);
      this.modifie(true);
    };
    return el(
      'div',
      { class: 'paragraphe-edition' },
      el('div', { class: 'ligne-titre' }, el('h4', {}, `Paragraphe ${j + 1}`), this.outils(ch.paragraphes, j, `le paragraphe « ${p.titre || 'sans titre'} »`)),
      champ('Titre', p.titre, this.maj(p, 'titre')),
      champ('Sous-titre (optionnel)', p.sousTitre, this.maj(p, 'sousTitre')),
      ...p.blocs.map((b, k) => this.rendreBloc(p, b, k)),
      el(
        'div',
        { class: 'ajout-blocs' },
        el('span', {}, 'Ajouter :'),
        el('button', { type: 'button', class: 'bouton petit', onclick: ajouter({ type: 'texte', contenu: '' }) }, '+ Texte'),
        el('button', { type: 'button', class: 'bouton petit gain', onclick: ajouter({ type: 'gain', libelle: '', valeur: '' }) }, '+ Case gain'),
        el('button', { type: 'button', class: 'bouton petit perte', onclick: ajouter({ type: 'perte', libelle: '', valeur: '' }) }, '+ Case perte'),
      ),
    );
  }

  rendreBloc(p, b, k) {
    let contenu;
    if (b.type === 'texte') {
      contenu = [champ('Texte', b.contenu, this.maj(b, 'contenu'), { multiligne: true, lignes: 5, indice: 'Cher journal… (**gras**, *italique*, __souligné__)' })];
    } else if (b.type === 'gain' || b.type === 'perte') {
      const gain = b.type === 'gain';
      contenu = [
        champ('Libellé', b.libelle, this.maj(b, 'libelle'), { indice: gain ? 'Nouvelle amie' : 'Trousse oubliée' }),
        champ('Valeur (optionnelle)', b.valeur, this.maj(b, 'valeur'), { indice: gain ? '+1' : '-1' }),
      ];
    } else {
      contenu = [el('p', { class: 'note' }, `Bloc de type « ${b.type} » (non modifiable ici).`)];
    }
    return el(
      'div',
      { class: `bloc-edition type-${b.type}` },
      el('div', { class: 'ligne-titre' }, el('span', { class: 'etiquette' }, NOMS_BLOCS[b.type] || b.type), this.outils(p.blocs, k, 'ce bloc')),
      ...contenu,
    );
  }

  // ---------- Modifications ----------

  ajouterChapitre() {
    const id = nouvelId('ch');
    this.livre.chapitres.push({ id, nom: 'Nouveau chapitre', paragraphes: [] });
    this.ouverts.add(id);
    this.modifie(true);
    this.voirChapitre(this.livre.chapitres.length - 1);
  }

  deplacer(liste, index, sens) {
    const cible = index + sens;
    if (cible < 0 || cible >= liste.length) return;
    [liste[index], liste[cible]] = [liste[cible], liste[index]];
    this.modifie(true);
  }

  async supprimer(liste, index, quoi) {
    const ok = await confirmer(
      `Supprimer ${quoi} ? Tant que tu n'as pas publié, tu peux encore revenir en arrière avec « Annuler les changements ».`,
      { texteOk: 'Supprimer', danger: true, titre: 'Supprimer' },
    );
    if (!ok) return;
    liste.splice(index, 1);
    this.modifie(true);
  }

  voirChapitre(index) {
    const page = this.lecteur.premierePage(index);
    if (page >= 0) this.lecteur.aller(page);
  }

  modifie(structure) {
    try {
      localStorage.setItem(CLE_BROUILLON, serialiserLivre(this.livre));
    } catch { /* stockage plein ou indisponible */ }
    this.majStatut();
    if (structure) {
      this.rendreCorps();
      this.rafraichirLecteur(true);
    } else {
      this.rafraichirLecteur(false);
    }
  }

  rafraichirLecteur(immediat) {
    clearTimeout(this.minuterie);
    const faire = () => this.lecteur.definirLivre(this.livre);
    if (immediat) faire();
    else this.minuterie = setTimeout(faire, 350);
  }

  aDesChangements() {
    return serialiserLivre(this.livre) !== this.base;
  }

  majStatut() {
    const statut = document.getElementById('statut-edition');
    if (!statut) return;
    const change = this.aDesChangements();
    statut.textContent = change ? '✎ Modifications non publiées' : '✓ À jour avec la version publiée';
    statut.classList.toggle('modifie', change);
  }

  // ---------- Actions ----------

  async publier() {
    if (this.publication) return;
    if (!this.aDesChangements()) {
      notifier('Rien à publier : tout est déjà à jour.');
      return;
    }
    let contenu;
    try {
      contenu = serialiserLivre(normaliserLivre(this.livre));
    } catch (e) {
      notifier(`Livre invalide : ${e.message}`, 'erreur');
      return;
    }

    const bouton = this.panneau.querySelector('[data-action="publier"]');
    this.publication = true;
    bouton.disabled = true;
    bouton.textContent = 'Publication…';
    try {
      const distant = await lireFichier({ jeton: this.jeton, ...this.config });
      if (distant.sha !== this.sha) {
        const ok = await confirmer(
          "Le livre a été modifié sur GitHub depuis l'ouverture de l'éditeur. Publier quand même et remplacer cette version ?",
          { texteOk: 'Remplacer', danger: true, titre: 'Version plus récente sur GitHub' },
        );
        if (!ok) return;
      }
      this.sha = await ecrireFichier({
        jeton: this.jeton,
        ...this.config,
        contenu,
        sha: distant.sha,
        message: `Mise à jour du journal (${new Date().toLocaleString('fr-FR')})`,
      });
      this.base = contenu;
      localStorage.removeItem(CLE_BROUILLON);
      this.majStatut();
      notifier('Publié ! Le site public sera à jour d’ici 1 à 2 minutes. ✿', 'succes', 6000);
    } catch (e) {
      notifier(`La publication a échoué : ${e.message} Ton brouillon est conservé.`, 'erreur', 9000);
    } finally {
      this.publication = false;
      bouton.disabled = false;
      bouton.textContent = 'Publier';
    }
  }

  apercu() {
    document.body.classList.add('apercu');
    document.getElementById('retour-edition').hidden = false;
    this.lecteur.recalculer();
  }

  retourEdition() {
    document.body.classList.remove('apercu');
    document.getElementById('retour-edition').hidden = true;
    this.lecteur.recalculer();
  }

  async annuler() {
    if (!this.aDesChangements()) {
      notifier('Aucun changement à annuler.');
      return;
    }
    const ok = await confirmer('Revenir à la dernière version publiée ? Toutes les modifications non publiées seront perdues.', {
      texteOk: 'Tout annuler',
      danger: true,
      titre: 'Annuler les changements',
    });
    if (!ok) return;
    this.livre = JSON.parse(this.base);
    localStorage.removeItem(CLE_BROUILLON);
    this.majStatut();
    this.rendreCorps();
    this.rafraichirLecteur(true);
  }

  exporter() {
    const blob = new Blob([serialiserLivre(this.livre)], { type: 'application/json' });
    const lien = el('a', { href: URL.createObjectURL(blob), download: `journal-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  }

  importer() {
    const entree = el('input', { type: 'file', accept: '.json,application/json' });
    entree.addEventListener('change', async () => {
      const fichier = entree.files[0];
      if (!fichier) return;
      let livre;
      try {
        livre = normaliserLivre(JSON.parse(await fichier.text()));
      } catch (e) {
        notifier(`Import impossible : ${e.message.startsWith('ce fichier') ? e.message : 'fichier JSON illisible.'}`, 'erreur', 7000);
        return;
      }
      const ok = await confirmer(`Remplacer tout le livre actuel par « ${livre.titre} » (${livre.chapitres.length} chapitre(s)) ? Rien n'est publié tant que tu ne cliques pas sur « Publier ».`, {
        texteOk: 'Remplacer',
        titre: 'Importer un livre',
      });
      if (!ok) return;
      this.livre = livre;
      this.modifie(true);
    });
    entree.click();
  }

  async quitter() {
    if (this.aDesChangements()) {
      const ok = await confirmer('Tes modifications non publiées resteront en brouillon dans ce navigateur. Quitter le mode édition ?', {
        texteOk: 'Quitter',
        titre: "Quitter l'édition",
      });
      if (!ok) return;
    }
    sessionStorage.removeItem(CLE_JETON);
    this.jeton = null;
    this.actif = false;
    this.panneau.hidden = true;
    this.panneau.innerHTML = '';
    document.body.classList.remove('mode-edition', 'apercu');
    document.getElementById('retour-edition').hidden = true;
    this.lecteur.livre = JSON.parse(this.base);
    this.lecteur.recalculer();
  }
}
