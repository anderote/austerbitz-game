import { colourRange, fieldRole } from './colour-party';
import { fieldProfile } from './exchange';
import { slots, openBillets, companyOffer, wounded } from './regiment';
import { course, scopeSwitch } from './training';
import { gearBook } from './gear-book';
import './supply.css';
import { buildingImage, unitImage } from './miniatures';
import { inTrial } from './road';
import { levelBonus, progress, companyTitle } from './growth';
import { arms, billets, strength, troopCap, enlisted, freePlaces, barracksCount, expenses } from './regiment';
import {
  corps,
  hireTypes,
  draftSize,
  priceEach,
  capacity,
  unitNoun,
  mounted,
  battery,
} from './units';
import { bannerOrder, bannerPrice, owns, standards, standardKeys } from './quartermaster';
import { companyFigures } from './battle';
import { button } from './hud';
import { icon, companyPortrait } from './insignia';
import { safe, type Session } from './state';
import { ranks } from './world';
import './ledger.css';

function header(g: Session) {
  const ids = g.memberIds,
    group = g.companyScope !== 'Company';
  const picked = ids[0] ?? g.id;
  const co = g.c.companies[picked],
    s = g.b.squads[picked],
    p = progress(co, s.merit);
  const levels = ids.map((i) => progress(g.c.companies[i], g.b.squads[i].merit));
  const flags = g.campReview
    ? ''
    : g.c.companies
        .map((unit, i) => {
          const q = progress(unit, g.b.squads[i].merit),
            member = group && corps(unit.arm) === g.companyScope && g.b.groupStrength(g.b.squads[i]) > 0;
          const selected = ids.includes(i);
          const hint =
            (member ? (selected ? 'Exclude ' : 'Include ') : 'Inspect ') +
            unit.name +
            ' · ' +
            arms[unit.arm].name +
            ' · Lv ' +
            q.level +
            ' · ' +
            q.stats +
            ' stats · ' +
            q.perks +
            ' tree';
          return `<button type="button" data-arm="${unit.arm}" data-action="${member ? 'include' : 'company'}:${i}" data-tip="${safe(hint)}" class="${member ? 'kit-unit ' : ''}${selected ? 'active' : ''}" aria-pressed="${selected}">${ranks[i]}${q.stats + q.perks ? '<i></i>' : ''}</button>`;
        })
        .join('');
  const tabs = [
    ['growth', 'Skills', levels.reduce((n, t) => n + t.stats + t.perks, 0)],
    ['equipment', 'Gear', 0],
    ['banners', 'Banners', 0],
    ['hire', g.fighting ? 'Refit' : 'Recruit', 0],
  ]
    .map(([key, name, n]) =>
      button(
        String(key),
        key === 'growth' ? 'award' : key === 'equipment' ? 'shield' : key === 'banners' ? 'flag' : 'horse',
        name + (n ? ' <strong>' + n + '</strong>' : ''),
        '',
        g.panel === key ? 'active' : '',
      ),
    )
    .join('');
  if (g.panel === 'equipment') return g.campReview ? '' : `<nav class="ledger-tabs">${tabs}</nav>`;
  const total = ids.reduce((sum, i) => sum + g.b.groupStrength(g.b.squads[i]), 0);
  const title = group
    ? g.companyScope + ' · ' + ids.length + ' selected'
    : ranks[picked] +
      ' · ' +
      safe(co.name) +
      (companyTitle(co, p.level) ? ' · ★ ' + companyTitle(co, p.level) : '');
  const detail = group
    ? total +
      (g.campReview
        ? ' fit · Click a card to include or exclude'
        : ' fit · Click a number to include or exclude')
    : arms[co.arm].name +
      ' · ' +
      (battery(co.arm)
        ? g.b.squads[picked].men.filter((p) => !p.man.aide).length + ' guns · ' + total + ' fit'
        : total + ' ' + unitNoun(co.arm));
  const range = levels.map((t) => t.level);
  const ready = levels.filter((t) => t.stats > 0 || t.perks > 0).length;
  const kills = levels.reduce((n, t) => n + t.kills, 0);
  const rank = group ? 'Level ' + spread(range) : 'Level ' + p.level + ' / ' + p.cap;
  const passive = (100 * levelBonus(p.earned)).toFixed(1);
  const bar = levels.reduce((n, t) => n + t.fraction, 0) / Math.max(1, levels.length);
  return (
    (g.bannerReview ? button('return-silk', 'back', 'Back to Colours', '', 'minor') : '') +
    (g.campReview
      ? ''
      : `<div class="ledger-units${group ? ' batch' : ''}" style="--files:${g.c.companies.length > 12 ? Math.ceil(g.c.companies.length / 2) : g.c.companies.length}" aria-label="Companies in the regiment">${flags}</div>`) +
    `<div class="ledger-title"><img src="${companyPortrait(g.c, picked)}" alt="">
    <div><h3>${title}</h3><p>${detail}</p></div>
    <div class="merit"><b data-tip="Each level increases base health and damage before training. Gains taper towards 30%.">${rank}${group ? '' : ' · +' + passive + '% HP &amp; damage'}</b><span>${group ? (g.panel === 'growth' ? ready + ' of ' + ids.length + ' with points' : kills + ' company XP') : p.next ? p.kills + ' / ' + p.next + ' company XP' : p.kills + ' XP · Master'}</span>
    <div><i style="width:${bar * 100}%"></i></div></div></div>
    ` +
    (g.campReview ? '' : `<nav class="ledger-tabs">${tabs}</nav>`)
  );
}
function spread(set: number[], precision = 0) {
  if (!set.length) return '–';
  const a = Math.min(...set).toFixed(precision),
    b = Math.max(...set).toFixed(precision);
  return a === b ? a : a + '–' + b;
}
export function combatReadout(g: Session, ids: number[]) {
  if (!ids.length) return '<p class="caption">No companies selected</p>';
  const values = ids.map((i) => companyFigures(g.b, g.b.squads[i]));
  const arm = g.c.companies[ids[0]].arm;
  const riders = mounted(arm),
    guns = battery(arm);
  const stat = (label: string, key: keyof (typeof values)[number], unit = '', precision = 1, tip = '') =>
    `<span data-tip="${tip || label}">${label}<b>${spread(
      values.map((v) => v[key]),
      precision,
    )}${unit}</b></span>`;
  const shot = guns ? 'Shot damage' : 'Damage';
  return `<section class="combat-readout" aria-label="Effective combat stats">
 <div><b>${ids.length > 1 ? 'Company ranges' : 'Combat stats'}</b><small>Stationary · Average hit before cover</small></div>
 <div class="combat-values">
 ${!riders ? stat(guns ? 'Guns' : 'Shooters', 'shooters', '', 0, 'Fit rank and file eligible for ranged duty before formation limits') : ''}
 ${!riders ? stat(shot, 'damage', '', 2, 'Average per projectile in the current fire mode, before target effects and shot variation') : ''}
 ${stat('Melee', 'melee', '', 2, 'Average per soldier in contact, before charge and target modifiers')}
 ${!riders ? stat('Aim at ½ range', 'aim', '%', 1, 'Chance of an accurate shot at half range in clear air. Actual hits depend on movement and cover.') : ''}
 ${stat(riders ? 'Pursuit' : 'Range', 'sight', ' m')}
 ${!riders ? stat('Cycle', 'cycle', ' s', 2, 'Company firing cycle before individual timing variation') : ''}
 ${!riders && !guns ? stat('Firing ranks', 'depth', '', 1, 'Includes the fraction of the next rank eligible to fire') : ''}
 ${stat('March', 'march', ' m/s', 2, 'Travel speed before terrain, running and combat')}
 ${stat('Health', 'health', '', 2, 'Average maximum health per soldier')}
 ${stat('Protection', 'protection', '%', 1, 'Current damage reduction from equipment, posture and position')}
 ${stat('Survival', 'survival', '%', 1, 'Company chance of surviving a casualty before individual modifiers')}
 ${stat('Morale', 'morale', '', 1)}
 </div></section>`;
}
function skillSheet(g: Session) {
  return (
    (g.campReview ? '' : combatReadout(g, g.memberIds)) +
    course(g) +
    '<p class="caption">' +
    (g.companyScope === 'Company'
      ? g.c.route?.grand
        ? '1 stat point per level · 1 tree point every 3 levels · Shift-click for up to 10'
        : '1 stat point per level · 1 tree point every 2 levels · Shift-click for up to 10 stat points'
      : 'Hover to see which companies will improve.') +
    '</p>'
  );
}
function standardsSheet(g: Session, crest: (k: keyof typeof standards) => string) {
  const co = g.c.companies[g.id];
  if (g.companyScope !== 'Company') {
    const ids = g.memberIds;
    const missing = ids.filter((i) => !g.b.squads[i].men.some((m) => m.hp > 0 && fieldRole(m) === 'bearer'));
    return (
      '<p class="caption">Pay for unowned standards only. Identical bonuses do not stack.' +
      (missing.length ? ' No active bearer in ' + missing.map((i) => ranks[i]).join(', ') + '.' : '') +
      '</p><div class="flag-shop">' +
      standardKeys
        .map((k) => {
          const a = standards[k],
            q = bannerOrder(g.c, ids, k)!,
            n = q.changes.length;
          const desc = !n
            ? 'Raised on all'
            : q.cost
              ? 'Buy ×' + q.buyers.length + ' · ' + q.cost
              : 'Raise ×' + n;
          const info = q.changes.map((i) => ranks[i]).join(', ') + (q.cost ? ' · ' + q.cost + ' crowns' : '');
          return `<div class="choice">${crest(k)}<div><h3>${a.name} · ${ids.length - n}/${ids.length}</h3><p>${a.desc}</p></div>
        ${button('issue-flag:' + k, !n ? 'ok' : q.cost ? 'coin' : 'flag', desc, info, 'minor', !n || q.cost > g.c.stores || (g.fighting && inTrial(g.c, 'isolated')))}</div>`;
        })
        .join('') +
      '</div>'
    );
  }
  const bearer = g.squad.men.find((p) => p.hp > 0 && fieldRole(p) === 'bearer');
  return (
    `<p class="caption">${bearer ? safe(bearer.man.name) + ' carries your colours. Each distinct banner helps companies within 16m.' : g.squad.fallenColours ? `Colours down. Bring this company within ${colourRange(g.b, g.squad).toFixed(1)}m to send a runner after rallying.` : 'No bearer on duty. Appoint a veteran in camp to restore the aura.'} Switch owned banners for free.</p><div class="flag-shop">` +
    standardKeys
      .map((k) => {
        const a = standards[k],
          known = owns(co, k),
          active = co.standard === k,
          price = bannerPrice[k];
        return `<div class="choice">${crest(k)}<div><h3>${a.name}</h3><p>${a.desc}${!known && Number.isFinite(a.ribbons) ? ' Free after ' + a.ribbons + (a.ribbons === 1 ? ' night.' : ' nights.') : ''}</p></div>
        ${button((known ? 'raise:' : 'buy-banner:') + k, known ? (active ? 'ok' : 'flag') : 'coin', known ? (active ? 'Raised' : 'Raise') : 'Buy · ' + price, '', 'minor', active || (!known && price > g.c.stores))}</div>`;
      })
      .join('') +
    '</div>'
  );
}
import { projectCost, standing, projectPower } from './baggage';
import { allowance, closing, treatmentLeft } from './column';
function hire(g: Session) {
  const c = g.c,
    i = g.id,
    co = c.companies[i],
    arm = co.arm;
  const n = Math.max(
    0,
    Math.min(
      freePlaces(c),
      draftSize(arm, c),
      capacity(arm, c) - strength(c, i),
      Math.floor(c.stores / priceEach(arm, c)),
    ),
  );
  const atLimit = c.companies.length >= slots(c);
  const spaces = openBillets(c);
  const lost = !standing(c, 'billets') ? Math.round(projectPower('billets', c.baggage!.rank.billets) * billets(c)) : 0;
  const canExpand = c.baggage ? lost > 0 || !!projectCost(c, 'billets') : barracksCount(c) < (c.route ? 12 : 8),
    free = freePlaces(c);
  const q = g.b.reinforcementOrder(g.memberIds);
  const { serving, recovering, reserve } = g.b.recruitmentRoll(i);
  if (closing(c))
    return (
      '<div class="choice draft">' +
      unitImage(arm) +
      '<div><h3>' +
      ranks[i] +
      ' · ' +
      serving +
      ' fit · ' +
      recovering +
      ' absent</h3><p>There are no drafts in Russia. Wounded soldiers and crews can return to their own company.</p></div></div><div class="ribbon">' +
      (g.fighting
        ? '<p>Shift + J sends the selected company to the tent. The survivors recover and return to their post.</p>'
        : button('hospital', 'medic', 'Hospital · ' + treatmentLeft(c) + ' treatments') +
          button('staff', 'flag', 'Promote survivors') +
          button('service', 'award', 'Service') +
          (battery(arm) ? '' : button('redistribute', 'people', 'Reassign survivors'))) +
      '</div>'
    );
  const reinforce =
    g.companyScope === 'Company'
      ? `<div class="choice draft">${unitImage(arm)}<div><h3>Reinforce ${ranks[i]}${reserve ? ' · Reserve' : ''} · ${serving} ${battery(arm) ? 'guns' : 'fit'}${recovering ? ' · ' + recovering + ' wounded' : ''} / ${capacity(arm, c)}</h3><p>${g.fighting ? 'Shift + J to recover at the tent. Fresh recruits march up the rear road.' : 'All recruits begin with 0 XP.'} ${priceEach(arm, c)} ${priceEach(arm, c) === 1 ? 'crown' : 'crowns'} per ${mounted(arm) ? 'rider' : battery(arm) ? 'gun and crew' : 'soldier'}.</p></div>
  ${button('enlist:reinforce', 'coin', n ? (battery(arm) ? 'Buy gun' : 'Add ' + n) + ' · ' + n * priceEach(arm, c) : strength(c, i) === capacity(arm, c) ? (recovering ? 'In care' : 'Full') : !free ? (spaces ? 'Draft empty' : 'Barracks full') : 'No funds', '', 'minor', !n || !!g.squad.routing)}</div>`
      : `<div class="choice draft">${unitImage(c.companies[g.memberIds[0]].arm)}<div><h3>Reinforce ${g.companyScope.toLowerCase()}</h3><p>${q.count ? q.count + ' recruits across ' + q.targets.length + (q.targets.length === 1 ? ' company' : ' companies') : 'At full strength or routing'}${q.count > spaces ? ' · Need ' + (q.count - spaces) + ' troop spaces' : q.count > free ? ' · Need ' + (q.count - free) + ' more recruits in draft' : ''}</p></div>
  ${button('reinforce-group', 'coin', q.count ? 'Add ' + q.count + ' · ' + q.cost : 'Full', '', 'minor', !q.ready)}</div>`;
  return `<div class="capacity-line">
    <strong>${icon('coin')}${c.stores} crowns</strong>
    <strong>${icon('people')}${enlisted(c)} / ${troopCap(c)} troops${Number.isFinite(allowance(c)) ? ' · ' + allowance(c) + ' in draft' : ''}</strong>
    ${canExpand && c.route && !g.practice && !g.fighting ? button('commission-tent', 'tent', lost ? 'Repair barracks in camp' : 'Expand barracks in camp', '', 'minor') : canExpand && !c.route ? button('commission-tent', '', buildingImage('barracks') + 'Build barracks · +' + billets(c) + ' ' + icon('coin') + expenses(c, 'barracks'), 'Surviving barracks move with your army. Wounded soldiers keep their spaces.', 'minor', g.fighting && inTrial(c, 'isolated')) : ''}
    </div>
    ${reinforce}
  ${
    g.fighting
      ? '<p class="caption">Raise new companies at camp between battles.</p>'
      : c.route && !g.campReview
        ? '<div class="ribbon">' + button('camp', 'tent', 'Visit camp to hire new companies') + '</div>'
        : `<h4>New company · ${c.companies.length} / ${slots(c)} · ${spaces} free troop spaces</h4><p class="caption">${lost ? 'Barracks destroyed · Repair to restore ' + lost + ' spaces. ' : ''}${wounded(c).length} wounded retain their spaces. New companies cost crowns and bring their own recruits. The draft is for replacements.</p>
  <div class="recruit-cards">${hireTypes
    .filter((k) => g.companyScope === 'Company' || corps(k) === g.companyScope)
    .map((k) => {
      const d = arms[k];
      const band = fieldProfile(c, k);
      const desc = band ? d.desc.replace(/^\d+ m range/, band[0] + ' m range') : d.desc;
      const { size, full, cost, short } = companyOffer(c, k, spaces);
      return `<button class="talent recruit-card" ${c.stores < cost || atLimit || short ? 'disabled' : ''} data-action="enlist:${k}">
      ${unitImage(k)}<span><em>${size} ${unitNoun(k)}</em><b>${d.name}</b>
      <small>${atLimit ? 'All company slots filled' : short ? 'Need ' + short + ' more troop space' + (short === 1 ? '' : 's') : c.stores < cost ? 'Need ' + (cost - c.stores) + ' more crowns' : size < full ? 'Under strength · Reinforce later' : desc}</small></span>
      <strong>${icon('coin')}${cost}</strong></button>`;
    })
    .join('')}</div>`
  }
`;
}
export function ledger(g: Session, crest: (k: keyof typeof standards) => string): [string, string, string] {
  const title =
    g.panel === 'growth'
      ? 'Company skills'
      : g.panel === 'perks'
        ? 'Skill tree'
        : g.panel === 'equipment'
          ? 'Quartermaster'
          : g.panel === 'banners'
            ? 'Company banners'
            : g.fighting
              ? 'Reinforcements'
              : 'Recruitment';
  return [
    title,
    icon('coin') +
      g.c.stores +
      ' crowns · ' +
      (g.fighting
        ? g.paused
          ? 'Paused · ; to resume'
          : 'Live ' + g.prefs.speed + '× · ; to pause'
        : 'In camp'),
    g.panel === 'equipment'
      ? header(g) + gearBook(g)
      : header(g) +
        scopeSwitch(g) +
        (!g.memberIds.length
          ? '<p class="caption">Select one or more companies.</p>'
          : g.panel === 'growth'
            ? skillSheet(g)
            : g.panel === 'perks'
              ? skillSheet(g)
              : g.panel === 'banners'
                ? standardsSheet(g, crest)
                : hire(g)),
  ];
}
