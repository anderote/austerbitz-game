import type { Campaign } from './regiment';
import { type Requiem, isolation, isolationCost, curseCount } from './blight';
import { phase } from './road';
import { companyPortrait } from './insignia';
import { standing } from './baggage';
import { safe } from './state';
import { button } from './hud';
import { ranks } from './world';
import { medals } from './distinctions';

export function purgeButton(c: Campaign) {
  const n = curseCount(c),
    supplies = c.baggage?.supplies ?? 0;
  return !n
    ? ''
    : button(
        'purge',
        'medic',
        'Clear ' + Math.min(n, supplies * 8) + ' · ' + Math.min(supplies, Math.ceil(n / 8)) + ' supplies',
        'Treat up to eight fever cases per supply, most experienced first.',
        'primary',
        !supplies || !standing(c, 'ward'),
      );
}
export function quarantine(c: Campaign, chest: string) {
  if (!c.route || !c.baggage || phase(c) < 3) return '';
  const n = curseCount(c),
    cost = isolationCost(c),
    rank = c.baggage.isolation ?? 0;
  const damaged = !standing(c, 'ward');
  return (
    '<div class="camp-item"><canvas aria-hidden="true" data-project="ward"></canvas><div><strong>Isolation tents · ' +
    rank +
    '/3</strong><p>Each rank clears five fever cases at dawn. Lower risk, 12 s longer before a shade appears and 3 s less in care.</p></div>' +
    button(
      'isolate',
      '',
      damaged ? 'Repair' : cost ? chest + cost : 'Max',
      'Add isolation tents to the hospital',
      'camp-buy',
      damaged || !cost || cost > c.baggage.supplies,
    ) +
    '</div>' +
    (n
      ? '<div class="camp-row"><span>Black fever · ' + n + ' in isolation</span>' + purgeButton(c) + '</div>'
      : '')
  );
}
export function quarantineLine(c: Campaign) {
  const n = curseCount(c);
  if (!n) return '';
  return (
    '<h4>Black fever · ' +
    n +
    ' isolated</h4><p class="caption">A fever case needs three days of rest or special treatment. Isolation tents clear ' +
    isolation(c) * 5 +
    ' cases at dawn. Ordinary beds go to the other wounded.</p>' +
    purgeButton(c)
  );
}
export function requiem(c: Campaign, r?: Requiem) {
  if (!r) return '';
  const who = new Set(r.named),
    peace = new Set(r.quieted);
  const men = c.roster
    .filter((m) => who.has(m.id))
    .sort((a, b) => (b.personal?.medals?.length ?? 0) - (a.personal?.medals?.length ?? 0) || b.xp - a.xp);
  return (
    '<details class="citation"><summary>Among the risen · ' +
    men.length +
    ' from the regiment · ' +
    r.sealed +
    ' sites sealed</summary>' +
    '<p>' +
    (r.riders ? r.riders + ' riders · ' : '') +
    r.flags +
    ' standards fallen · ' +
    r.lastShots +
    ' last shots · ' +
    r.awoken +
    ' from local graves and villages</p>' +
    (r.sleepers || r.strays || r.ceasefire ?
      '<p>' + [r.sleepers ? r.sleepers + ' rose among the fallen' : '',
        r.strays ? r.strays + ' drawn to the guns' : '',
        r.ceasefire ? 'Temporary truce agreed' : ''].filter(Boolean).join(' · ') + '</p>' : '') +
    '<p>Black fever · ' +
    r.blighted +
    ' cases · ' +
    r.cleansed +
    ' admitted · ' +
    r.shades +
    ' shades</p>' +
    men
      .slice(0, 12)
      .map(
        (m) =>
          '<div><img alt="" class="likeness" src="' +
          companyPortrait(c, m.company, m) +
          '"><span><b>' +
          safe(m.name) +
          '</b> · ' +
          ranks[m.company] +
          (m.fallen
            ? ' · Fell day ' + m.fallen + ' · ' + (peace.has(m.id) ? 'Laid to rest' : 'Lost in the dark')
            : ' · Rescued from the risen') +
          (m.personal?.medals?.length
            ? '<br>' + m.personal.medals.map((k) => medals[k][0]).join(' · ')
            : '') +
          '</span></div>',
      )
      .join('') +
    (men.length > 12
      ? '<p>Also returned · ' +
        men
          .slice(12)
          .map((m) => safe(m.name))
          .join(', ') +
        '</p>'
      : '') +
    '</details>'
  );
}
