import type { Session } from './state';
import { button } from './hud';
import { icon } from './insignia';
import {
  schools,
  canLearn,
  known,
  researchCost,
  requirements,
  traditions,
  type Tradition,
} from './traditions';
import './tradition-book.css';

export function researchBook(g: Session) {
  const c = g.c;
  const family = schools[g.school] ?? schools[0];
  const focus = family.nodes.includes(g.tradition) ? g.tradition : family.nodes[0];
  const progress = (nodes: Tradition[]) => nodes.reduce((n, key) => n + known(c, key), 0);
  const mark = (v: number) =>
    '<i class="study-pips" aria-label="Rank ' +
    v +
    ' of 2"><span>' +
    '◆'.repeat(v) +
    '</span>' +
    '◇'.repeat(2 - v) +
    '</i>';
  const rank = (key: Tradition) => (known(c, key) === 1 ? 'II' : 'I');
  const needs = (key: Tradition) => {
    const prior = requirements(c, key);
    return prior.length
      ? 'Requires ' + prior.map((t) => traditions[t].name + ' ' + rank(key)).join(' and ')
      : '';
  };
  const tabs = schools
    .map(({ nodes, label }, i) => {
      const root = traditions[nodes[0]],
        n = progress(nodes);
      const ready = nodes.filter((t) => canLearn(c, t)).length;
      return button(
        'school:' + i,
        '',
        icon(root.icon) +
          '<b>' +
          label +
          '</b><small>' +
          n +
          '/12' +
          (ready ? ' <span>◆</span>' : '') +
          '</small>',
        root.name + ' · ' + (n === 12 ? 'Mastered' : ready ? ready + ' available' : 'No purchases available'),
        'school-tab ' +
          (family.nodes === nodes ? 'chosen' : n === 12 ? 'complete' : '') +
          (ready ? ' ready' : ''),
      );
    })
    .join('');
  const study = (key: Tradition, i: number) => {
    const info = traditions[key],
      n = known(c, key),
      cost = researchCost(c, key);
    const lock = needs(key);
    const state = n === 2 ? 'complete' : lock ? 'locked' : canLearn(c, key) ? 'available' : 'waiting';
    const hint =
      info.name +
      ' · ' +
      info.effect +
      ' ' +
      (n === 2 ? 'Mastered' : lock || 'Rank ' + rank(key) + ' · ' + cost + ' renown');
    return button(
      'study:' + key,
      '',
      '<span class="study-medal">' +
        icon(info.icon) +
        mark(n) +
        '</span><b>' +
        info.name +
        '</b><small>' +
        (n === 2 ? 'Mastered' : lock ? icon('lock') + ' ' + cost : icon('star') + ' ' + cost) +
        '</small>',
      hint,
      'research-node leaf-' + i + ' ' + state + (n ? ' earned' : '') + (focus === key ? ' picked' : ''),
    );
  };
  const selected = traditions[focus],
    n = known(c, focus);
  const full = n === 2,
    cost = researchCost(c, focus);
  const condition = full
    ? 'Both ranks learned'
    : needs(focus) || (c.glory < cost ? 'Earn ' + (cost - c.glory) + ' more renown' : 'Available now');
  const state = (key: Tradition) => (known(c, key) ? 'learnt' : '');
  const nodes = family.nodes;
  const link = (from: number, d: string) => '<path class="' + state(nodes[from]) + '" d="' + d + '"/>';
  const total = progress(schools.flatMap((s) => s.nodes));
  const active = schools.flatMap((s) => s.nodes).filter((key) => known(c, key));
  const medals = active
    .map((key) =>
      button(
        'study:' + key,
        traditions[key].icon,
        traditions[key].name + ' ' + (known(c, key) === 2 ? 'II' : 'I'),
        traditions[key].effect,
        'service-medal' + (key === focus ? ' chosen' : ''),
      ),
    )
    .join('');
  return `<div class="academy">
 <nav aria-label="Tradition branches">${tabs}</nav>
 <div class="study-heading"><b>${family.label} · ${progress(nodes)} / 12</b><span>${total} / ${schools.length * 12} ranks learned</span></div>
 <div class="study-chart">
 <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
 ${link(0, 'M12 50H24V25H37 M24 50V75H37')}
 ${link(1, 'M37 25H63')}${link(2, 'M37 75H63')}
 ${link(3, 'M63 25H76V50H88')}${link(4, 'M63 75H76V50H88')}
 </svg>${nodes.map(study).join('')}</div>
 <div class="study-inspect"><div class="study-plate">${icon(selected.icon)}</div>
 <div><strong>${selected.name} ${mark(n)}</strong><p>${selected.effect}</p><small>${condition}</small></div>
 ${button(
   'learn:' + focus,
   full ? 'ok' : 'star',
   full ? 'Mastered' : 'Learn ' + rank(focus) + ' · ' + cost,
   full
     ? 'Both ranks learned'
     : !canLearn(c, focus)
       ? condition
       : 'Spend ' + cost + ' renown on ' + selected.name,
   'primary',
   !canLearn(c, focus),
 )}
 </div>
 <p class="study-caption">Each rank adds the effect shown. Follow the lines from left to right. Both paths meet at the last tradition.</p>
 ${medals ? '<div class="study-heading"><b>In service</b><span>' + active.length + ' / ' + schools.length * 6 + ' traditions</span></div><div class="regimental-medals">' + medals + '</div>' : '<div class="study-intro">' + icon('award') + '<span>Earn renown by winning battles, fulfilling orders and bringing captured colours home.</span></div>'}</div>`;
}
