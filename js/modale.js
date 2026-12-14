// modale.js — Fenêtres (confirmation, mot de passe) et petites notifications

/**
 * Ouvre une fenêtre modale. Résout avec { valeur, champs } :
 * valeur = bouton cliqué ('' si Échap), champs = valeurs des <input> par nom.
 */
export function ouvrirModale({ titre, corps, boutons, classe = '' }) {
  return new Promise((resoudre) => {
    const fenetre = document.createElement('dialog');
    fenetre.className = `modale ${classe}`;
    fenetre.innerHTML = '<form method="dialog" class="modale-form"><h2 class="modale-titre"></h2><div class="modale-corps"></div><div class="modale-boutons"></div></form>';
    fenetre.querySelector('.modale-titre').textContent = titre;

    const zoneCorps = fenetre.querySelector('.modale-corps');
    if (typeof corps === 'string') {
      const p = document.createElement('p');
      p.textContent = corps;
      zoneCorps.append(p);
    } else if (corps) zoneCorps.append(corps);

    const zoneBoutons = fenetre.querySelector('.modale-boutons');
    for (const b of boutons) {
      const bouton = document.createElement('button');
      bouton.value = b.valeur;
      bouton.textContent = b.texte;
      bouton.className = `bouton ${b.classe || ''}`;
      if (b.annuler) bouton.formNoValidate = true;
      zoneBoutons.append(bouton);
    }

    fenetre.addEventListener('close', () => {
      const champs = {};
      for (const entree of fenetre.querySelectorAll('input[name]')) champs[entree.name] = entree.value;
      fenetre.remove();
      resoudre({ valeur: fenetre.returnValue, champs });
    });

    document.body.append(fenetre);
    fenetre.showModal();
    fenetre.querySelector('input')?.focus();
  });
}

export async function confirmer(message, { texteOk = 'Confirmer', texteAnnuler = 'Annuler', danger = false, titre = 'Confirmation' } = {}) {
  const { valeur } = await ouvrirModale({
    titre,
    corps: message,
    boutons: [
      { texte: texteOk, valeur: 'ok', classe: danger ? 'principal danger' : 'principal' },
      { texte: texteAnnuler, valeur: 'non', annuler: true },
    ],
  });
  return valeur === 'ok';
}

/** Demande le mot de passe. Retourne le texte saisi, ou null si annulé. */
export async function demanderMotDePasse(erreur = '') {
  const corps = document.createElement('div');
  corps.innerHTML = `
    <label class="champ">
      <span>Mot de passe</span>
      <input type="password" name="mdp" required autocomplete="current-password">
    </label>
    ${erreur ? '<p class="modale-erreur" role="alert"></p>' : ''}`;
  if (erreur) corps.querySelector('.modale-erreur').textContent = erreur;
  const { valeur, champs } = await ouvrirModale({
    titre: '🔒 Mode édition',
    corps,
    boutons: [
      { texte: 'Déverrouiller', valeur: 'ok', classe: 'principal' },
      { texte: 'Annuler', valeur: 'non', annuler: true },
    ],
  });
  return valeur === 'ok' && champs.mdp ? champs.mdp : null;
}

export function notifier(message, type = 'info', duree = 4000) {
  let zone = document.getElementById('notifications');
  if (!zone) {
    zone = document.createElement('div');
    zone.id = 'notifications';
    zone.className = 'notifications';
    zone.setAttribute('aria-live', 'polite');
    document.body.append(zone);
  }
  const note = document.createElement('div');
  note.className = `notification ${type}`;
  note.setAttribute('role', type === 'erreur' ? 'alert' : 'status');
  note.textContent = message;
  zone.append(note);
  setTimeout(() => note.remove(), duree);
}
