// decors.js — Icônes, fleurs et stickers décoratifs (dessins SVG originaux)

const svg = (contenu, taille = 24, vue = '0 0 24 24') =>
  `<svg viewBox="${vue}" width="${taille}" height="${taille}" aria-hidden="true" focusable="false">${contenu}</svg>`;

export const COEUR = 'M12 20.5s-7.2-4.4-9.2-8.9C1.3 8.3 3.3 4.8 6.6 4.8c2 0 3.6 1.1 5.4 3 1.8-1.9 3.4-3 5.4-3 3.3 0 5.3 3.5 3.8 6.8-2 4.5-9.2 8.9-9.2 8.9z';

export const ICONES = {
  coeur: svg(`<path d="${COEUR}" fill="#D98FAB"/>`),
  coeurBrise: svg(
    `<path d="${COEUR}" fill="#C97585"/><path d="M12 7.8l-1.6 3.2 2.6 2-2.1 3.6" fill="none" stroke="#FFFBF7" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ),
};

export const ICONE_CADENAS = svg(
  '<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="15.5" r="1.6" fill="#FFFBF7"/>',
);

// ---------- Fleurs ----------

/** Fleur à 5 pétales ronds. */
const fleurRonde = (c, coeur = '#F5D98B') =>
  `<g fill="${c}"><circle cx="12" cy="6.5" r="4"/><circle cx="17.2" cy="10.3" r="4"/><circle cx="15.2" cy="16.4" r="4"/><circle cx="8.8" cy="16.4" r="4"/><circle cx="6.8" cy="10.3" r="4"/></g><circle cx="12" cy="12" r="3" fill="${coeur}"/>`;

/** Marguerite : pétales fins blancs autour d'un cœur jaune. */
const marguerite = (c) => {
  const petales = Array.from({ length: 10 }, (_, i) => `<ellipse cx="12" cy="5.2" rx="1.9" ry="4.4" transform="rotate(${i * 36} 12 12)"/>`).join('');
  return `<g fill="#FFFBF7" stroke="${c}" stroke-width="0.6">${petales}</g><circle cx="12" cy="12" r="3.2" fill="#F2C96B"/>`;
};

/** Tulipe avec tige et feuille. */
const tulipe = (c) =>
  `<path d="M12 13v9" stroke="#9CC5A1" stroke-width="1.5" fill="none"/><path d="M12 19c-3-0.5-4.5-2.5-5-5 2.6 0.2 4.3 1.6 5 5z" fill="#9CC5A1"/><path d="M6.5 4.5l2.8 2.3L12 3l2.7 3.8 2.8-2.3V10a5.5 5.5 0 0 1-11 0z" fill="${c}"/>`;

/** Petite rose en spirale. */
const rose = (c) =>
  `<circle cx="12" cy="12" r="8" fill="${c}"/><path d="M12 7.5a4.5 4.5 0 1 1-4.3 5.8M12 9.8a2.2 2.2 0 1 1-2 3" fill="none" stroke="#FFFBF7" stroke-width="1.2" stroke-linecap="round" opacity="0.8"/><path d="M5 17c-1.8 1.4-2.4 3-2 4.5 1.7 0 3.3-1 4.4-2.6z" fill="#9CC5A1"/>`;

/** Brin de feuilles avec petites baies. */
const brin = () =>
  `<path d="M4 21C9 15 13 10 20 3" stroke="#9CC5A1" stroke-width="1.3" fill="none"/><g fill="#B9D8BB"><ellipse cx="8.5" cy="14" rx="1.6" ry="3.2" transform="rotate(-50 8.5 14)"/><ellipse cx="11" cy="15.5" rx="1.6" ry="3.2" transform="rotate(40 11 15.5)"/><ellipse cx="12.5" cy="9.5" rx="1.6" ry="3.2" transform="rotate(-50 12.5 9.5)"/><ellipse cx="15" cy="11" rx="1.6" ry="3.2" transform="rotate(40 15 11)"/></g><g fill="#E8B4C6"><circle cx="17.5" cy="5" r="1.4"/><circle cx="19.5" cy="7.2" r="1.2"/></g>`;

const FLEURS = [
  (c) => svg(fleurRonde(c), 34),
  (c) => svg(marguerite(c), 36),
  (c) => svg(tulipe(c), 34),
  (c) => svg(rose(c), 32),
  () => svg(brin(), 36),
];

const AUTRES = [
  (c) => svg(`<path d="${COEUR}" fill="${c}"/>`, 28),
  (c) =>
    svg(
      `<g fill="${c}"><ellipse cx="7.5" cy="8.5" rx="5" ry="4.5"/><ellipse cx="16.5" cy="8.5" rx="5" ry="4.5"/><ellipse cx="8.5" cy="16" rx="3.8" ry="3.4"/><ellipse cx="15.5" cy="16" rx="3.8" ry="3.4"/></g><rect x="11.2" y="5" width="1.6" height="15" rx="0.8" fill="#7A5566"/>`,
      30,
    ),
];

// Teintes douces (rose poudré, lilas, pêche, sauge, bleu brume)
const COULEURS = ['#F2BFD0', '#E6A9BE', '#D6C6EC', '#F6D2B8', '#C9DFF0', '#F7DDE6'];

// Emplacements dans les marges, hors de la zone de texte
const EMPLACEMENTS = [
  'top:12px;right:18px',
  'bottom:6px;right:20px',
  'top:64px;left:8px',
  'top:42%;left:8px',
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

const choisir = (r, liste) => liste[Math.floor(r() * liste.length)];

/** Guirlande fleurie verticale dans la marge gauche, en bas de page. */
function guirlande(r) {
  const tiges = '<path d="M20 160C12 130 28 105 18 80S22 30 16 4" stroke="#A9CDAE" stroke-width="1.6" fill="none"/>';
  const feuilles = [
    [14, 140, -40], [24, 118, 35], [13, 96, -35], [24, 62, 40], [12, 42, -40], [21, 20, 30],
  ]
    .map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="6.5" fill="#C3DEC5" transform="rotate(${a} ${x} ${y})"/>`)
    .join('');
  const fleurs = [[19, 128], [16, 74], [20, 30]]
    .map(([x, y]) => `<g transform="translate(${x - 9} ${y - 9}) scale(0.75)">${fleurRonde(choisir(r, COULEURS), '#F5D98B')}</g>`)
    .join('');
  return `<span class="guirlande" aria-hidden="true"><svg viewBox="0 0 40 164" width="40" height="164" focusable="false">${tiges}${feuilles}${fleurs}</svg></span>`;
}

export function stickersPour(indexPage) {
  const r = hasard(indexPage + 7);
  const places = [...EMPLACEMENTS].sort(() => r() - 0.5).slice(0, 2);
  const stickers = places
    .map((place) => {
      const dessin = r() < 0.8 ? choisir(r, FLEURS) : choisir(r, AUTRES);
      const angle = Math.round(r() * 36 - 18);
      return `<span class="sticker" style="${place};transform:rotate(${angle}deg)">${dessin(choisir(r, COULEURS))}</span>`;
    })
    .join('');
  return stickers + guirlande(r);
}

export function washiPour(indexPage) {
  const r = hasard(indexPage + 101);
  const motif = choisir(r, ['washi-rayures', 'washi-pois', 'washi-fleurs', 'washi-uni']);
  const angle = (r() * 8 - 4).toFixed(1);
  const gauche = Math.round(30 + r() * 30);
  return `<span class="washi ${motif}" aria-hidden="true" style="left:${gauche}%;transform:translateX(-50%) rotate(${angle}deg)"></span>`;
}

/** Bouquet central et fleurs dans les coins de la couverture. */
export const DECOR_COUVERTURE = `
  <div class="couverture-bouquet" aria-hidden="true">
    ${svg(brin(), 40)}${svg(rose('#F7DDE6'), 46)}${svg(marguerite('#F2BFD0'), 54)}${svg(fleurRonde('#FFFBF7'), 46)}${svg(tulipe('#F6D2B8'), 40)}
  </div>`;

export const COINS_COUVERTURE = ['haut-gauche', 'haut-droite', 'bas-gauche', 'bas-droite']
  .map(
    (coin) =>
      `<span class="coin-fleuri ${coin}" aria-hidden="true">${svg(fleurRonde('#FFFBF7', '#F2C96B'), 30)}${svg(brin(), 26)}${svg(fleurRonde('#F7DDE6', '#F2C96B'), 22)}</span>`,
  )
  .join('');
