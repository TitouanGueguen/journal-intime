# Journal intime

Livre en ligne au style journal intime, lisible page par page et hébergé sur GitHub Pages.
Un mode édition protégé par mot de passe permet d'ajouter chapitres, paragraphes et blocs (texte, gain, perte).

## Arborescence

```
/
├─ index.html          Site public (lecteur + mode édition)
├─ setup.html          Configuration du jeton chiffré pour le mode édition
├─ css/
│  ├─ journal.css      Charte graphique du journal
│  └─ editeur.css      Styles du mode édition
├─ js/
│  ├─ app.js           Point d'entrée
│  ├─ lecteur.js       Affichage et navigation
│  ├─ pagination.js    Découpage en pages
│  ├─ editeur.js       Mode édition
│  ├─ github.js        Lecture / écriture via l'API GitHub
│  └─ crypto.js        Chiffrement du jeton
├─ data/
│  ├─ livre.json       Contenu du livre
│  └─ config.json      Configuration (jeton chiffré, dépôt)
└─ assets/
   ├─ polices/
   ├─ stickers/
   └─ images/
```

## État

Architecture en place, développement à venir.
