# Journal intime

Livre en ligne au style journal intime, lisible page par page, hébergé sur Vercel à partir de ce dépôt.
Un mode édition protégé par mot de passe permet d'ajouter chapitres, paragraphes et blocs (texte, case gain, case perte)
directement depuis le site.

## Lecture

- Couverture → **Ouvrir le journal** → sommaire → chapitres.
- Pages suivante / précédente : flèches à l'écran, flèches du clavier, balayage sur mobile.
- Changer de chapitre : menu en haut, ou marque-pages colorés sur le bord du livre.
- Double page sur grand écran (≥ 1024 px), page simple sur mobile.
- L'adresse suit la lecture (`#/chapitre/2/page/3`) et la dernière page lue est proposée sur la couverture.

## Mode édition

### Première configuration (une seule fois)

1. Créer un jeton GitHub *fine-grained* limité au dépôt `journal-intime`, permission **Contents : Read and write**.
2. Ouvrir `https://<adresse-du-site>/setup.html`, coller le jeton, choisir un mot de passe (12 caractères minimum).
3. La page chiffre le jeton avec le mot de passe et enregistre `data/config.json` dans le dépôt.
4. Attendre 1 à 2 minutes le redéploiement.

Le jeton n'est jamais enregistré en clair : il est chiffré en AES-GCM avec une clé dérivée du mot de passe
(PBKDF2-SHA256, 250 000 itérations). Sans le mot de passe, impossible d'écrire dans le dépôt.

Pour **changer de mot de passe** ou **renouveler le jeton** expiré : refaire la page `setup.html`.

### Utilisation

- Cliquer sur le petit cadenas en bas à droite (ou **Ctrl + Maj + E**) et saisir le mot de passe.
- Le panneau de gauche permet de modifier le livre, ajouter / renommer / déplacer / supprimer chapitres,
  paragraphes (titre + sous-titre) et blocs. Le livre se met à jour en direct à droite.
- Mise en forme du texte : `**gras**`, `*italique*`, `__souligné__`, retour à la ligne.
- Les modifications sont gardées en brouillon dans le navigateur tant qu'elles ne sont pas publiées.
- **Publier** crée un commit sur `data/livre.json` ; le site public est à jour en 1 à 2 minutes.
- **Exporter / Importer** : sauvegarde manuelle du livre en JSON.

## Arborescence

```
/
├─ index.html          Site public (lecteur + mode édition)
├─ setup.html          Configuration du mot de passe et du jeton chiffré
├─ css/
│  ├─ journal.css      Charte graphique du journal
│  └─ editeur.css      Mode édition, fenêtres, page de configuration
├─ js/
│  ├─ app.js           Point d'entrée
│  ├─ lecteur.js       Couverture, sommaire, affichage et navigation
│  ├─ pagination.js    Découpage automatique en pages
│  ├─ editeur.js       Mode édition
│  ├─ github.js        Lecture / écriture via l'API GitHub
│  ├─ crypto.js        Chiffrement du jeton (Web Crypto)
│  ├─ modele.js        Validation et normalisation du livre
│  ├─ format.js        Échappement HTML et mise en forme du texte
│  ├─ decors.js        Icônes et stickers SVG
│  ├─ modale.js        Fenêtres et notifications
│  └─ setup.js         Logique de setup.html
├─ data/
│  ├─ livre.json       Contenu du livre
│  └─ config.json      Configuration (dépôt, jeton chiffré)
└─ assets/             polices/, stickers/, images/
```

## Développement local

Aucun outil de build : servir le dossier avec n'importe quel serveur statique, par exemple
`python3 -m http.server 8000`, puis ouvrir `http://localhost:8000`.

## Format de `data/livre.json`

```json
{
  "titre": "Mon journal",
  "sousTitre": "",
  "auteur": "",
  "couverture": "",
  "chapitres": [
    {
      "id": "ch1",
      "nom": "La rentrée",
      "paragraphes": [
        {
          "id": "p1",
          "titre": "Lundi matin",
          "sousTitre": "Le jour où tout a commencé",
          "blocs": [
            { "type": "texte", "contenu": "Cher journal..." },
            { "type": "gain", "libelle": "Nouvelle amie", "valeur": "+1" },
            { "type": "perte", "libelle": "Trousse oubliée", "valeur": "-1" }
          ]
        }
      ]
    }
  ]
}
```
