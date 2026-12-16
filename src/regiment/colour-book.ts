import { fieldRole } from './colour-party';
import {
  honours,
  nextHonour,
  pennantEffect,
  pennantOrder,
  pennants,
  pennantTitle,
  type Pennant,
} from './colours';
import { colours, arms, available, type Campaign } from './regiment';
import { cardOrder, corps } from './units';
import { standards, type Standard, crests } from './quartermaster';
import { icon } from './insignia';
import { button } from './hud';
import { ranks } from './world';
import { safe, type Session } from './state';
import './colour-book.css';

const ink = (value: number) => '#' + value.toString(16).padStart(6, '0');
function eagleButton(c: Campaign, rank: number) {
  const blue = colours[c.livery].flag;
  const colour = ink(colours[c.livery].trim);
  const tabs = Array.from(
    { length: rank },
    (_, i) =>
      '<path transform="translate(' +
      (4 + 5 * i) +
      ' 26)" fill="' +
      (i % 2 ? '#ac3227' : blue) +
      '" stroke="#ffce59" stroke-width=".7" d="M0 0h3v6L1.5 5 0 6Z"/>',
  ).join('');
  const pixels = crests.eagle
    .map((line, y) =>
      [...line]
        .map((v, x) =>
          v === '#' ? '<path fill="#a56216" d="M' + (x + 13) + ' ' + (11 + y) + 'h1v1h-1z"/>' : '',
        )
        .join(''),
    )
    .join('');
  return `<svg viewBox="0 0 39 33" shape-rendering="crispEdges" aria-label="Regimental colours" role="img">
 <path fill="#542810" d="M2 3h1v29H2z"/><path d="M0 1h2V0h1v1h2v1H4v1H1V2H0z" fill="#ffcb47" stroke="#774322" stroke-width=".45"/>
 <path fill="${blue}" d="M3 5h10v21H3z"/><path fill="#fff1cb" d="M13 5h10v21H13z"/><path fill="#ab2f1f" d="M23 5h10v21H23z"/>
 <path fill="none" stroke="${rank ? '#efb73d' : '#4a3429'}" stroke-width="${rank === 6 ? 1.8 : 0.85}" d="M3 5h30v21H3z"/>
 ${pixels}${tabs}
 ${rank >= 2 ? '<path fill="none" stroke="' + colour + '" d="M3 4Q18 12 33 4"/>' : ''}
 ${rank >= 3 ? '<path fill="#eda733" d="M6 8h3v2H6zM27 8h3v2h-3zM6 21h3v2H6zM27 21h3v2h-3z"/>' : ''}
 ${rank >= 4 ? '<circle cx="17.5" cy="15.5" r="6.9" fill="none" stroke="#ce8f21" stroke-dasharray="1.72 .64"/>' : ''}
 ${rank >= 5 ? '<path fill="#db9b31" d="M17 21h2v4h-2zM16 22h4v2h-4z"/>' : ''}
 ${rank === 6 ? '<path d="M4 5h28v21H4z" fill="none" stroke="#ffe799" stroke-dasharray="1.5 1.5"/>' : ''}</svg>`;
}
export function regimentalColours(c: Campaign) {
  const { level, wins, next, eligible } = nextHonour(c);
  const goal = next ? next.wins + ' victories · ' + next.cost + ' renown' : 'Highest honour';
  return `<section class="honour-guard">${eagleButton(c, level)}
 <div><strong>${honours[level].name}</strong><p>${level ? '+' + level + ' starting morale · +' + level * 2 + ' points to rally chance' : 'Each honour adds 1 starting morale and 2 points to rally chance'} for companies with a bearer.</p>
 <div class="honour-steps">${honours
   .slice(1)
   .map(
     (a, i) =>
       '<span class="' +
       (i < level ? 'owned' : '') +
       '" data-tip="' +
       a.name +
       ' · ' +
       a.wins +
       ' victories · ' +
       a.cost +
       ' renown">' +
       icon('award') +
       '</span>',
   )
   .join('')}</div></div>
 <div>${button('decorate', 'award', next ? 'Add ' + next.name.toLowerCase() : 'Decorated', goal, 'primary', !eligible)}
 <small>${next ? Math.min(wins, next.wins) + '/' + next.wins + ' wins · ' + c.glory + '/' + next.cost + ' renown' : goal}</small></div></section>`;
}
const groups = ['Army', 'Infantry', 'Cavalry', 'Artillery'] as const;
export function silkTargets(g: Session) {
  return cardOrder(g.c.companies).filter(
    (i) => g.silkScope === 'Army' || corps(g.c.companies[i].arm) === g.silkScope,
  );
}
function pennant(k: Pennant, main: string, accent: string) {
  const inks =
    k === 'national'
      ? ['#25479b', '#fff7d7', '#b9321a']
      : k === 'company'
        ? [main, '#ffc64f', main]
        : ['#fff0be', accent, '#fff0be'];
  return `<svg class="small-silk" viewBox="0 0 21 14" aria-hidden="true" shape-rendering="crispEdges"><path d="M1 1h6v12H1z" fill="${inks[0]}"/><path d="M7 1h6v12H7z" fill="${inks[1]}"/><path d="M13 1h7l-3 6 3 6h-7z" fill="${inks[2]}"/><path d="M1 1h19l-3 6 3 6H1Z" fill="none" stroke="#603920"/></svg>`;
}
export function companyColours(g: Session, crest: (k: Standard) => string) {
  const c = g.c,
    ids = silkTargets(g);
  const piece = (who: number[], k: Pennant, whole = false) => {
    const q = pennantOrder(c, who, k),
      co = c.companies[who[0]];
    const selected = !q.ids.length;
    const art = whole
      ? '<b>' + pennantTitle(k) + '</b>'
      : pennant(
          k,
          colours[c.livery].flag,
          ink(co.arm === 'light' ? 0x388033 : co.arm === 'hussar' ? 0xc5992a : colours[c.livery].trim),
        );
    const hint =
      whole && k === 'arm'
        ? 'Infantry take 6% less damage. Cavalry deal 8% more melee damage. Artillery cycle is 6% shorter.'
        : pennantEffect(co, k);
    return button(
      'pennant:' + (whole ? 'all' : who[0]) + '-' + k,
      '',
      art +
        '<small>' +
        (selected
          ? 'Raised'
          : (q.cost ? icon('coin') + q.cost : 'Raise') + (whole ? ' ×' + q.ids.length : '')) +
        '</small>',
      pennantTitle(k, whole ? undefined : co) + ' · ' + hint + (selected ? '' : ' · ' + q.cost + ' crowns'),
      selected ? 'flying' : '',
      !q.ready,
    );
  };
  const scopes = groups
    .map((v) => button('silk-scope:' + v, '', v, '', v === g.silkScope ? 'primary' : ''))
    .join('');
  const rows = ids
    .map((i) => {
      const co = c.companies[i],
        fit = g.fighting
          ? g.b.squads[i].men.some((p) => p.hp > 0 && fieldRole(p) === 'bearer')
          : available(c, i).some((m) => m.role === 'bearer');
      return (
        '<div class="colour-line"><button class="colour-owner" data-action="company-colour:' +
        i +
        '"><b>' +
        ranks[i] +
        ' · ' +
        safe(co.name) +
        '</b><small>' +
        (fit ? arms[co.arm].name : 'Bearer absent') +
        '</small></button>' +
        button(
          'company-colour:' + i,
          '',
          crest(co.standard) + '<small>' + standards[co.standard].name + '</small>',
          standards[co.standard].desc,
          'main-silk',
        ) +
        pennants.map((k) => piece([i], k)).join('') +
        '</div>'
      );
    })
    .join('');
  return (
    '<p class="colour-help">' +
    icon('flag') +
    'The main banner shares its bonus nearby. One extra pennant benefits its own company while the bearer serves. Buy once and switch freely.</p><nav class="silk-tabs">' +
    scopes +
    '</nav>' +
    (ids.length
      ? '<div class="colour-list"><div class="colour-line colour-head"><span>' +
        icon('coin') +
        ' ' +
        c.stores +
        ' crowns</span>' +
        (g.silkScope === 'Army'
          ? '<span>Main banner</span>'
          : button('company-colour:all', '', 'Main banner', 'Change banners for a whole arm')) +
        pennants.map((k) => piece(ids, k, true)).join('') +
        '</div>' +
        rows +
        '</div>'
      : '<p>No companies of this arm.</p>')
  );
}
