import type { Battle } from './battle';

const key = 'austerbitz.endless.best.1';
export function personalBest() {
  try {
    const score = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (
      score &&
      Number.isSafeInteger(score.wave) &&
      score.wave > 0 &&
      Number.isSafeInteger(score.kills) &&
      score.kills >= 0
    )
      return { wave: score.wave as number, kills: score.kills as number };
  } catch {
    /* Play is still available without browser storage. */
  }
}
export function keepScore(b: Battle) {
  if (!b.c.route?.survival || !b.wave) return;
  const best = personalBest();
  const { wave, kills } = b;
  if (best && (best.wave > wave || (best.wave === wave && best.kills >= kills))) return;
  try {
    localStorage.setItem(key, JSON.stringify({ wave, kills }));
  } catch {
    /* Local scores are optional. */
  }
}
export const timeHeld = (t: number) =>
  Math.floor(t / 60) + 'm ' + String(Math.floor(t) % 60).padStart(2, '0') + 's';
export function bestLabel() {
  const score = personalBest();
  return score
    ? 'Best · Wave ' + score.wave + ' · ' + score.kills.toLocaleString('en') + ' kills'
    : '6,144 veterans · Unlimited waves';
}
