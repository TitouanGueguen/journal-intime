// format.js — Échappement HTML et mise en forme simple du texte

const ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Échappe un texte pour l'insérer sans risque dans du HTML. */
export function echapper(texte) {
  return String(texte ?? '').replace(/[&<>"']/g, (c) => ENTITES[c]);
}

/**
 * Mise en forme légère :
 *   **gras**   *italique*   __souligné__   retour à la ligne
 */
export function formater(texte) {
  return echapper(texte)
    .replace(/\*\*(.+?)\*\*/gs, '<strong>$1</strong>')
    .replace(/__(.+?)__/gs, '<u>$1</u>')
    .replace(/\*(.+?)\*/gs, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

/** Vrai si les marqueurs de mise en forme sont tous refermés (pour couper un texte proprement). */
export function marqueursEquilibres(texte) {
  const doubles = (texte.match(/\*\*/g) || []).length;
  const soulignes = (texte.match(/__/g) || []).length;
  const simples = texte.replace(/\*\*/g, '').split('*').length - 1;
  return doubles % 2 === 0 && soulignes % 2 === 0 && simples % 2 === 0;
}
