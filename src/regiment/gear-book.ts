import { gearIcon } from './gear-art';
import {
  gearCap,
  gearLevel,
  issueOrder,
  requisition,
  stepsPerIssue,
  kitKeys,
  kitList,
  benefits,
  equipmentName,
  fits,
  type KitKey,
} from './quartermaster';
import { arms, type Company } from './regiment';
import { inTrial } from './road';
import { safe, type Session } from './state';
import { ranks } from './world';
import { cardOrder, mounted, battery } from './units';
import { button } from './hud';
import { icon, companyPortrait } from './insignia';
import './gear-book.css';

const headings: Record<KitKey, string> = {
  armour: 'Armour',
  muskets: 'Arms',
  boots: 'Boots',
  bayonets: 'Steel',
  coats: 'Winter kit',
  torches: 'Torches',
};
const ordering = ['Infantry', 'Cavalry', 'Artillery'] as const;
const only = (g: Session) => !g.gearAll && g.companyScope === 'Company';
function members(g: Session) {
  const ids = g.gearAll ? g.b.squads.filter((s) => g.b.groupStrength(s) > 0).map((s) => s.id) : g.memberIds;
  return cardOrder(g.c.companies).filter((i) => ids.includes(i));
}
function name(co: Company, k: KitKey, n: number) {
  return equipmentName(co, k, Math.floor(n / stepsPerIssue[k]));
}
function quote(g: Session, ids: number[], keys: KitKey[]) {
  return requisition(g.c, ids, keys, g.nextPattern);
}
export function gearAction(g: Session, key: string, value: string) {
  if (g.panel !== 'equipment') return;
  if (key === 'gear-mode') {
    g.nextPattern = value === 'pattern';
    return;
  }
  if (key === 'gear-scope') {
    g.gearAll = value === 'all';
    g.selectScope(ordering.find((t) => t === value) ?? 'Company');
    return;
  }
  const ids = members(g);
  if (key === 'gear-detail') {
    if (!ids.includes(+value)) return;
    g.gearAll = false;
    g.selected = [+value];
    g.selectScope();
    return;
  }
  const [co, item] = value.split('.');
  const companies = co === 'all' ? ids : ids.filter((i) => i === Number(co));
  const keys = item === 'all' ? kitKeys : kitKeys.filter((k) => k === item);
  const { cost, lines } = quote(g, companies, keys);
  if (
    !lines.length ||
    cost > g.c.stores ||
    !g.b.equip(lines[0].id, () => issueOrder(g.c, companies, keys, g.nextPattern))
  )
    return;
  if (!g.fighting) g.refresh();
  const n = new Set(lines.map((l) => l.id)).size;
  g.toast(
    (lines.length === 1
      ? name(g.c.companies[lines[0].id], lines[0].k, lines[0].level) + ' · Level ' + lines[0].level
      : lines.length + ' upgrades · ' + n + (n === 1 ? ' company' : ' companies')) +
      ' · −' +
      cost +
      ' crowns',
  );
}

export function gearBook(g: Session) {
  const c = g.c,
    ids = members(g);
  const tab = (value: string, title: string, on: boolean) =>
    button('gear-scope:' + value, '', title, '', on ? 'active' : '');
  const controls =
    '<div class="gear-settings"><nav class="skill-scopes">' +
    tab('all', 'Army', g.gearAll) +
    ordering.map((k) => tab(k, k, !g.gearAll && g.companyScope === k)).join('') +
    tab('Company', ranks[g.id] + ' only', only(g)) +
    '</nav><nav class="gear-step">' +
    button('gear-mode:level', '', '+1 level', 'Each item moves one level', !g.nextPattern ? 'active' : '') +
    button(
      'gear-mode:pattern',
      '',
      'Next issue',
      'Buy the remaining levels to unlock the next model',
      g.nextPattern ? 'active' : '',
    ) +
    '</nav></div>';
  if (!ids.length) return controls + '<p class="caption">No companies in this group.</p>';
  const cutOff = g.fighting && inTrial(c, 'isolated');
  const pay = (amount: number) => (amount ? icon('coin') + amount : 'Max');
  const offer = (
    who: number[],
    keys: KitKey[],
    title: string,
    kind: string,
    caption: string,
    style: string,
  ) => {
    const q = quote(g, who, keys),
      count = q.lines.length,
      short = q.cost - c.stores;
    const hint =
      title +
      (count
        ? ' · ' +
          count +
          (count === 1 ? ' upgrade' : ' upgrades') +
          ' · ' +
          q.cost +
          ' crowns' +
          (short > 0 ? ' · Need ' + short + ' more' : '')
        : ' · Fully equipped');
    return (
      '<button type="button" class="gear-buy ' +
      style +
      (!count ? ' mastered' : '') +
      '" data-action="gear-order:' +
      kind +
      '" data-tip="' +
      safe(cutOff ? 'Cut off from camp' : hint) +
      '" aria-label="' +
      safe(hint) +
      '" ' +
      (cutOff || !count || short > 0 ? 'disabled' : '') +
      '>' +
      caption +
      '<span class="kit-price">' +
      pay(q.cost) +
      '</span></button>'
    );
  };
  const keys = kitKeys.filter((k) => ids.some((i) => fits(c.companies[i], k)));
  const heading = keys
    .map((k) => {
      const h =
        k === 'bayonets' && ids.every((i) => !mounted(c.companies[i].arm))
          ? 'Bayonets'
          : k === 'muskets' && ids.every((i) => battery(c.companies[i].arm))
            ? 'Battery'
            : headings[k];
      return (
        '<th scope="col">' +
        offer(
          ids,
          [k],
          'Upgrade ' + h.toLowerCase() + ' for every compatible company',
          'all.' + k,
          '<b>' +
            h +
            '</b><b class="pocket-label">' +
            (k === 'bayonets'
              ? 'Steel'
              : k === 'coats'
                ? 'Coats'
                : k === 'armour'
                  ? 'Kit'
                  : k === 'muskets'
                    ? 'Arms'
                    : h) +
            '</b>',
          'column-order',
        ) +
        '</th>'
      );
    })
    .join('');
  const row = (i: number) => {
    const co = c.companies[i];
    const label = ranks[i] + ' · ' + co.name;
    return (
      '<tr class="' +
      (g.id === i ? 'active' : '') +
      '"><th scope="row"><button class="kit-name" data-action="gear-detail:' +
      i +
      '" data-tip="Inspect ' +
      safe(co.name) +
      '"><img src="' +
      companyPortrait(c, i) +
      '" alt=""><span><b>' +
      safe(label) +
      '</b><small>' +
      arms[co.arm].name +
      (!g.b.onField(i) ? ' · Reserve' : '') +
      '</small></span></button></th>' +
      keys
        .map((k) => {
          if (!fits(co, k)) return '<td class="gear-na">—</td>';
          const level = gearLevel(co, k),
            cap = gearCap(k);
          const target = quote(g, [i], [k]).lines[0]?.level ?? level;
          const desc =
            label +
            ' · ' +
            name(co, k, level) +
            ' · ' +
            level +
            '/' +
            cap +
            (target === level
              ? ' · ' + benefits(k, level)
              : ' → ' + name(co, k, target) + ' · ' + target + '/' + cap + ' · ' + benefits(k, target));
          return (
            '<td>' +
            offer(
              [i],
              [k],
              desc,
              i + '.' + k,
              gearIcon(co, k, co.gear[k] ?? 0) +
                '<b>' +
                level +
                '<small>/' +
                cap +
                '</small></b><i style="--fill:' +
                Math.round((100 * level) / cap) +
                '%"></i>',
              'item-order',
            ) +
            '</td>'
          );
        })
        .join('') +
      '<td>' +
      offer([i], keys, 'Upgrade every item · ' + label, i + '.all', '<b>Outfit</b>', 'row-order') +
      '</td></tr>'
    );
  };
  const table =
    '<div class="kit-matrix"><table><thead><tr><th scope="col">' +
    ids.length +
    (ids.length === 1 ? ' company' : ' companies') +
    '</th>' +
    heading +
    '<th scope="col">All kit</th></tr></thead><tbody>' +
    ids.map(row).join('') +
    '</tbody></table></div>';
  const i = ids[0],
    co = c.companies[i];
  const detail = only(g)
    ? '<div class="pattern-roll">' +
      keys
        .map((k) => {
          const now = gearLevel(co, k),
            level = quote(g, [i], [k]).lines[0]?.level ?? now,
            tiers = kitList[k].tiers;
          return (
            '<section><div>' +
            gearIcon(co, k, co.gear[k] ?? 0) +
            '<span><b>' +
            name(co, k, now) +
            ' · ' +
            now +
            '/' +
            gearCap(k) +
            '</b><small>' +
            benefits(k, now) +
            '</small></span></div>' +
            '<div><b>' +
            (level === now ? 'Fully equipped' : 'Next · ' + name(co, k, level) + ' · ' + level) +
            '</b><small>' +
            benefits(k, level) +
            '</small></div>' +
            '<footer>' +
            tiers
              .map(
                (_, j) =>
                  '<span class="' +
                  (j <= (co.gear[k] ?? 0) ? 'earned' : '') +
                  '" data-tip="' +
                  safe(benefits(k, j * stepsPerIssue[k])) +
                  '">' +
                  gearIcon(co, k, j) +
                  j * stepsPerIssue[k] +
                  ' · ' +
                  equipmentName(co, k, j) +
                  '</span>',
              )
              .join('') +
            '</footer></section>'
          );
        })
        .join('') +
      '</div>'
    : '';
  return (
    controls +
    '<div class="gear-intro"><span>' +
    icon('coin') +
    c.stores +
    ' crowns</span>' +
    (cutOff
      ? ' Cut off from camp.'
      : only(g)
        ? 'Equipment stays with the company and its replacements.'
        : 'Click an item, a column heading or Outfit. Select a company name to inspect its gear.') +
    '</div>' +
    table +
    detail
  );
}
