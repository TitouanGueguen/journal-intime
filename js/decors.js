// decors.js — Icônes et stickers décoratifs (dessins SVG originaux)

const svg = (contenu, taille = 24) =>
  `<svg viewBox="0 0 24 24" width="${taille}" height="${taille}" aria-hidden="true" focusable="false">${contenu}</svg>`;

const COEUR = 'M12 20.5s-7.2-4.4-9.2-8.9C1.3 8.3 3.3 4.8 6.6 4.8c2 0 3.6 1.1 5.4 3 1.8-1.9 3.4-3 5.4-3 3.3 0 5.3 3.5 3.8 6.8-2 4.5-9.2 8.9-9.2 8.9z';

export const ICONES = {
  coeur: svg(`<path d="${COEUR}" fill="#E8789F"/>`),
  coeurBrise: svg(
    `<path d="${COEUR}" fill="#D9576F"/><path d="M12 7.8l-1.6 3.2 2.6 2-2.1 3.6" fill="none" stroke="#FFF8F2" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
};

export const ICONE_CADENAS = svg(
  '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="15.5" r="1.6" fill="#FFF8F2"/>',
);

const STICKERS = [
  (c) => svg(`<path d="${COEUR}" fill="${c}"/>`, 34),
  (c) => svg(`<polygon points="12,2.5 14.8,8.7 21.5,9.4 16.4,13.9 17.9,20.6 12,17.1 6.1,20.6 7.6,13.9 2.5,9.4 9.2,8.7" fill="${c}"/>`, 32),
  (c) =>
    svg(
      `<g fill="${c}"><circle cx="12" cy="6.5" r="4"/><circle cx="17.2" cy="10.3" r="4"/><circle cx="15.2" cy="16.4" r="4"/><circle cx="8.8" cy="16.4" r="4"/><circle cx="6.8" cy="10.3" r="4"/></g><circle cx="12" cy="12" r="3" fill="#FFE08A"/>`,
      34,
    ),
  (c) =>
    svg(
      `<g fill="${c}"><ellipse cx="7.5" cy="8.5" rx="5" ry="4.5"/><ellipse cx="16.5" cy="8.5" rx="5" ry="4.5"/><ellipse cx="8.5" cy="16" rx="3.8" ry="3.4"/><ellipse cx="15.5" cy="16" rx="3.8" ry="3.4"/></g><rect x="11.2" y="5" width="1.6" height="15" rx="0.8" fill="#5A2A43"/>`,
      34,
    ),
];

const COULEURS = ['#F7A8C4', '#E8789F', '#C9B6F2', '#A8DCEB', '#F9C98A', '#B8E6C9'];

// Emplacements dans les marges, hors de la zone de texte
const EMPLACEMENTS = [
  'top:10px;right:18px',
  'bottom:6px;left:20px',
  'bottom:6px;right:20px',
  'top:44%;left:6px',
];

/** Générateur pseudo-aléatoire déterministe : chaque page garde toujours les mêmes décors. */
function hasard(graine) {
  let a = graine * 2654435761 + 1013904223;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function stickersPour(indexPage) {
  const r = hasard(indexPage + 7);
  const places = [...EMPLACEMENTS].sort(() => r() - 0.5).slice(0, 2);
  return places
    .map((place) => {
      const dessin = STICKERS[Math.floor(r() * STICKERS.length)];
      const couleur = COULEURS[Math.floor(r() * COULEURS.length)];
      const angle = Math.round(r() * 40 - 20);
      return `<span class="sticker" style="${place};transform:rotate(${angle}deg)">${dessin(couleur)}</span>`;
    })
    .join('');
}

export function washiPour(indexPage) {
  const r = hasard(indexPage + 101);
  const motifs = ['washi-rayures', 'washi-pois', 'washi-uni'];
  const motif = motifs[Math.floor(r() * motifs.length)];
  const angle = (r() * 8 - 4).toFixed(1);
  const gauche = Math.round(30 + r() * 30);
  return `<span class="washi ${motif}" aria-hidden="true" style="left:${gauche}%;transform:translateX(-50%) rotate(${angle}deg)"></span>`;
}

export const DECOR_COUVERTURE = `<div class="couverture-coeurs" aria-hidden="true">${STICKERS[0]('#FFD1E0')}${STICKERS[1]('#FFE08A')}${STICKERS[0]('#FFF8F2')}</div>`;
