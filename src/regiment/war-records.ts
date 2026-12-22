import type { Campaign, Soldier } from './regiment';
import { jobs } from './regiment';
import type { Session } from './state';
import { foughtAt, type Mention } from './companions';
import type { Citation } from './distinctions';
import { safe } from './escape';
import { companyPortrait } from './insignia';
import { country, landmarks } from './geography';
import { openingRoll, rollSearch, searchKey } from './opening-roll';
import { arena, brook, crossings, fieldIndex, fork, maps, ranks, river, road, signalHills } from './world';
import './war-records.css';

const name = (c: Campaign, n: number) => safe(maps[fieldIndex(c, n)]?.name ?? 'Day ' + n);
const list = (c: Campaign, m: Soldier) =>
  '<button class="war-link" data-action="person:' +
  m.id +
  '"><img src="' +
  companyPortrait(c, m.company, m) +
  '" alt=""><b>' +
  safe(m.name) +
  '</b></button>';
const plural = (n: number, s: string) => n + ' ' + s + (n === 1 ? '' : 's');
const when = (n: number) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');

// Small pen sketch drawn directly from the same bridges, buildings, heights
// and roads the company passed on its way to the objective.
export function fieldSketch(map: number) {
  const area = arena(map),
    W = 154,
    H = 92;
  const x = (a: number) => Math.round((W * (a - area.left)) / (area.right - area.left));
  const z = (b: number) => Math.round((H * (b - area.front)) / (area.rear - area.front));
  const points = (fn: (i: number) => string) => Array.from({ length: 45 }, (_, i) => fn(i / 44)).join(' ');
  const roads = [-1, 1, 0].map((side) => {
    const ps = points((t) => {
      const a = area.front + (area.rear - area.front) * t;
      return x(side ? fork(a, map, side) : road(a, map)) + ',' + z(a);
    });
    return (
      '<polyline points="' +
      ps +
      '" fill="none" stroke="#955932" stroke-width="' +
      (side ? 0.8 : 1.45) +
      '"/>'
    );
  });
  const water = river(map)
    ? '<polyline points="' +
      points((t) => {
        const a = area.left + (area.right - area.left) * t;
        return x(a) + ',' + z(brook(a, map));
      }) +
      '" fill="none" stroke="#60838a" stroke-width="3"/>' +
      crossings[map]
        .map(
          (a) =>
            '<path d="M' + x(a) + ' ' + (z(brook(a, map)) - 3) + 'v6" stroke="#382d27" stroke-width="2"/>',
        )
        .join('')
    : '';
  const hills = (signalHills[map] ?? []).map(
    (p) =>
      '<g transform="translate(' +
      x(p.x) +
      ' ' +
      z(p.z) +
      ')" stroke="#9a8156" stroke-width=".6" fill="none"><ellipse rx="8" ry="4"/><ellipse rx="5" ry="2.5"/><ellipse rx="2.4" ry="1.2"/></g>',
  );
  const buildings = landmarks(map).map((p) =>
    p.kind === 'grove'
      ? '<ellipse fill="#778050" opacity=".54" cx="' +
        x(p.x) +
        '" cy="' +
        z(p.z) +
        '" rx="' +
        Math.max(1, p.w * 0.5) +
        '" ry="' +
        Math.max(1, p.d * 0.36) +
        '"/>'
      : '<rect fill="#86382b" x="' +
        (x(p.x) - 1) +
        '" y="' +
        (z(p.z) - 1) +
        '" width="' +
        Math.max(1.5, p.w * 0.72) +
        '" height="' +
        Math.max(1.5, p.d * 0.7) +
        '"/>',
  );
  return (
    '<svg aria-hidden="true" class="ink-field" viewBox="0 0 154 92"><rect width="154" height="92" fill="' +
    (country(map)?.season === 'winter' ? '#e1dac6' : '#e1cb99') +
    '"/>' +
    hills.join('') +
    roads.join('') +
    water +
    buildings.join('') +
    '<path d="M143 4l-3 11 3-3 3 3z" fill="#43362b"/><path d="M7 83h28m-28 -2v4m14-4v4m14-4v4" stroke="#554638"/></svg>'
  );
}
export function description(t: Mention, other?: Soldier) {
  const peer = safe(other?.name ?? 'a comrade');
  switch (t.kind) {
    case 'command':
      return 'Took charge of ' + t.value + ' men when Captain ' + peer + ' went down.';
    case 'drum':
      return (
        'Beat the rally as ' +
        ranks[t.company] +
        ' Company broke. ' +
        t.value +
        ' men were still on their feet.'
      );
    case 'gun':
      return 'Put an abandoned field gun back into service.';
    case 'loss':
      return 'Returned without ' + peer + ', his companion in the ranks.';
    case 'partners':
      return 'Served alongside ' + peer + ' for a second battle. The two now look out for one another.';
    case 'rivalry':
      return 'Outscored ' + peer + ' with ' + plural(t.value, 'kill') + ' in this engagement.';
    case 'veteran':
      return 'Survived a twelfth battle and earned the Campaign Star.';
    case 'standard':
      return 'Took the colours of enemy No. ' + t.value + '.';
  }
}

export function fieldNotes(c: Campaign, r?: Citation) {
  if (!r?.mentions?.length) return '';
  const men = new Map(c.roster.map((m) => [m.id, m]));
  return (
    '<div class="war-notes"><h4>From the ranks</h4>' +
    r.mentions
      .map((t) => {
        const m = men.get(t.who);
        if (!m) return '';
        const peer = t.other === undefined ? undefined : men.get(t.other);
        return (
          '<article>' +
          list(c, m) +
          '<div><small>' +
          ranks[t.company] +
          ' Company · ' +
          plural(t.served, 'battle') +
          ' · ' +
          plural(t.wounds, 'wound') +
          '</small>' +
          description(t, peer) +
          '</div></article>'
        );
      })
      .join('') +
    '</div>'
  );
}

export function servicePath(c: Campaign, m: Soldier, links = true) {
  const p = m.personal;
  if (!c.route || !p) return '';
  const peer =
    p.peer === undefined
      ? undefined
      : (c.roster.find((q) => q.id === p.peer) ?? c.guard?.away.find((q) => q.id === p.peer));
  const partner = peer
    ? '<div class="war-peer">' +
      (links && c.roster.includes(peer) ? list(c, peer) : '<b>' + safe(peer.name) + '</b>') +
      '<div><strong>' +
      (p.rival ? 'Rival' : 'Companion') +
      ' since ' +
      name(c, p.since!) +
      '</strong><br>' +
      (peer.fallen
        ? (peer.struck === 'desertion' ? 'Missing after ' : 'Lost at ') + name(c, peer.fallen)
        : m.fallen
          ? 'Survived him.'
          : p.rival
            ? 'Whoever scores more kills earns 4 morale when they serve together.'
            : 'Both gain 3 morale when they finish a battle together on their feet.') +
      '</div></div>'
    : '';
  if (!p.fields?.length) return partner;
  const nights = c.history.filter((r) => foughtAt(m, r.night)).reverse();
  const latest = nights[0];
  if (!latest) return partner;
  const info = nights
    .map((r) => {
      const note = r.citations?.mentions?.find((t) => t.who === m.id);
      const state = r.lost.includes(m.id)
        ? 'Fell'
        : r.hurt.includes(m.id)
          ? 'Wounded'
          : r.star === m.id
            ? 'Mentioned · ' + r.starKills + ' slain'
            : r.won
              ? 'Victory'
              : 'Defeat';
      const action = note
        ? '<small>' +
          when(note.at) +
          ' · ' +
          description(
            note,
            c.roster.find((q) => q.id === note.other),
          ) +
          '</small>'
        : '';
      return (
        '<li><span>' +
        r.night +
        '</span><b>' +
        name(c, r.night) +
        '</b><em>' +
        state +
        '</em>' +
        action +
        '</li>'
      );
    })
    .join('');
  return (
    '<section class="war-path"><header>' +
    fieldSketch(fieldIndex(c, latest.night)) +
    '<div><small>Last field · Day ' +
    latest.night +
    '</small><strong>' +
    name(c, latest.night) +
    '</strong>' +
    '<span>' +
    safe(m.home) +
    ' · No. ' +
    m.id +
    '</span></div></header>' +
    partner +
    '<details' +
    (nights.length <= 5 ? ' open' : '') +
    '><summary>' +
    plural(nights.length, 'recorded battle') +
    '</summary><ol>' +
    info +
    '</ol></details></section>'
  );
}
export function originals(c: Campaign) {
  const roll = openingRoll(c);
  if (!roll) return '';
  const n = roll.counts.survived;
  const last = n === 1 ? roll.list.find((m) => m.fate === 'survived')?.man : undefined;
  return (
    '<div class="old-muster"><b>' +
    n.toLocaleString('en-US') +
    ' of ' +
    roll.entry.toLocaleString('en-US') +
    '</b> from the opening muster at ' +
    safe(roll.start) +
    ' still alive.' +
    (last && c.roster.includes(last) ? list(c, last) : '') +
    '</div>'
  );
}
const rows = 48;
export function memorialPage(g: Session) {
  const c = g.c,
    query = searchKey(g.memorialSearch);
  const fallen = c.roster
    .filter(
      (m) =>
        m.fallen &&
        m.struck !== 'desertion' &&
        (!query || rollSearch(m, query) || searchKey(name(c, m.fallen)).includes(query)),
    )
    .sort((a, b) => b.fallen - a.fallen || a.id - b.id);
  const n = Math.ceil(fallen.length / rows);
  const page = Math.min(g.memorialPage, Math.max(0, n - 1));
  const nav = (i: number, text: string) =>
    '<button data-action="memorial-page:' +
    i +
    '" ' +
    (i < 0 || i >= n ? 'disabled' : '') +
    '>' +
    text +
    '</button>';
  let day = -1;
  const entries = fallen
    .slice(page * rows, (page + 1) * rows)
    .map((m) => {
      const heading = day === m.fallen ? '' : '<h4>Day ' + m.fallen + ' · ' + name(c, m.fallen) + '</h4>';
      day = m.fallen;
      return (
        heading +
        '<article>' +
        list(c, m) +
        '<span>' +
        ranks[m.company] +
        ' · ' +
        jobs[m.role] +
        '<small>' +
        safe(m.home) +
        '</small></span><span>' +
        plural(m.served, 'battle') +
        '<small>' +
        (m.struck
          ? 'Died of ' + safe(m.struck)
          : m.personal?.medals?.length
            ? plural(m.personal.medals.length, 'decoration')
            : 'Fell in battle') +
        '</small></span></article>'
      );
    })
    .join('');
  return (
    (n > 1
      ? '<nav>' +
        nav(page - 1, '‹') +
        fallen.length +
        ' names · ' +
        (page + 1) +
        ' / ' +
        n +
        nav(page + 1, '›') +
        '</nav>'
      : '') + (entries || '<p>' + (query ? 'No matching names.' : 'No names have yet been entered.') + '</p>')
  );
}
export function memorial(g: Session) {
  return (
    originals(g.c) +
    '<input id="memorial-query" type="search" aria-label="Search the memorial" placeholder="Soldier, home town or battlefield" value="' +
    safe(g.memorialSearch) +
    '" />' +
    '<div class="war-roll" id="memorial-list">' +
    memorialPage(g) +
    '</div>'
  );
}
