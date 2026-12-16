import { positions as ranksOfStaff, commandTeam } from './quartermaster';
import { jobs, jobsInfo } from './regiment';
import { button } from './hud';
import {
  attributes,
  advantage,
  accuracyRange,
  firingLabel,
  nextStep,
  stats,
  points,
  benefit,
  perkRank,
  treeLimit,
  masteryPct,
  lastStandGrace,
  perks,
  progress,
  branches,
  heroics,
  limitFor,
  type Heroic,
  type Perk,
} from './growth';
import { icon, skillMark } from './insignia';
import { el, safe, type Session } from './state';
import { battery, mounted } from './units';
import { ranks } from './world';
import './training.css';

const mountedEffects: Partial<Record<Perk, string>> = {
  watch: `+${benefit.watch} m pursuit range.`,
  drill: `${benefit.drill}% shorter recovery after a melee strike.`,
  pursuit: `Ride ${benefit.ride}% faster in pursuit.`,
  volley: `Charge hits deal ${benefit.volley}% more damage.`,
  ridge: `+${benefit.ridge} m pursuit range on named heights.`,
};

const groups = ['Infantry', 'Cavalry', 'Artillery'] as const;
export function scopeSwitch(g: Session, field = false) {
  const tabs = (['Company', ...groups] as const)
    .map((scope) => {
      const count = g.recipients(scope).length;
      const label =
        scope === 'Company' ? ranks[g.id] + ' only' : 'All ' + scope.toLowerCase() + ' · ' + count;
      return button(
        (field ? 'field-scope:' : 'scope:') + scope,
        '',
        label,
        scope === 'Company' ? 'This company' : 'Select all ' + scope.toLowerCase(),
        scope === g.companyScope ? 'active' : '',
        count === 0 && scope !== g.companyScope,
      );
    })
    .join('');
  return '<nav class="skill-scopes" aria-label="Companies">' + tabs + '</nav>';
}
function staffStrip(g: Session, ids: number[]) {
  const commands = commandTeam
    .map((job) => {
      const q = g.b.staffOrder(ids, job),
        n = q.targets.length;
      const label = job === 'bearer' ? 'Bearer' : job === 'torch' ? 'Torch' : jobs[job];
      const missing = q.held - q.serving;
      const hint =
        jobsInfo[job] +
        ' · ' +
        q.serving +
        ' serving of ' +
        q.total +
        (missing ? ' · ' + missing + ' wounded' : '') +
        (n ? ' · Add to ' + q.targets.map((i) => ranks[i]).join(', ') + ' · ' + q.cost + ' crowns' : '') +
        (q.reason ? ' · ' + q.reason : '');
      const action = q.reason || (n > 1 ? '+' + n : '+') + ' ' + icon('coin') + q.cost;
      return button(
        'staff-hire:' + job,
        '',
        `<span>${icon(ranksOfStaff[job].icon)} <em>${q.serving}/${q.total}</em></span>${label}<small>${action}</small>`,
        label + ' · ' + hint,
        !n && q.held === q.total ? 'filled' : '',
        !!q.reason,
      );
    })
    .join('');
  return `<div class="staff-strip"><h5>Command <small>${icon('coin')}${g.c.stores}</small><span>New recruits · 0 XP</span></h5><div>${commands}${button('banners', '', '<span>' + icon('flag') + '</span>Banners<small>Choose ›</small>', 'Buy or raise colours for the selected companies', 'staff-flags')}</div></div>`;
}
// Both views spend the same balances and present the same prerequisites.
export function course(g: Session, field = false) {
  const group = g.companyScope !== 'Company';
  const ids = group ? g.memberIds : [g.id],
    id = ids[0];
  const companies = ids.map((i) => g.c.companies[i]),
    co = companies[0],
    rider = mounted(co.arm),
    statLimit = limitFor(co);
  const balances = ids.map((i) => progress(g.c.companies[i], g.b.squads[i].merit));
  const p = balances.reduce((n, t) => ({ stats: n.stats + t.stats, perks: n.perks + t.perks }), {
    stats: 0,
    perks: 0,
  });
  const eligible = (key: string) =>
    g.companyScope === 'Company' ? [] : g.b.eligibleCompanies(g.companyScope, key, ids);
  const available = (kind: 'stats' | 'perks') => balances.filter((q) => q[kind] > 0).length;
  const balancesHint = (kind: 'stats' | 'perks') =>
    ids
      .map((i, t) => (balances[t][kind] > 0 ? ranks[i] + ' · ' + balances[t][kind] : ''))
      .filter(Boolean)
      .join('  /  ') || 'No points left';
  const budget = (kind: 'stats' | 'perks') =>
    '<b data-tip="' + balancesHint(kind) + '">' + p[kind] + (group ? ' left' : '') + '</b>';
  const targets = (key: string) => {
    const list = eligible(key);
    return list.length
      ? ' · Spends 1 each for ' + list.map((s) => ranks[s.id]).join(', ')
      : ' · None eligible';
  };
  const verb = field ? (group ? 'field-mass:' : 'field-train:' + id + '-') : group ? 'mass:' : 'improve:';
  const bulkHint = ' · Shift-click for up to 10';
  const attr = attributes
    .filter((k) => k !== 'rank' || (!rider && !battery(co.arm)))
    .map((k) => {
      const d = stats[k],
        level = Math.min(...companies.map((c) => points(c, k))),
        maxed = level >= statLimit;
      const recipients = group ? eligible(k).length : 0;
      const high = Math.max(...companies.map((c) => points(c, k)));
      const range = level + (high === level ? '' : '–' + high) + '/' + statLimit;
      const disabled = group ? !recipients : maxed || !p.stats;
      const name = rider && k === 'accuracy' ? 'Charge' : rider && k === 'tempo' ? 'Attack rate' : d.name;
      const sign = k === 'courage' ? '−' : '+';
      const amount = sign + Number(advantage(k, level).toFixed(2)) + '%';
      const hint =
        k === 'rank'
          ? (group ? recipients + ' eligible · Lowest · ' : '') +
            firingLabel(co, level) +
            (maxed ? ' · Fully trained' : ' → ' + firingLabel(co, level + 1)) +
            ' · Depth from each threatened edge' +
            (group ? targets(k) : '')
          : (group ? recipients + ' eligible · Lowest · ' : '') +
            amount +
            ' ' +
            (rider && k === 'accuracy' ? 'charge damage' : d.label) +
            (k === 'accuracy' && !rider ? ' · +' + accuracyRange(level) + '% base range' : '') +
            ' · ' +
            (maxed ? 'Fully trained' : sign + nextStep(k, level) + '% next rank') +
            (k === 'accuracy' && !rider && !maxed
              ? ' and +' + (accuracyRange(level + 1) - accuracyRange(level)).toFixed(1) + '% range'
              : '') +
            (group ? targets(k) : '');
      return `<button data-action="${verb + k}" data-tip="${hint}${disabled ? '' : bulkHint}" aria-label="${name} ${level} of ${statLimit} · ${hint}" class="course-stat" ${disabled ? 'disabled' : ''}>
     ${skillMark(d.icon, 3)}<span>${name}</span><small>${range}</small><b>${maxed ? '✓' : group ? (recipients ? '+' + recipients : '–') : '+'}</b>
     <i style="--learned:${(level / statLimit) * 100}%"></i></button>`;
    })
    .join('');
  const hero = (Object.keys(heroics) as Heroic[])
    .map((k) => {
      const a = heroics[k],
        on = companies.every((c) => c.training?.hero === k),
        locked = group ? !eligible(k).length && !on : balances[0].level < a.level;
      const hint =
        (locked ? 'Unlock at level ' + a.level : on ? 'Equipped' : 'Equip for free') +
        ' · ' +
        a.text +
        (group ? targets(k) : '');
      return `<button data-action="${verb + k}" data-tip="${safe(hint)}" aria-label="${a.name} · ${safe(hint)}" class="skill-node ${on ? 'learned' : locked ? 'locked' : ''}" ${on || locked ? 'disabled' : ''}>${skillMark(a.icon, 3)}<span>${a.name}</span></button>`;
    })
    .join('');
  const tree = branches
    .map(({ name, nodes }, index) => {
      const node = (k: Perk) => {
        const a = perks[k],
          ranks = companies.map((c) => perkRank(c, k)),
          low = Math.min(...ranks),
          high = Math.max(...ranks),
          learned = low >= treeLimit(co),
          missing = a.need.filter((req) => companies.some((c) => perkRank(c, req) <= perkRank(c, k)));
        const possible = group ? eligible(k).length : 0;
        const blocked = group ? possible === 0 : learned || !!missing.length || !p.perks;
        const label = rider && k === 'volley' ? 'Shock' : a.name;
        const hint = safe(
          (co.career
            ? 'Rank ' + low + (low !== high ? '–' + high : '') + '/' + treeLimit(co) + ' · Base effect · '
            : '') +
            ((rider && mountedEffects[k]) || a.text) +
            (co.career
              ? (low > 0 ? ' · +' + masteryPct(low) + '% strength' : '') +
                (k === 'rally'
                  ? ' · After rank 4, each rank prevents another rout for 0.5s longer (' +
                    lastStandGrace(low) +
                    's)'
                  : '') +
                (learned
                  ? ''
                  : ' · Next rank +' +
                    (low ? masteryPct(low + 1) - masteryPct(low) : 100) +
                    '% of the base bonus. Raise linked skills to the same rank first.')
              : '') +
            ' · ' +
            (learned
              ? 'Learned'
              : group && possible
                ? possible + ' eligible' + targets(k)
                : missing.length
                  ? 'Requires ' + missing.map((i) => perks[i].name).join(' and ')
                  : '1 tree point'),
        );
        const state = learned ? 'learned' : !blocked ? 'earnable' : missing.length ? 'locked' : '';
        return `<button data-action="${verb + k}" data-tip="${hint}${blocked || !co.career ? '' : bulkHint}" aria-label="${label} · ${hint}" class="skill-node ${state}" ${blocked ? 'disabled' : ''}>${skillMark(a.icon, index)}<span>${label}</span>${group && possible ? '<small class="node-grade recipients">+' + possible + '</small>' : co.career && high ? '<small class="node-grade">' + (high !== low ? '±' : low) + '</small>' : ''}</button>`;
      };
      const fork = (a: Perk, b: Perk) => '<div class="skill-pair">' + node(a) + node(b) + '</div>';
      return `<section><b>${rider && !index ? 'Charge' : name}</b>${node(nodes[0])}${fork(nodes[1], nodes[2])}${node(nodes[3])}${fork(nodes[4], nodes[5])}${node(nodes[6])}</section>`;
    })
    .join('');
  return `${group ? '<div class="point-summary"><b>' + available('stats') + ' with stat points</b><b>' + available('perks') + ' with tree points</b><span>Click for 1 · Shift-click for up to 10 each.</span></div>' : ''}<div class="course">
 <div><h5>Stats ${budget('stats')}</h5><div class="stat-list">${attr}</div>
 <h5>Heroic <small>Shift + G</small></h5><div class="hero-row">${hero}</div></div>
 <div><h5>Skill tree ${budget('perks')}${group ? '<small>+ = companies</small>' : co.career ? `<small>1 pt per 3 levels · ${treeLimit(co)} ranks</small>` : ''}</h5><div class="skill-branches">${tree}</div></div>${staffStrip(g, ids)}</div>`;
}

export function dismissTraining(g: Session) {
  g.training = -1;
  el('training').hidden = true;
}
export function trainHere(g: Session) {
  const p = progress(g.c.companies[g.id], g.squad.merit);
  if (g.panel || g.selected.length !== 1 || (!p.stats && !p.perks)) return;
  g.selectScope();
  g.post = undefined;
  g.training = g.id;
  g.quick = -1;
  el('quick-skills').hidden = true;
  updateTraining(g, true);
}
export function updateTraining(g: Session, force = false) {
  const id = g.training;
  if (id < 0) return;
  if (
    g.panel ||
    id !== g.id ||
    g.selected.length !== 1 ||
    g.tool ||
    g.cinematic ||
    g.camp ||
    g.watch ||
    g.b.state === 'over'
  )
    return dismissTraining(g);
  const pop = el('training'),
    co = g.c.companies[id],
    p = progress(co, g.squad.merit);
  const members = g.memberIds;
  if (!members.length) g.selectScope();
  const batch = g.companyScope !== 'Company',
    pool = g.memberIds.map((i) => progress(g.c.companies[i], g.b.squads[i].merit));
  if (!batch && !p.stats && !p.perks) return dismissTraining(g);
  const stamp = [
    id,
    g.companyScope,
    ...members,
    g.c.stores,
    g.c.nextId,
    g.b.hurt.length,
    g.b.lost.length,
    ...members.map((i) => g.b.squads[i].routing > 0),
    ...pool.map((p) => p.stats + ':' + p.perks),
    p.level,
    p.stats,
    p.perks,
    co.training?.hero,
    innerWidth,
    innerHeight,
  ].join('-');
  if (!force && pop.dataset.stamp === stamp) return;
  pop.dataset.stamp = stamp;
  pop.innerHTML = `<header><strong>${batch ? g.companyScope : ranks[id] + ' · ' + safe(co.name)}</strong><span>${batch ? members.length + ' companies' : 'Lv ' + p.level}</span>
  <button data-action="growth" data-tip="Full company sheet">Details ${icon('right')}</button>
  <button data-action="dismiss-train" aria-label="Close training">${icon('close')}</button></header>${scopeSwitch(g, true)}${course(g, true)}`;
  pop.hidden = false;
  const dock = el('orders').getBoundingClientRect();
  pop.style.setProperty('--clearance', Math.max(6, innerHeight - dock.top + 7) + 'px');
}
