import type { Campaign } from './regiment';
import { safe } from './escape';
import { gunName } from './gun-park';
import { ranks } from './world';
import { aidFor, baggageOf, forcedMarch, valueOfPiece, type Disposal } from './field-prizes';
import type { Battle } from './battle';

export function prizeBook(c: Campaign) {
  const r = c.history.at(-1);
  if (!r || c.status !== 'dawn' || !r.won || c.route?.replay || c.route?.custom) return '';
  const warning = r.orders?.lostCrossing
    ? '<p class="blood">Crossing left open. The enemy can send its first reserve five seconds earlier at the next battle.</p>'
    : '';
  if (!r.prizes?.length) return warning;
  const hospital = aidFor(c) === 'ward';
  const items = r.prizes
    .map((q, i) => {
      const man = c.roster.find((m) => m.id === q.man);
      const choice = (k: Disposal, text: string) =>
        '<button data-action="ordnance:' +
        i +
        ':' +
        k +
        '" aria-pressed="' +
        (q.order === k) +
        '">' +
        text +
        '</button>';
      return (
        '<div><span><strong>' +
        gunName(q.arm) +
        '</strong><small>' +
        ranks[q.company] +
        ' · ' +
        safe(man?.name) +
        '</small></span>' +
        choice('keep', 'Keep') +
        choice('sell', 'Sell · ' + valueOfPiece[q.arm]) +
        choice(aidFor(c), hospital ? 'Hospital' : 'Call reserve') +
        '</div>'
      );
    })
    .join('');
  return (
    warning +
    '<section class="ordnance-book"><strong>Captured guns</strong><p>Choose before departure. Kept guns travel with the infantry. Sale proceeds arrive in camp.</p>' +
    items +
    '<p>' +
    (hospital
      ? 'Send a gun team to protect eight patients on the march and add eight places at the next morning rounds.'
      : 'Lend one gun to the corps for 36 allied infantry. They enter by a flank road 24 seconds into the next battle.') +
    '</p></section>'
  );
}
export function carriedGuns(b: Battle) {
  const p = baggageOf(b),
    n = p.filter((q) => q.order === 'keep').length;
  const details = [
    forcedMarch(b.c) ? 'Crossing lost · Enemy reserves can arrive 5 s earlier' : '',
    n ? n + ' captured ' + (n === 1 ? 'gun' : 'guns') + ' with the infantry' : '',
    p.some((q) => q.order === 'lend') ? 'Corps reserve · Flank road at 24 s' : '',
  ].filter(Boolean);
  return details.length ? '<div class="brief-tactic">' + details.join(' · ') + '</div>' : '';
}
