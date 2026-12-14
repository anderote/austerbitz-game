import faces from './lettering.json';

// One grid for the HUD, canvas and paper prints. It is included with each
// independent document, including a map downloaded straight from a save.
function face(weight: string, data: string) {
  return (
    '@font-face{font-family:Marche;font-style:normal;font-weight:' +
    weight +
    ';font-display:swap;src:url(data:font/woff2;base64,' +
    data +
    ') format("woff2")}'
  );
}
export const lettering = face('100 500', faces.regular) + face('600 900', faces.bold);

export async function loadLetters() {
  const sheet = document.createElement('style');
  sheet.textContent = lettering;
  document.head.append(sheet);
  // A canvas keeps its first rendering. Load both weights before drawing
  // titles, place names, surveyed ground or the first frame of a battle.
  if (document.fonts) {
    await Promise.allSettled(['400', '700'].map((w) => document.fonts.load(w + ' 16px Marche')));
  }
}
