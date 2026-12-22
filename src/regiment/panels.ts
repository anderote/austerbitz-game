import { endlessStartLevel } from './endless';
import { bestLabel, timeHeld } from './endless-score';
import { invasion } from './endless-waves';
import { defences, killCoins, offerCamp } from './endless-camp';
import { fieldNotes, memorial,servicePath } from './war-records';
import { prizeBook } from './prize-book';
import { wardPower } from './baggage';
import { carrierDescription, trophyCount, fieldRole, colourRange, trophyBonus } from './colour-party';
import { researchBook } from './tradition-book';
import { regimentalColours, companyColours } from './colour-book';
import { trophiesWall } from './service-book';
import { trophies } from './spoils';
import { attacheBook } from './attache-book';
import { reviewBooks, returnTitle } from './review-books';
import { library, runningTime, useRecordings } from './recordings';
import { postingPanel, postingActions } from './posting-panel';
import { fieldReturns, strengthPanel } from './dispatch';
import { RedMill } from './red-mill';
import { rideStatus } from './riding';
import { palace } from './empire';
import { formationChoices, paintFormationMaps } from './deployment-panel';
import { itinerary, waterlooDay, outcome } from './itinerary';
import { canWithdraw } from './regiment';
import { mountTrace } from './march-playback';
import { marchHistory } from './march-history';
import { openingPage, bindOpening } from './opening-book';
import { marchActions, returnLine, routeSheet } from './march-book';
import { allowance, closing, ordered, onMarch, russianStop, treatmentLeft } from './column';
import { commissioned } from './commissions';
import { latestHalt, russianReturn, plateActions } from './russian-return';
import { russianChart, scrollChart } from './russian-chart';
import { guardAction, bindReturns, journal, companyBook, count, disciplineLine, names } from './returns';
import { quarantineLine, requiem } from './blight-book';
import { personalDetails, citationLine, serviceBook } from './service-book';
import { showCamp, reviewGround } from './camp-office';
import { rounds, wardOrders, wardOrder } from './care';
import { studied } from './studies';
import { standing, trainedSurgeons, carePlan, projectCost } from './baggage';
import { pieces, programme } from './music';
import './music.css';
import { staffBook, quickPosts } from './staff-book';
import { postTitle, bonuses, tier } from './defences';
import { buildingImage } from './miniatures';
import { showAtlas, medals } from './atlas';
import { campaignLength, campaignTitle, stageAt, stageDay, trials } from './road';
import { troopName } from './columns';
import { ledger } from './ledger';
import { capacity, priceEach, mounted, battery } from './units';
import { reward, instructions, fixedPost } from './objectives';
import {
  commandRadius,
  commandTeam,
  crests,
  hospitals,
  Standard,
  positions,
  Post,
  standards,
  volleyPower,
} from './quartermaster';
import {
  fireModes,
  strains,
  movement,
  protection,
  recovery,
  steadiness,
  routThreshold,
  lineSupport,
  type Man,
  type Squad,
} from './battle';
import { Session, safe, el, Panel } from './state';
import { button, rallyPrompt } from './hud';
import { icon, portrait, companyPortrait } from './insignia';
import {
  absentCaptain,
  priorities,
  Priority,
  Arm,
  arms,
  available,
  colours,
  expeditions,
  fit,
  gradeName,
  appointment,
  thresholdsFor,
  jobs,
  jobsInfo,
  Livery,
  nominee,
  Soldier,
  freePlaces,
  fullDraft,
  strength,
  traits,
  trips,
  wounded,
} from './regiment';
import { Difficulty, levels, maps, fieldIndex, mapIndex, nights, ranks, fronts } from './world';

const fieldColour = (k: Standard) => {
  const tint = '#' + standards[k].color.toString(16).padStart(6, '0');
  const marks = crests[k]
    .map((line, y) =>
      [...line]
        .map((ch, x) =>
          ch === '#' ? '<rect x="' + (x + 3) + '" y="' + (y + 1) + '" width="1" height="1" />' : '',
        )
        .join(''),
    )
    .join('');
  return `<svg class="pennant" viewBox="0 0 15 11" aria-hidden="true" shape-rendering="crispEdges">
    <rect width="15" height="11" fill="${tint}"/>
    ${k === 'eagle' ? '<rect x="3" width="9" height="11" fill="#fff3da"/><rect x="12" width="3" height="11" fill="#b72c22"/>' : ''}
    <g fill="${k === 'lion' ? '#81252a' : k === 'eagle' ? '#915d20' : '#ffe193'}">${marks}</g>
  </svg>`;
};
const row = (
  iconName: string,
  title: string,
  desc: string,
  act = '',
  label = '',
  disabled = false,
  tip = '',
) => `
  <div class="choice">${iconName.startsWith('colours-') ? fieldColour(iconName.slice(8) as Standard) : icon(iconName)}<div><h3>${title}</h3><p>${desc}</p></div>${act ? button(act, '', label, tip, 'minor', disabled) : ''}</div>`;
const badge = (iconName: string, label: string | number) =>
  `<span class="tag">${icon(iconName)}${label}</span>`;
const values = <T extends object>(obj: T) => Object.keys(obj) as (keyof T)[];
function rosterRow(g: Session, m: Soldier, roll?: Soldier[]) {
  const c = g.c;
  const health = m.struck
    ? m.struck + ' · ' + m.fallen
    : m.fallen
      ? 'Fell on ' + m.fallen
      : fit(c, m)
        ? gradeName(m)
        : m.ailing
          ? 'Sick'
          : 'Wounded';
  const quick = roll ? quickPosts(g, m, roll) : '';
  const line = `<button class="roster-row" data-action="person:${m.id}"><img src="${companyPortrait(c, m.company, m)}" alt="">
    <b data-xp="${m.xp} XP">${safe(m.name)}</b><span>${jobs[m.role]}</span><span class="${!m.fallen && !fit(c, m) ? 'blood' : ''}">${health}</span><span>${m.xp} XP</span>${icon('right')}</button>`;
  return roll ? `<div class="roll-entry${quick ? ' eligible' : ''}">${line}${quick}</div>` : line;
}
const viewPerson = (m: Soldier) =>
  `<button class="text-link" data-action="person:${m.id}">${safe(m.name)}</button>`;
function switcher(g: Session) {
  if (g.campReview) return '';
  return `<div class="switcher">${g.c.companies.map((_, i) => button('company:' + i, '', ranks[i] + '<small>' + g.b.groupStrength(g.b.squads[i]) + '</small>', 'Company ' + ranks[i], i === g.id ? 'active' : '')).join('')}</div>`;
}
function soldierActivity(p: Man, s: Squad, riders: boolean) {
  if (s.routing) return s.fleeing ? 'Fleeing' : 'Routing';
  if (p.prize) return '★ Elite bearer';
  if (p.target)
    return 'Aiming · ' + (p.target.troop ? troopName(p.target.troop) : strains[p.target.kind].name);
  if (p.sweep) return 'Sweeping fire';
  if (p.shot > 0) return p.combat ? 'In contact' : 'Firing';
  if (riders && (p.moving || p.pursuit || p.press)) return rideStatus(p);
  if (p.moving && p.ranged && p.recovery > 0 && !riders) return 'Reloading on foot';
  if (p.moving)
    return p.pursuit?.troop?.unit.retreat
      ? 'Chasing rout'
      : p.pursuit
        ? 'Pursuing'
        : riders
          ? 'Riding'
          : 'On the march';
  if (p.settle) return 'Forming · ' + p.settle.toFixed(1) + 's';
  if (riders) return s.fireMode === 'hold' ? 'Holding' : p.pursuit ? 'In contact' : 'Ready';
  if (!p.ranged) return jobs[p.man.role];
  if (p.recovery > 0) return p.recovery.toFixed(1) + 's to ready';
  return s.fireMode === 'hold' ? 'Holding' : 'Ready';
}
// The roll is live while the panel is open. Keep each follow button
// attached to its own soldier as other men fall or return to the ranks.
function updateRoll(g: Session, paper: HTMLElement) {
  const roll = paper.querySelector<HTMLElement>('details[open] .roll-live');
  if (!roll) return;
  const s = g.squad,
    riders = mounted(g.c.companies[s.id].arm);
  const rows = new Map(Array.from(roll.children, (node) => [node.getAttribute('data-man'), node]));
  const set = (node: Element, value: string) => {
    if (node.textContent !== value) node.textContent = value;
  };
  for (const p of s.men) {
    const id = String(p.man.id);
    let row = rows.get(id);
    if (!row) {
      row = document.createElement('div');
      row.setAttribute('data-man', id);
      row.innerHTML =
        button('watch:' + id, 'eye', safe(p.man.name), 'Follow this soldier', 'plain') +
        '<span></span><span></span><span></span>';
      roll.appendChild(row);
    }
    rows.delete(id);
    set(row.children[1], Math.ceil((100 * p.hp) / p.max) + '%');
    set(row.children[2], soldierActivity(p, s, riders));
    set(row.children[3], riders ? String(p.kills) : p.hits + ' / ' + p.attacks);
  }
  for (const row of rows.values()) row.remove();
}
function lineStatus(g: Session, riders: boolean) {
  const s = g.squad;
  const breakAt = Math.round(routThreshold(s)),
    support = Math.round(100 * lineSupport(s)),
    morale = Math.round(Math.max(0, Math.min(100, s.morale)));
  const state = s.routing
    ? 'Routing · ' + rallyPrompt(g)
    : s.marching >= s.men.length / 2
      ? riders
        ? 'Riding'
        : s.fightingMarch
          ? 'Marching fire'
          : 'Marching'
      : s.forming >= s.men.length / 2
        ? 'Forming line'
        : 'Steady';
  const summary = riders
    ? `${s.men.length} riders · ${s.men.filter((p) => p.pursuit).length} pursuing · ${s.men.filter((p) => (p.gallop ?? 0) > 0.52).length} galloping · ${s.men.filter((p) => (p.press ?? 0) > 0.55).length} swarmed`
    : `${s.ready} ready · ${s.firing} aiming · ${count(s.hits)} hits from ${count(s.shots)} shots`;
  return `<div class="line-status${s.routing || morale <= breakAt + 18 ? ' shaken' : ''}">
    <div><b>${state}</b> <span>Morale ${morale}%</span> <span>${(s.ralliedUntil ?? 0) > g.b.time ? 'Rally protection · ' + Math.ceil(s.ralliedUntil! - g.b.time) + 's' : 'Breaks at ' + breakAt + '%'}</span></div>
    <div class="resolve-track" style="--limit:${breakAt}%"><i style="width:${morale}%"></i></div>
    <div><span>${s.marching} moving · ${s.forming} forming · ${Math.max(0, s.men.length - s.marching - s.forming)} still</span>
    <span>${support ? '<b title="The more men standing in formation, the less morale they lose when hit.">−' + support + '% shock</b> · ' : ''}${s.men.length} on field</span></div>
    </div>
    <details class="returns"><summary>${summary}</summary>
      <div>${disciplineLine(s.discipline)}</div>
      <p class="caption">Choose a name to follow. The last column shows ${riders ? 'enemies slain' : 'hits / shots'}.</p>
      <div class="roll-live"></div>
    </details>`;
}
function command(g: Session) {
  const { c, id, fighting } = g,
    s = g.squad,
    co = c.companies[id];
  if (!s.men.length) return switcher(g) + '<p class="lead">No soldiers fit for duty in this company.</p>';
  const riders = mounted(co.arm);
  const mode = riders ? (s.fireMode === 'hold' ? 'Hold position' : 'Pursue') : fireModes[s.fireMode];
  const emitters = s.sources;
  const staff = s.men.filter((p) =>
    ['officer', 'sergeant', 'sapper', 'medic'].includes(fieldRole(p)),
  );
  const bearer = s.men.find((p) => fieldRole(p) === 'bearer');
  return (
    switcher(g) +
    `
    <div class="ribbon stats">
      ${badge('flag', steadiness(s).toFixed(1) + ' spirit/s')}
      ${badge('light', movement(c, s).toFixed(1) + ' m/s')}
      ${badge('shield', Math.round(100 * (1 - protection(c, s))) + '% resist')}
      ${badge('medic', Math.round(100 * recovery(c, s)) + '% survive')}
    </div>
    <p>${safe(co.name)} · ${s.reach.toFixed(1)}m ${riders ? 'pursuit · I toggles pursuit · Shift + G charges' : 'sight · ' + s.cycle.toFixed(2) + 's base cycle · ' + Math.round(100 * volleyPower(co) * (1 + s.support * 0.04)) + '% base volley power'}</p>
    <p class="caption">${mode}${s.position ? ' · ' + postTitle(s.position) + ' · ' + bonuses(s.position.kind, tier(s.position), s.position.path) : ''}${s.sheltered ? ' · Garrison cover +28%' : ''}${s.highGround ? '  ·  ' + s.highGround + ' adds 3.5m of sight' : ''}${s.marked ? '  ·  Priority target · ' + (s.marked.troop ? troopName(s.marked.troop) : strains[s.marked.kind].name) : ''}</p>
    <div class="ribbon target-rules"><small>Target first</small>${(Object.keys(priorities) as Priority[]).map((k) => button('priority:' + k, '', priorities[k], k === 'leaders' ? 'Officers, standards and the Marshal' : k === 'heavy' ? 'Field guns, Gravediggers and the Hollow Guard' : k === 'fast' ? 'Horsemen and Hounds' : 'Prefer the nearest enemy', k === s.priority ? 'primary' : 'minor')).join('')}</div>
    ${fighting && !riders && !battery(co.arm) ? '<div class="ribbon">' + button('melee', 'lance', 'Bayonets · F', 'Fix or remove bayonets. Reloads take 20% longer while fixed.', s.melee ? 'active' : '') + button('bayonet', 'lance', 'Charge · Shift + F') + button('brace', 'shield', s.steel?.mode === 'brace' ? 'Release · Shift + X' : 'Brace · Shift + X') + '</div><p class="caption">Right-click a target within 40 m, then charge. With no target, infantry rush the nearest enemy. A full run can pierce a second foe. Brace for 1.5 s to resist contact from the front, or all sides in square. Both orders suspend fire. Backspace cancels.</p>' : ''}
    ${fighting ? lineStatus(g, riders) : ''}
    <div class="ribbon">${button('support', 'eye', g.showSupport ? 'Hide support on field' : 'Show support on field', 'Toggle support radius • U', 'minor')}
      ${!fighting ? button('staff', 'book', 'Appointments', '', 'minor') + button('equipment', 'flag', 'Standards', '', 'minor') : ''}</div>
    ${trophyCount(s) ? '<p>' + icon('flag') + trophyBonus(trophyCount(s)) + ' · ' + s.keptColours + ' kept · ' + s.heldColours + ' in the field</p>' : ''}
    ${s.heldColours ? '<p class="caption">' + carrierDescription + '<br>' + s.men.filter(p => p.prize).map(p => safe(p.man.name)).join(' · ') + '</p>' : ''}
    <div><h4>Music & colours · ${commandRadius}m radius</h4>
    <p class="caption">Bonuses follow the musicians and bearers. Up to two drummers and two fifers can combine. Each distinct standard applies once. Routing companies stop sharing bonuses.</p>
    ${
      emitters
        .map((p) => {
          const m = p.man,
            src = c.companies[m.company],
            flag = standards[src.standard];
          return row(
            m.role === 'drummer' ? 'drum' : m.role === 'fifer' ? 'horn' : 'flag',
            ranks[m.company] +
              ' · ' +
              safe(m.name) +
              ' · ' +
              (fieldRole(p) === 'bearer' ? flag.name : jobs[m.role]),
            fieldRole(p) === 'bearer' ? flag.desc : jobsInfo[m.role],
          );
        })
        .join('') || '<p>No standards or music in range.</p>'
    }
    <h4>Company staff</h4>
    ${staff.map((p) => row(positions[p.man.role as Post].icon, jobs[p.man.role] + ' · ' + safe(p.man.name), jobsInfo[p.man.role] + (p.man.role === 'officer' && p.man.trait === 'inspiring' ? ' Inspiring • +0.45 morale per second.' : ''))).join('')}
    ${!s.officer ? '<p class="blood">Captain absent · volleys take 12% longer.</p>' : ''}
    ${s.fallenColours ? '<p class="blood">Colours down · ' + (s.routing ? 'Rally before recovery' : s.fallenColours.runner ? safe(s.fallenColours.runner.man.name) + ' is retrieving the flag' : `Move this company within ${colourRange(g.b, s).toFixed(1)}m of the flag`) + '</p>' : !bearer ? '<p class="blood">Colours absent. Check the muster book or hospital.</p>' : ''}</div>
`
  );
}
function staffDetails(g: Session) {
  const { c, id } = g;
  const roll = c.roster.filter((m) => m.company === id && !m.fallen);
  return (
    switcher(g) +
    `
    <p class="caption">The adjutant suggests men for open posts. Choose a name to inspect his service or appoint another man from the muster book.</p>
    ${commandTeam
      .map((job) => {
        const post = positions[job];
        const current = roll.filter((m) => m.role === job);
        const absent = job === 'officer' ? absentCaptain(c, id) : undefined;
        const vacancy = current.length < post.limit || !!absent;
        const next = vacancy ? nominee(c, id, job) : undefined;
        const active = current.filter((m) => fit(c, m));
        const candidate = next
          ? '<p class="nominee">Proposed · ' + viewPerson(next) + ' · ' + next.xp + ' XP</p>'
          : '';
        const list = current
          .map(
            (m) =>
              viewPerson(m) + (fit(c, m) ? '' : ' <span class="blood">Back day ' + m.returnDay + '</span>'),
          )
          .join(' · ');
        const label = next
          ? post.cost
            ? post.cost + ' crowns'
            : absent
              ? 'Replace'
              : 'Promote'
          : post.xp
            ? post.xp + ' XP needed'
            : 'No privates';
        const action = next ? 'post:' + job + ':' + next.id : '';
        return `<div class="choice staff-post">
        ${icon(post.icon)}
        <div><h3>${jobs[job]} <small>${active.length} / ${post.limit}</small></h3>
          ${list ? '<p>' + list + '</p>' : ''}
          <p class="caption">${jobsInfo[job]}</p>
          ${absent ? '<p class="blood">Replacing the wounded captain transfers command permanently.</p>' : ''}
          ${candidate}</div>
        ${vacancy ? button(action, '', label, '', 'minor', !next || !!appointment(c, next, job)) : badge('ok', 'Filled')}
      </div>`;
      })
      .join('')}
    <div class="ribbon center">${button('muster', 'book', 'Full roll', '', 'minor')}${button('command', 'flag', 'Bonuses', '', 'minor')}${button('hospital', 'medic', 'Hospital', '', 'minor')}</div>`
  );
}
function infirmary(g: Session) {
  const { c } = g,
    station = hospitals[Math.min(c.hospital, hospitals.length - 1)],
    next = hospitals[c.hospital + 1];
  const hurt = wounded(c).sort((a, b) => Number(!!a.curse) - Number(!!b.curse) || rounds(c, a, b));
  const ordinary = hurt.filter((m) => !m.curse).length;
  const left = treatmentLeft(c),
    able = Math.min(ordinary, left, Math.floor(c.stores / 2));
  const base = Math.round(
    100 *
      (0.42 +
        (c.baggage?.rank ? 0.08 * wardPower(c) : station.survival) +
        c.tech.hospital * 0.05 +
        trainedSurgeons(c)),
  );
  if (c.baggage && !standing(c, 'ward'))
    return (
      '<p class="blood">The field hospital was destroyed. Repair it to resume treatment.</p>' +
      button('camp', 'tent', 'Army camp')
    );
  return `<div class="aid-preview">${buildingImage('aid')}<p class="lead">Wounds heal in one or two nights. Treat a soldier for immediate duty or leave him to recover at no cost. The dead remain on the memorial.</p></div>
    ${c.baggage ? row('medic', station.name + ' · Level ' + c.hospital, base + '% base survival · ' + carePlan(c).beds + ' beds · ' + carePlan(c).bearers + ' teams · ' + carePlan(c).discharge + ' discharges at dawn.', 'expand', projectCost(c, 'ward') ? 'Upgrade · ' + projectCost(c, 'ward') + ' supplies' : 'Fully upgraded', !projectCost(c, 'ward') || projectCost(c, 'ward')! > c.baggage.supplies || !!g.practice) + button('camp', 'tent', 'Camp facilities', 'Manage beds, surgeons and bearers', 'minor', g.practice) : row('medic', station.name + ' · Level ' + c.hospital, base + '% base chance to survive a casualty before company surgeons and luck. ' + (station.beds + c.tech.hospital + 3 * (c.tech.rounds ?? 0)) + ' free beds at dawn.' + (next ? '<br><strong>Next · ' + next.name + '</strong> — +8 percentage points to survival and ' + (next.beds + c.tech.hospital + 3 * (c.tech.rounds ?? 0)) + ' beds.' : ''), 'expand', next ? 'Upgrade · ' + next.cost : 'Fully upgraded', !next || next.cost > c.stores)}
    ${quarantineLine(c)}
    <h4>Triage · ${hurt.length} in care ${Number.isFinite(left) ? ' · ' + left + ' immediate treatments left' : ''}</h4>
    ${
      studied(c, 'rounds')
        ? '<div class="ribbon">' +
          Object.entries(wardOrders)
            .map(([k, label]) =>
              button(
                'ward-order:' + k,
                '',
                label,
                'Applies to group treatment, dawn rounds and stretcher teams',
                wardOrder(c) === k ? 'primary' : 'minor',
              ),
            )
            .join('') +
          '</div>'
        : ''
    }
    <p class="caption">${wardOrder(c) === 'regular' ? 'Longest recoveries first, then experience.' : wardOrders[wardOrder(c)] + ' first, then longest recovery.'} Group treatment follows this list and skips isolation. A company surgeon adds 10 percentage points to survival.</p>
    ${ordinary ? '<div class="ribbon">' + button('discharge', 'medic', 'Treat ' + able + ' · ' + 2 * able + ' crowns', '', 'minor', !able) + '</div>' : ''}
    ${hurt.map((m) => row('medic', ranks[m.company] + ' · ' + safe(m.name), jobs[m.role] + ' · ' + gradeName(m) + ' · ' + m.xp + ' XP · ' + (m.ailing ? 'Sick · ' : '') + 'Returns day ' + m.returnDay, 'treat:' + m.id, m.curse ? 'Isolated' : 'Treat · 2', !!m.curse || !able)).join('') || '<p>No one is awaiting treatment.</p>'}`;
}

function muster(g: Session) {
  const { id, c } = g,
    co = c.companies[id];
  const group = c.roster
    .filter((m) => m.company === id && !m.fallen)
    .sort((a, b) => Number(b.role === 'officer') - Number(a.role === 'officer') || b.xp - a.xp);
  const active = available(c, id);
  const max = capacity(co.arm, c),
    cost = priceEach(co.arm, c);
  const amt = Math.min(freePlaces(c), max - strength(c, id), Math.floor(c.stores / cost), 5);
  const hurt = wounded(c)
    .filter((m) => m.company === id)
    .sort((a, b) => rounds(c, a, b));
  const last = c.history.at(-1);
  const back = last && last.night === c.night - 1 && last.hurt.length ? new Set(last.hurt) : undefined;
  const returned = back ? active.filter((m) => back.has(m.id)) : [];
  const due = hurt.filter((m) => !m.curse).sort((a, b) => a.returnDay - b.returnDay)[0];
  const officer = active.find((m) => m.role === 'officer');
  const absent = absentCaptain(c, id);
  const stats = arms[co.arm];
  const draft = fullDraft(c);
  const status = !draft.missing
    ? 'All companies full'
    : !allowance(c)
      ? closing(c)
        ? 'No replacements in Russia'
        : 'Draft exhausted'
      : !freePlaces(c)
        ? 'Expand the barracks'
        : !draft.count
          ? 'Insufficient crowns'
          : draft.orders.length +
            ' / ' +
            c.companies.length +
            ' companies · ' +
            draft.count +
            ' of ' +
            draft.missing +
            ' vacancies';
  const preview = draft.orders.map((r) => ranks[r.id] + ' +' + r.add).join(' · ');
  return `<div class="muster-fill"><div><strong>Entire regiment</strong><small>${status}</small></div>
    ${button('recruit-all', 'coin', 'Reinforce all' + (draft.count ? ' · ' + draft.cost + ' crowns' : ''), preview || status, 'primary', !draft.count || g.fighting)}</div>
    ${g.campReview ? '' : `<div class="switcher">${c.companies.map((_, i) => button('company:' + i, '', ranks[i] + '<small>' + available(c, i).length + '</small>', 'Company ' + ranks[i], i === id ? 'active' : '')).join('')}</div>`}
    <div class="bio"><img src="${companyPortrait(c, id, officer)}" alt=""><div><small class="eyebrow">${stats.name} · ${co.ribbons} nights held</small>
    <h2>${safe(co.name)} ${button('rename', 'edit', '', 'Rename company', 'plain')}</h2><p>${officer ? 'Capt. ' + viewPerson(officer) : absent ? 'Capt. ' + viewPerson(absent) + ' · wounded until day ' + absent.returnDay : 'No captain. Commission a regular from the roll.'}</p></div>
    <div class="bio-stats">${badge('people', active.length + ' fit')}${badge('medic', hurt.length + ' wounded')}${badge('coin', c.stores)}</div></div>
    <div class="ribbon">${button('recruit', 'plus', amt ? 'Enlist ' + amt + ' · ' + cost * amt + ' crowns' : !allowance(c) ? (closing(c) ? 'No replacements' : 'Draft exhausted') : !freePlaces(c) ? 'Expand barracks' : group.length >= max ? 'Full strength' : 'Enlist · ' + cost + ' crowns', 'Maximum ' + max + ' per company', 'minor', !amt)}
    ${button('treat-all', 'medic', 'Treat wounded', '2 crowns per soldier, up to available crowns', 'minor', !hurt.some((m) => !m.curse) || !treatmentLeft(c) || c.stores < 2)}
    ${c.route && !battery(co.arm) ? button('redistribute', 'people', 'Reassign', 'Rebalance survivors within one arm', 'minor') : ''}
    ${button('transfer', 'guard', 'Reform', 'Change company speciality', 'minor')}
    ${c.route && !g.campReview ? button('service', 'award', 'Service', 'Officers, transfers and honours', 'minor') : ''}
    ${g.campReview ? '' : button('staff', 'flag', 'Staff', 'Review vacancies and appointments • N', 'minor')}
    ${button('memorial', 'grave', 'Fallen', '', 'minor')}</div>
    ${co.honours.length ? '<p class="honours">' + icon('award') + co.honours.slice(-2).map(safe).join('   /   ') + '</p>' : ''}
    ${c.baggage && (hurt.length || returned.length) ? `<p class="caption">${icon('medic')} ${Math.max(0, max - strength(c, id))} vacancies · ${hurt.length} places held for recovery. ${due ? 'Next due on day ' + due.returnDay + ' · ' + viewPerson(due) + '. ' : ''}${returned.length ? 'Back on duty · ' + returned.slice(0, 3).map(viewPerson).join(', ') + (returned.length > 3 ? ' and ' + (returned.length - 3) + ' more' : '') : ''}</p>` : ''}
    <h4>Company roll · ${group.length} / ${max}</h4>
    <p class="caption">Hover a name or tap + to appoint. Sergeant · 10 XP. Captain · 12 XP.</p>
    <div class="roster">${group.map((m) => rosterRow(g, m, group)).join('') || (closing(c) ? (battery(co.arm) ? '<p>No surviving crews. New guns cannot reach Russia.</p>' : '<p>No survivors. Open Reassign to post other privates here.</p>') : '<p>No men remain in this company. Enlist new soldiers to restore it.</p>')}</div>`;
}
function person(g: Session) {
  const c = g.c;
  const m = c.roster.find((m) => m.id === g.person)!;
  const co = c.companies[m.company];
  const duty = fit(c, m);

  const title = m.struck
    ? (m.struck === 'desertion' ? 'Missing on the march' : 'Died of ' + m.struck) + ' · Day ' + m.fallen
    : m.fallen
      ? 'Fell at ' + maps[fieldIndex(c, m.fallen)].name + ' on night ' + m.fallen
      : duty
        ? gradeName(m)
        : (m.curse ? 'In isolation until day ' : m.ailing ? 'Sick until day ' : 'Wounded until day ') +
          m.returnDay;
  const promotions = commandTeam;
  const previous = absentCaptain(c, m.company);
  return `<div class="bio"><img src="${companyPortrait(c, m.company, m)}" alt=""><div><small class="eyebrow">${ranks[m.company]} · ${safe(co.name)} · ${jobs[m.role]}</small>
    <h2>${safe(m.name)}</h2><p>${safe(m.home)}, age ${m.age} · Joined day ${m.joined}</p><p class="honours">${title}</p></div></div>
    <div class="ribbon stats">${badge('moon', m.served + ' nights')}${badge('skull', m.kills + ' slain')}${badge('star', m.xp + ' XP')}${badge('medic', m.wounds + ' wounds')}${badge('flag', m.morale + '% morale')}</div>
    ${m.shots ? '<p class="caption">' + m.shots + ' shots · ' + m.hits + ' hits · ' + Math.round((100 * m.hits!) / m.shots) + '% hit rate</p>' : ''}
    <div class="experience"><div class="ribbon stats">${thresholdsFor(m)
      .map(
        (v, i) =>
          '<span class="' +
          (v <= m.xp ? 'earned' : '') +
          '">' +
          gradeName(m, i) +
          ' <small>' +
          v +
          '</small></span>',
      )
      .join(
        '',
      )}</div><p class="caption">+2 XP per kill, +${4 + commissioned(c, 'school')} for surviving a successful defence. Each grade improves health, accuracy, power and drill.</p></div>
    ${!duty || g.b.state === 'over' ? '' : !g.b.onField(m.company) ? '<p class="caption">In reserve at camp</p>' + (g.fighting ? '' : button('field-party', 'flag', 'Choose field party', 'Review the companies taking the field', 'minor')) : g.b.squads[m.company]?.men.some((p) => p.man.id === m.id && p.hp > 0) ? button('watch:' + m.id, 'eye', 'Find on field', 'Leave the book and follow this soldier · Esc to stop', 'minor') : '<p class="caption">Away from the line</p>'}
    ${row('light', m.trait[0].toUpperCase() + m.trait.slice(1), traits[m.trait])}
    ${row('guard', jobs[m.role], jobsInfo[m.role])}
    ${servicePath(c,m)}
    ${personalDetails(c, m)}
    ${m.deeds.length ? '<h4>Service history</h4>' + m.deeds.map((d) => '<p>' + safe(d) + '</p>').join('') : ''}
    ${m.curse ? button('hospital', 'medic', 'Treat black fever', '', 'primary') : !m.fallen && !duty ? button('heal', 'medic', 'Treat now · 2 crowns', '', 'primary', !treatmentLeft(c) || c.stores < 2) : ''}
    ${
      duty && m.role !== 'officer'
        ? `<h4>Appointments · ${c.stores} crowns</h4>
    ${previous ? '<p>Capt. ' + safe(previous.name) + ' returns on day ' + previous.returnDay + '. Naming a successor now permanently transfers command.</p>' : ''}
    ${promotions
      .filter((job) => job === 'officer' || m.role === 'private')
      .map((job) => {
        const reason = appointment(c, m, job);
        const p = positions[job];
        return row(
          p.icon,
          jobs[job],
          jobsInfo[job],
          'appoint:' + job,
          reason ||
            (p.cost ? p.cost + ' crowns' : job === 'officer' && previous ? 'Take command' : 'Promote'),
          !!reason,
        );
      })
      .join('')}`
        : ''
    }
    ${!m.fallen && m.role !== 'officer' && m.role !== 'private' ? row('line', 'Return to the ranks', 'Give up this post and keep all XP. Crowns are not refunded.', 'stand-down', 'Stand down') : ''}`;
}
function aftermathActions(g: Session) {
  const { c } = g;
  if(c.route?.survival)return '<div class="ribbon center">'+button('leave-siege','back','Battles')+button('retry','flag','Play again','','primary')+'</div>';
  const ending = c.status === 'victory',
    defeated = c.status === 'defeat';
  if (ending && c.route?.custom && !g.practice)
    return (
      '<div class="ribbon center">' +
      button('new', 'reset', 'Play again') +
      button('editor', 'edit', 'Campaign editor', '', 'primary') +
      '</div>'
    );
  if (ending && !g.practice && itinerary(c).solo)
    return (
      '<div class="ribbon center">' +
      button('title', 'home', 'Main menu') +
      button('new', 'reset', 'Play again') +
      button('chapters', 'book', 'Chapters', '', 'primary') +
      '</div>'
    );
  const actions = g.practice
    ? button(
        'leave-siege',
        'back',
        g.b instanceof RedMill
          ? 'Main menu'
          : c.route?.custom && !g.replay
            ? 'Return to editor'
            : g.originalCountry === 'belgium' && !g.replay
              ? 'Hundred Days'
              : 'Return to campaign',
        '',
        'minor',
      ) + button('retry', 'flag', c.route ? 'Replay battle' : 'Replay siege', '', 'primary', !g.checkpoint)
    : (defeated && c.route?.custom ? button('editor', 'edit', 'Campaign editor', '', 'minor') : '') +
      (canWithdraw(c)
        ? button('loire', 'wagon', 'Withdraw to the Loire', 'Accept this defeat and save the survivors.')
        : defeated || ending
          ? button('new', 'reset', 'New campaign', '', 'minor')
          : '') +
      (defeated
        ? button('refit-retry', 'tent', 'Refit in camp', 'Spend your rewards before deploying again', '', !g.checkpoint) +
          button('retry', 'flag', c.route ? 'Retry battle' : 'Retry night', '', 'primary', !g.checkpoint)
        : button(
            ordered(c) ? 'march-orders' : 'next',
            'sun',
            ordered(c)
              ? 'March orders'
              : ending
                ? c.route?.grand
                  ? 'Endless march with veterans'
                  : 'Continue in endless mode'
                : c.route
                  ? !c.route.custom && c.night < campaignLength(c)
                    ? 'March to ' + safe(stageAt(c.night + 1, c).name)
                    : 'Return to camp'
                  : 'Dawn of day ' + (c.night + 1),
            '',
            'primary',
          ));
  return `<div class="ribbon center">${actions}</div>`;
}
function report(g: Session) {
  const c = g.c,
    r = c.history[c.history.length - 1],
    star = c.roster.find((m) => m.id === r.star);
  const ending = c.status === 'victory' && !g.practice,
    created = ending && c.route?.custom,
    book = itinerary(c),
    grand = ending && c.route?.grand && !created,
    fate = !g.practice ? outcome(c) : undefined,
    waterloo = !g.practice && waterlooDay(c) === c.night,
    crown = fate === 'empire' && (waterloo || grand),
    loire = grand && (!book.solo || fate === 'loire'),
    defeated = c.status === 'defeat';
  const practiceWin = g.practice && !g.replay && waterlooDay(c) === c.night && !defeated;
  const heading = practiceWin
    ? 'Victory at Waterloo'
    : waterloo
      ? defeated
        ? 'Waterloo is lost'
        : 'The French Empire is restored'
      : crown
        ? 'The Guard enters Paris'
        : defeated
          ? r.orders?.withdrawal
            ? 'The army withdrew'
            : r.outcome === 'routed'
              ? 'The regiment broke'
              : r.outcome === 'fallen'
                ? 'The regiment fell'
                : 'The line broke'
          : created || (grand && book.solo && !loire)
            ? 'Campaign complete'
            : loire
              ? 'The colours reach the Loire'
              : ending
                ? 'The crossing is safe'
                : r.orders?.decisive
                  ? 'Objective secured'
                  : 'The line held';
  const summary =
    r.orders?.decisive && !defeated
      ? 'Orders fulfilled at ' + safe(maps[g.b.map].name) + ' · ' + safe(r.orders?.note ?? '')
      : practiceWin
        ? 'Practice complete. Win here in the Hundred Days or Grand Campaign to restore the Empire and march on Paris.'
        : waterloo
          ? defeated
            ? 'Retry your deployment, or keep these losses and lead the survivors to the Loire.'
            : 'You won Waterloo as Napoleon. Paris recognises your rule. Lead the Guard home to the Tuileries.'
          : crown
            ? 'The tricolour flies over the Tuileries. Napoleon rules France again. ' +
              safe(c.name) +
              ' has completed all ' +
              campaignLength(c) +
              ' battles.'
            : fate === 'loire' && ending
              ? 'Waterloo was lost. ' + safe(c.name) + ' saved the colours and the survivors on the Loire.'
              : defeated
                ? r.outcome === 'withdrew'
                  ? 'You gave the withdrawal order.'
                  : r.outcome === 'routed'
                    ? r.campLost
                      ? 'The camp fell and the last companies fled the field.'
                      : 'No company rallied in time to hold the field.'
                    : r.outcome === 'fallen'
                      ? 'No troops remained fit to fight.'
                      : 'The position fell. Your last deployment is still available.'
                : created || (grand && book.solo)
                  ? safe(c.name) +
                    ' has completed ' +
                    safe(campaignTitle(c)) +
                    ' · ' +
                    campaignLength(c) +
                    ' fields.'
                  : loire
                    ? safe(c.name) + ' has come through ' + campaignLength(c) + ' battles since Valmy.'
                    : ending
                      ? 'The colours of ' + safe(c.name) + ' have reached the far bank.'
                      : r.campLost
                        ? g.practice
                          ? 'The camp fell. Your regiment kept the field.'
                          : 'Your regiment held despite the loss of camp. Rebuild before the next battle.'
                        : r.breach
                          ? 'Enemy troops reached the convoy. The survivors are moving again.'
                          : 'Every wagon made it through.';
  return `<div class="result ${crown ? 'entree' : ''}">
    ${crown ? '<div class="tuileries"><img alt="Tricolours and the Guard at the Tuileries" src="' + palace() + '"><strong>' + (waterloo ? 'Waterloo · 18 June 1815' : 'Paris · July 1815') + ' · ' + (book.solo ? 'Hundred Days' : 'Grand Campaign') + '</strong></div>' : ''}
    <div class="dispatch-title"><div class="medallion">${icon(defeated ? 'grave' : ending || crown ? 'crown' : 'flag')}</div>
    <div><h2>${heading}</h2>
    <p>${summary}</p></div></div>
    ${!g.practice?prizeBook(c):''}
    ${strengthPanel(r)}
    ${waterloo && crown ? '<p class="decree">' + icon('crown') + ' Imperial grant · 181 crowns and 10 renown included · Waterloo honour for every company that held</p>' : ''}
    <div class="dispatch-awards">
    ${star ? `<div class="commendation"><img src="${companyPortrait(c, star.company, star)}" alt=""><div><small class="eyebrow">Mentioned in dispatches</small><h3>${safe(star.name)}</h3><p>${ranks[star.company]} Company · ${count(r.starKills)} slain${star.fallen ? ' · Posthumous award' : ''}</p></div></div>` : ''}
    ${r.seals && r.won ? '<div class="postscript">' + (r.seals.trial === 'standard' ? medals(r.seals.honours) : '<b>' + trials[r.seals.trial].name + ' complete</b>') + '<p class="caption">' + (g.practice && !g.replay ? 'Practice battle · Campaign unchanged' : r.seals.bonus ? (g.replay ? 'New honours · +' + r.seals.bonus + ' crowns sent to camp' : 'Honours earned · ' + r.seals.bonus + ' crowns included below') : 'No new honours') + '</p></div>' : ''}
    </div>
    ${r.won && !g.practice ? `<p class="bounty">${badge('coin', '+' + count(r.stores) + ' crowns')}${badge('star', '+' + r.glory + ' renown')}</p>` : ''}
    ${defeated && !g.practice && g.checkpoint ? `<p class="bounty">${badge('coin', '+' + count(r.bounty ?? 0) + ' crowns')}${badge('star', '+' + count(r.companies?.reduce((sum, co) => sum + co.xp, 0) ?? 0) + ' soldier XP')}</p>
    <p class="caption">Retry with your original force and defences. Keep combat XP, training, bounties and recovered supplies up to capacity. Field purchases reset.</p>` : ''}
    ${fieldReturns(c, r, !!g.practice)}
    ${returnLine(r)}
    ${grand ? button('journal', 'book', book.solo ? 'Campaign journal · ' + safe(campaignTitle(c)) : 'Campaign journal · Valmy to ' + (crown ? 'Paris' : 'the Loire'), 'Review the record and find your earliest veterans', 'plate-button') : ''}
    ${c.guard && (waterloo || grand) ? button('guard-roll', 'crown', 'Inspect the Guard · Veterans and losses', '', 'plate-button') : ''}
    ${!g.practice && russianStop(c) >= 0 ? button('plate', 'scout', 'The Russian march · View strength map', 'See the full line of advance and retreat', 'plate-button') : ''}
    ${guardAction(g, r)}
    ${fieldNotes(c,r.citations)}
    ${citationLine(c, r.citations)}
    ${requiem(c, r.curse)}
    ${companyBook(r)}
    <div class="roll-calls">${names(g, r.hurt, 'Wounded')}${names(g, r.lost, 'In memoriam')}</div>
    ${
      ending
        ? `<section class="campaign-roll"><strong>${safe(campaignTitle(c))}${grand && !book.solo ? ' · 1792–1815' : ''}</strong>
      <div><b>${c.history.length}</b> ${c.route ? 'battles' : 'nights'}</div>
      <div><b>${count(c.history.reduce((a, b) => a + b.kills, 0))}</b> enemies slain</div>
      <div><b>${count(c.roster.filter((m) => m.fallen && m.struck !== 'desertion').length)}</b> on the memorial</div>
    </section>`
        : ''
    }
    </div>`;
}
const manual = (g: Session) => `
  ${matchMedia('(any-pointer: coarse)').matches ? row('flag', 'Touch controls', 'Tap a company, then tap ground to move. Double-tap ground in battle to run. Tap Group to add or remove companies, then give them one order. Tap Front and drag to draw a line. Reverse the drag to face the other way. Drag empty ground to pan, pinch to zoom and twist to rotate. Slide two fingers up for an overhead view or down for a lower angle. Choose Line or Square for formation. Tap the fire mode to cycle it.') : ''}
  <p class="lead">Keep the enemy from reaching the wagons at the southern edge of the field. The Grand Campaign takes one army through four chapters and 180 battles. Each standalone campaign and Seven Nights has its own save.</p>
  ${g.c.route ? row('tent', 'Headquarters', 'Camp and Review army share the same eight books. Select Parade east of the stables to inspect a company. Use the arrows or company numbers to change it. Drag to turn and scroll to zoom. Camp returns to your buildings. Review remembers your place until the next battle.') : ''}
  ${g.c.route ? row('book', 'Review army', 'Use Muster to reinforce the whole regiment and Staff to fill vacancies. A soldier’s Back button returns you to the same row. Choose Skills, Gear, Banners or Hire under the parade. On detachment orders, choose your companies before deployment. The rest stay in camp to train.') : ''}
  ${g.c.route ? row('fort', 'Houses and walls', 'Select one infantry company. Right-click a house to post riflemen at the windows with 40% cover. Fire or collapse drives them out. Right-click a rampart to raise ladders. A company crossing a wall cannot fire while it climbs. Drag a line to move past a house without occupying it.') : ''}
  ${g.c.route ? row('wagon', 'Bridges and roads', 'Cannon hits can break a timber span. Orange crosses on the map mark closed passages. Cover the bank to speed repairs. At the Berezina, protect both engineer parties to get the column moving.') : ''}
  ${row('crown', 'The Hundred Days', 'At the end of the Early Republic up to 96 veterans enter Guard service. They return at Charleroi. At Waterloo, choose one sector for the Guard. When half the veterans you sent reach it, they rally nearby troops. Victory restores the Empire and opens Paris. If defeated, retry or accept your losses and withdraw to the Loire.')}
  ${row('growth', 'Company sheet', 'Click the selected company’s name or press L with Shift. Click the gold + on a card to spend points. Selecting a company leaves its orders visible. Each company earns stat points on its own kills. Earn a tree point every three levels in Grand Campaign and every two elsewhere. Grand Campaign infantry reach level 900. Cavalry and artillery reach 850. Each stat takes 150 points and each skill has 15 ranks. Shift-click to spend up to 10 points at once. Continue in endless mode to keep earning levels with your veterans. Equip a heroic ability for free from level two and press Shift + G during battle.')}
  ${g.c.route ? row('flag', 'Captured colours', 'A soldier needs 4 seconds at the flag and can carry only one standard. An enemy standard makes its bearer elite until he drops it. He deals 2.5× damage, takes half combat damage, gains 25 points of aim and reloads 50% faster. Each flag adds 3% damage and 0.25 morale per second to its company, even in future battles until you trade it. Companies can send up to five soldiers for separate flags and supplies. Runners wait for a gap before leaving, then press on even if a swarm closes in. Escorts guard them and take over if they fall. Keep it safe until victory for experience and renown. In Colours, keep trophies to train reserves or trade three of a kind or one of each arm. Regular, veteran and elite flags bring 5, 8 and 12 supplies plus 1, 2 and 3 crowns respectively. Max sets previews the largest sale that fits in your wagons. Sold flags stay in the register.') : ''}
  ${row('wheel', 'Artillery service', 'New Grand Campaign batteries earn ten promotions on the infantry schedule. After that, each promotion requires three times as many kills for 6, 12 and 24-pounders. Combined speed and damage bonuses have diminishing returns for these batteries.')}
  ${row('fort', 'Defences · Y', 'Choose a company, build its position and press Garrison or right-click the courtyard. The bonus starts when most of the company arrives. Click the position for upgrades or move the company out. Walls III opens the first path. Choose another specialty at rank IX. Firing steps cost 6 crowns each for three raised rows. The position keeps its upgrades through rank XII.')}
  ${row('coin', 'Bounties', 'Sixteen bounty marks pay one crown immediately in Russia, five in Seven nights. The lost yield one mark, Hounds two, the Hollow Guard three, Gravediggers five, officers ten and the Marshal fifty. Keep what you do not spend. B opens field construction. Time keeps running until you pause. Repair, build and salvage away from the dead.')}
  ${g.c.route ? row('flag', 'March orders', 'Choose a pace and wagon priority after each victory. Rest helps men recover. Forced marches spare supplies at a cost in readiness. Sending aid and keeping allied promises improves reputation and brings supplies. Camp → March lists the local rule, draft and winter kit. Fund one of two local services for the rest of the chapter. Pay once per rank. The price depends on remaining battles and reputation. Each new theatre keeps half your reputation gain or loss.') + row('scout', 'The Russian march', 'On the chart, ochre marks the advance and black the retreat. Band width records the number fit at deployment. Hatching shows the unfinished route. The cold at each stop affects losses. No companies, guns, specialists or replacements can join you in Russia. Use Service → Reassign to even the ranks or fill one company from the others. Men keep their XP and equipment stays with its company. In the Grand Campaign, recruiting resumes in Saxony.') : ''}
  ${row('horse', 'Reinforcements', 'Hire new companies at camp between battles. Shift + R opens reinforcement orders when drafts are available. In the campaigns, infantry start at 120. In Seven nights, they start at 40. Each barracks adds 216 or 64 places respectively and three field works and travels with you as long as it survives. Wounded soldiers keep their places. Add recruits to a company or hire infantry, cavalry or a battery. New recruits arrive by the rear road. Select a battery to buy guns and crews individually up to eight. Shift + J sends the selection to the medical tent to heal, draw available replacements and return to its post. A new order overrides the return. Riders pursue nearby enemies and return. Hold fire keeps them in place. Only bridges cross the river.')}
  ${row('flag', 'Equipment', 'K opens gear. Upgrade an item, outfit a whole company, or use the top row to upgrade one item for an entire arm. Next issue buys all levels up to the next model. Click a name to inspect progress. Buy a standard or earn one by holding nights. Only a living bearer can share the bonus.')}
  ${row('sun', 'Morning · Prepare', 'Choose a free expedition each day. Use crowns to enlist soldiers or build, and spend renown on traditions. The expedition is optional.')}
  ${row('flag', 'Afternoon · Form the line', 'Left-click a soldier, flag or portrait, or drag a box. Click empty ground to clear. Shift-click a portrait to select every card in between. Ctrl or Command-click toggles one card. Shift adds or removes companies on the field. Right-click to move. Drag with the right button to form a front. Reverse the drag to face the other way. On touchscreens, tap a unit, then its destination.')}
  ${row('lance', 'Infantry · Bayonets', 'Shift + Shift + G charges a marked or nearby enemy within 40 m. Longer runs build momentum and tire the company. Shift + X braces or releases. Bracing takes 1.5 s and suspends fire. Form square for all-round cover in melee.')}
  ${row('line', 'March orders', 'Shift and right-click to queue. Backspace halts selected companies. Riders hold here until you press I, mark an enemy or use Charge (Shift + G). O restores selected companies. Camp → Form army resets the entire line. Deploy on the blue side and leave the red arrival zone clear. Click the minimap to travel or right-click it to order a march.')}
  ${row('people', 'Control groups', 'Digits 1–9 then 0 select unit types in card order. F1–F9 select individual companies. Ctrl or Command with a digit saves a custom group. Double-tap to centre. Save an empty selection to restore the default. Ctrl or Command + A selects everyone. Option or Alt with I, C or A selects all infantry, cavalry or artillery.')}
  ${row('scout', 'Marching and morale', 'At will, infantry slow to 60% pace in contact (90% when flanked, attacked from behind or scattered), aim at 30% speed and reload at 25% speed. Moving fire is less accurate. Use Hold fire for a fast advance. Volley and artillery wait for a halt. Backspace stops the selected companies. Moving troops take 25% more damage from direct small-arms hits. Steady companies break at 10% morale, rising to 24% on the move. Companies have 30 seconds to recover after rallying before they can break again.')}
  ${row('flag', 'Rallying the line', 'A broken company falls back. Surviving colours, musicians, officers, sergeants, veterans and nearby standards help it rally and return to its post. A rallied company cannot break again for 30 seconds. Select it to see the next chance. G calls the men back early. If the whole regiment breaks, rally within ten seconds. If your deployed camp falls, broken companies flee. Detached companies can still rally around the colours.')}
  ${row('horse', 'Cavalry', 'Hussars and cuirassiers chase retreating troops inside their pursuit radius and return to formation. Backspace calls a halt. Use I to release them. Make room to ride through scattered undead. Crowds slow horses and can overwhelm them.')}
  ${row('flag', 'Allied wings', 'On broad fronts, nearby regiments in teal guard the flanks under their own officers. Watch the minimap or press Shift+Tab to see where they need help. They have their own casualties and earn no XP for your men.')}
  ${row('aim', 'Attack ground', 'With a stationary battery, choose Attack ground or Shift + B, then click a point. Crews keep firing until you change orders or ammunition. Backspace halts the bombardment. You can also right-click an enemy camp with artillery.')}
  ${row('wheel', 'Captured guns', 'Select infantry and right-click each abandoned gun. A different soldier goes to each carriage, even inside the enemy arrival zone. Shift + right-click picks a gun under an enemy. Keep it clear for 2½ seconds. Recovered guns move and fire with the company. Backspace recalls crews still on the way. Enemy infantry can take guns too. Spike disables your guns permanently after 4 seconds. Click again to cancel.')}
  ${row('aim', 'Frozen lakes', 'Ice is passable until a cannonball breaks through. A battery can right-click bare ice to fire one round. Right-drag to move across it. Anyone caught on a new opening can be lost. Survivors find a way around.')}
  ${row('book', 'Company reports', 'After the battle, open Company reports or visit Camp → Journal. Choose Morale to see when men fell, including those who recovered. Select Routs to see who broke most often. Select Company to restore card order.')}
  ${row('aim', 'Individual fire', 'Soldiers choose targets, turn, aim and fire independently. A moving creature can dodge a shot or intercept another. Right-click a creature to prioritise it when in range. New march orders clear this priority. Pause to see who is aiming where. P opens the live roll. Check the morale bar, press Backspace to halt or G to rally, and press P to close.')}
  ${row('skull', 'The rising', 'At Borodino the fallen stir, heave themselves upright and attack both armies. In later Grand Campaign battles, large French armies face red-plumed columns of Hollow Guard. Officers and the Marshal speed the nearby dead and halve small arms damage to the Guard. Select Officers to break their protection, or Heavy to target the Guard with artillery.')}
  ${row('aim', 'Target first', 'Use P to set the displayed company’s preference, or Shift + I to cycle it for the selection. Fast favours horsemen and Hounds. Heavy favours field guns, Gravediggers and the Hollow Guard. Officers includes standards and the Marshal. A manual mark takes priority until it falls. Soldiers always defend themselves in close combat. Orders set in camp carry over.')}
  ${row('eye', 'Follow a soldier', 'Double-click a soldier to follow him. You can also select a name from the live roll under P, or choose Find on field in his service record at camp. Orbit or zoom to inspect the action. Pan to detach. Esc or the nameplate returns you to the previous view.')}
  ${g.b.orders ? row('wagon', 'Field service', 'Select a company and open the wagon beside its orders. At half stock a cart sets out automatically. Priority moves a company to the front of the queue. Ride or march past abandoned baggage to pick up ammunition and supplies. A soldier leaves the formation to collect nearby supplies or secure a standard in 4 seconds. Protect the soldier carrying it from enemies on the way back. Exchange sets at Camp → Colours. A destroyed wagon park stops dispatches.') + row('horse', 'Reserves and fatigue', 'Choose Reserve on a rested company. It automatically exchanges positions with a tired, scattered or empty company of the same arm within 65 m. A fresh march order cancels reserve duty. Rest out of contact or at the medical tent to regain stamina. Captains, drums and banners help cohesion.') + row('scout', 'Field conditions', 'Smoke and fog reduce sight. Dense friendly ranks screen one another. Rain turns trampled ground to mud. Flank and rear attacks shake the ranks more, except in square or under cover in a defensive post.') : ''}
  ${row('horn', 'Fire orders', 'I cycles between At will, Volley and Hold fire. At will adds two full infantry firing ranks at normal damage. Campaign infantry start on Volley, which adds one firing rank. Eligible ranks fire together for a power bonus. Neither changes rank training. Hold fire keeps the company in close combat only. During battle V toggles Volley and J toggles Hold fire.')}
  ${row('scout', 'Tactical map', 'Tab toggles unit outlines. Selected troops keep a white edge. Shift+Tab shows the approaches. Hover a bridge or height for details. Amber squares on the minimap mark enemy guns. Marching on roads is 22% faster. Ice and mud slow both armies. Bring a company’s centre to a flagged hill to gain 3.5m of sight.')}
  ${row('star', 'Optional missions', 'Open Orders for the assignment on this field. Shift+O shows the orders, sends an escort home or recalls the company after success. The reward and honour are optional.')}
  ${row('moon', 'Night · Hold the convoy', 'Your companies fight automatically. Watch the red arrow on the map. Move reserves to the next approach. From night two a red circle warns where more dead will rise. A breach costs convoy integrity. Losing the convoy or all three main camp buildings stops rallies. You can still win by keeping troops in the fight, then rebuild at camp.')}
  ${row('drum', 'Command', 'Time runs through menus and orders. Select a company to see its firing arc. Hold Space for all companies, contour lines and routes. Gold arcs show your selection, blue arcs show other companies. The arc shows the company’s front and typical reach. Individual soldiers can turn and visibility still matters. Riders show their pursuit radius. Comma slows time and period speeds it up through pause, ½×, 1× and 2×. Semicolon pauses or resumes. Shift + comma opens Field Service. Shift + G triggers Surge for selected companies. G restores morale and recalls companies while camp stands. A square reduces damage in a crowd. A longer line covers a wider approach.')}
  ${row('medic', 'Look after your men', 'Soldiers gain experience through service. Fallen soldiers are gone for good. Wounded men miss one or two nights unless treated. A captain steadies the ranks. A wounded captain returns to command unless you appoint a successor. Gold chevrons on each card show its average grade.')}
  ${row('flag', 'Staff and colours', 'Open Skills → Command to hire a specialist for one company or an entire arm. On Parade, open Colours → Banners to buy or raise colours. Use N in camp to promote existing veterans. Press P to check the sources of your bonuses, or U to see them on the field. Musicians and standard-bearers can benefit multiple companies. Keep them within 16m of the company centre. Officers and sergeants lead their own ranks. Specialists on the hospital roll cannot serve until they recover.')}
  ${row('star', 'Veterancy and kit', 'Each kill earns 2 XP. Survive a successful defence for 4 more, plus 1 for each funded rank of the Veteran school. Spend crowns on equipment in Kit. Standards unlock after one, two and three nights held. New recruits inherit company equipment and start with zero XP.')}
  ${g.c.route ? row('grave', 'Black fever and the dead', 'Send a company to a violet circle and hold five seconds to seal it. A late arrival can still stop the remaining dead. Fire in a village or a patrol near its doors can wake it. Fallen soldiers can rise alone. Sustained cannon fire may draw a horde from a side road. A white flag offers 30 seconds to fight the dead together. Cut down black standards to scatter their files. The wounded may carry black fever. Get them to a hospital bed before a shade appears. Isolation tents buy time and clear cases at dawn.') : ''}
  ${row('hammer', 'Field works', 'Press Y for Defences. Right-click successive posts to draw barricades, ramparts or abatis. Left-click to finish. For individual buildings, click to place, Q / E to rotate and right-click to finish. Use dry ground or a bridge. Repair damaged sections between nights. Salvage refunds new work and half the remaining value of older work. Moving villages returns half the value left.')}
  ${row('gate', 'Gatehouses', 'Press B to build a gatehouse. Link barriers to either end under Defences. Gates lift for marching troops and drop when clear. Click in battle to hold one open, then click again for automatic operation. Closed gates and towers block shots. The dead can pass under a raised gate.')}
  ${row('fort', 'Redoubts', 'Right-click the courtyard with one company selected to send it inside. The walls stop enemies, but the rear gate stays open. Cover reduces harm by 28% and boosts morale. Repair an inherited redoubt or open Defences to build one. Each firing step adds a raised rank around all four walls. Three ranks fit 138 infantry with the rear gate clear. Abandoning inherited ruins yields no crowns.')}
  ${row('tent', 'Army camp', 'Between battles, spend supplies on wagons, barracks, medical staff, the workshop and rear defences. Pick rations for the army. Victories bring fresh stores. Complete the optional mission for 8 extra supplies. Facilities can be destroyed. Repair them in camp.')}
  ${row('fire', 'Restless dead', 'Green lights warn of 36 bodies within 5 m, including 12 within 2.5 m. Once awake, infection spreads through scattered bodies. In Russia, blue piles wake 4 seconds after troops come within 9 m. Dense piles spread and raise groups faster. Zombies raised from bodies hunt visible troops within 5.5 m and investigate fighting within 8 m. About seven in ten stay within a few metres. Others roam farther. Some form ragged ranks and fire a poorly aimed volley. Riders rise on foot. You can clear the field without hunting these stragglers. The dead can rise again after 6 seconds. Only the very centre of an explosion destroys bodies or breaks a mound. Splash still hits nearby enemies. Violet rot can turn a soldier within 5 m after 12 seconds, or a wounded one in 6. Move out or get them onto a stretcher. Buy Torches under Gear for an infantry company. Select it in battle, choose Torch (T) and tap the ground or a building. You can also right-click a glow. The nearest available soldier moves within throwing range. Research Torches to extend the range from 12 to 20 m, burn hotter, resist rain and scatter fire pots. Different soldiers can handle separate orders. Fire spreads through bodies and destroys dropped supplies and colours. Friendly fire is off. Stretcher crews can still be hurt if they walk through flames. Deeper layers burn longer. Horse carcasses burn three times as long. Showers pause. Heavy rain slows fire through piles, keeps flames from crossing gaps wider than 1.1 m and reduces incendiary ignition radius by 45%. Zombies burn for 4 seconds in dry weather or 1.25 seconds in rain after leaving the flames. Water puts them out. Buildings burn down in about 10 seconds.')}
  ${g.c.route ? row('fire', 'Blue Flame', 'In Camp → Research → The outbreak, study Missing rolls, then Blue Flame. Infantry with Torches carry both. Shift + T burns active zombies without harming bodies, buildings, or living troops. Use T to burn a pile.') : ''}
  ${row('medic', 'Evacuation', 'Stretcher teams take the nearest safe wounded to a bed. They and the flag and supply parties avoid zombie crowds and try again when the way clears. Lost teams take 18 seconds to replace, then one every 10 seconds. Put down a risen comrade to let the crews save him. Friendly fire is off. Your shots pass through your own stretcher crews. Enemy shots, open flames and the dead can bring down a team. Leave room in the casualty’s company. After treatment, soldiers march back to their own company. Click the bed count to see the tent. Shift + J or a right-click on the tent sends selected companies to recover and return to post.')}
  ${g.c.route ? row('returned', 'Stretcher post', 'Research Field nursing and choose a company in Camp → Hospital. Select one company and click Rescue to put the post at its current position. Click again to clear. Hold Space to see the area. Two trips in three favour this area. Every third trip goes to the nearest safe casualty anywhere.') : ''}
  ${row('medic', 'Aid posts', 'Research Field nursing in camp to build aid posts. Each adds at least four beds. Treatment takes eight seconds longer than in the rear tents. Injured soldiers within 8m heal after three seconds clear of close combat. Surgeons and hospital upgrades help. Wounded men taken off the field still need time or treatment at camp.')}
  ${row('eye', 'Camera', 'WASD or Shift + middle-drag pans. Hold middle and drag to orbit. Click middle for isometric. Q / E rotate, wheel zooms, Home resets. Click the map to travel. On a trackpad, pinch or scroll and use the keyboard. Touch supports drag, pinch and two-finger rotation.')}
  ${row('book', 'Quick reference', 'K quartermaster · J hospital at camp, Hold Fire in battle · P command bonuses · R muster at camp · R walk/run in battle · Double right-click to run one leg · V expedition · T torch in battle · Shift + T blue fire · Shift + B attack ground · T traditions before battle · B field works · L line · X square · [ and ] adjust files down to a single column · C centre on selection · H hide interface · M audio · Esc menu. Click + on a company card for quick training. Shift + M opens the music player.')}
  ${row('fort', 'Quick siege', 'At camp, choose Quick siege in the menu to defend Pont des Cendres with a veteran regiment. Your campaign stays separate. Return through the menu or the battle report.')}
  ${row('save', 'Campaign saves', 'Orders and camp changes save on this device. During the night, reloading takes you back to the deployment at dusk. After defeat, keep your combat XP, training, bounties and recovered supplies. Refit in camp or retry the same battle immediately.')}
`;
function colourTabs(g: Session) {
  const c = g.c;
  const flags = trophies(c).filter((f) => !f.exchanged);
  const current = g.panel === 'banners' ? 'banners' : g.coloursPage;
  return c.route
    ? '<nav class="record-nav colour-tabs">' +
        button(
          'colours-page:trophies',
          'award',
          'Captured · ' + flags.length,
          'Trade a set or train reserves',
          current === 'trophies' ? 'primary' : '',
        ) +
        button(
          'colours-page:standard',
          'flag',
          'Regimental',
          'Colours and motto',
          current === 'standard' ? 'primary' : '',
        ) +
        (g.campReview
          ? button(
              'banners',
              'flag',
              'Banners',
              'Choose company banners',
              current === 'banners' ? 'primary' : '',
            )
          : '') +
        button(
          'colours-page:companies',
          'shako',
          g.campReview ? 'Pennants' : 'Companies',
          'Choose supplementary colours',
          current === 'companies' ? 'primary' : '',
        ) +
        '</nav>'
    : '';
}

function page(g: Session): [string, string, string, Panel?] {
  const { b, c, id, prefs } = g;
  const co = c.companies[id];
  const t = g.panel!;
  switch (t) {
    case 'field-camp': {
      const shop = defences.map((_,i)=>{
        const o=offerCamp(b,i);
        if(!o)return '';
        return row(o.icon,o.name+' · '+o.tier+'/'+(o.next?8:o.tier),
          o.now+(o.after && o.standing ? '<br><strong>Next · '+o.after+'</strong>':''),
          'raise-camp:'+i,!o.standing?'Destroyed':o.cost ? icon('coin')+' '+count(o.cost):'Maxed',
          !o.standing||!o.cost||o.cost>c.stores,
          o.cost&&o.cost>c.stores?'Need '+count(o.cost-c.stores)+' more crowns':'Upgrade '+o.name);
      });
      return ['Field camp',g.fighting?'Endless · Battle paused':'Endless · Deployment',
        '<p class="bounty">'+badge('coin',count(c.stores)+' crowns')+badge('skull','+'+count(b.bounty)+' earned · '+killCoins+' per kill')+'</p>'+
        '<h3>Medical</h3>'+shop.slice(0,2).join('')+'<h3>Defence</h3>'+shop.slice(2).join('')+
        '<div class="actions">'+button('close','flag',g.fighting?'Back to battle':'Back to deployment','','primary')+'</div>'];
    }
    case 'posting':
      return ['Mission briefing', b.party!.order.name, postingPanel(g)];
    case 'deployment':
      return [
        'Form army',
        safe(maps[b.map].name) + ' · ' + (g.lineCompanies ?? c.companies).length + ' companies',
        formationChoices(c, g.lineCompanies, g.partyLine, g.reviewCompany),
      ];
    case 'base':
    case 'road':
      return ['', '', ''];
    case 'growth':
    case 'perks':
    case 'hire':
    case 'equipment':
      return ledger(g, fieldColour);
    case 'banners': {
      const sheet = ledger(g, fieldColour);
      return g.campReview ? ['Colours', sheet[1], colourTabs(g) + sheet[2]] : sheet;
    }
    case 'hospital':
      return ['Field hospital', c.stores + ' crowns available', infirmary(g)];
    case 'service':
      return ['Regimental service', safe(c.name), serviceBook(g), 'muster'];
    case 'attaches':
      return ['Regimental attachés', safe(c.name), attacheBook(g), 'muster'];
    case 'staff':
      return ['Regimental staff', safe(c.name), staffBook(g, () => staffDetails(g)), 'muster'];
    case 'command':
      return [
        'Regimental bonuses',
        safe(co.name) + ' • ' + (g.fighting ? (g.paused ? 'Paused' : 'Live battle') : 'Deployment'),
        command(g),
      ];
    case 'manual':
      return ['Field guide', 'Orders of the day', manual(g)];
    case 'muster':
      return ['Muster book', safe(c.name), muster(g)];
    case 'person':
      return [
        'Service record',
        safe(g.c.companies[g.c.roster.find((m) => m.id === g.person)!.company].name),
        person(g),
      ];
    case 'transfer':
      return [
        'Reform company',
        safe(co.name) + ' · ' + c.stores + ' crowns',
        values(arms)
          .filter((a) => !mounted(a) && !battery(a))
          .map((a: Arm) => {
            const info = arms[a];
            const cost = a === 'guard' ? 38 : 15;
            return row(
              info.badge,
              info.name,
              info.desc,
              'train:' + a,
              a === co.arm ? 'Current' : a === 'guard' && co.ribbons < 3 ? 'Hold 3 nights' : cost + ' crowns',
              a === co.arm || c.stores < cost || (a === 'guard' && co.ribbons < 3),
            );
          })
          .join(''),
        'muster',
      ];
    case 'memorial':
      return [
        'Roll of honour',
        'The fallen',
        memorial(g),
        'muster',
      ];
    case 'scout':
      return [
        'Expedition',
        'One party per day',
        `<p class="lead">${c.expedition === -1 ? 'Send a party into the surrounding countryside before nightfall. They will return before the first wave.' : safe(c.dispatch)}</p>` +
          expeditions(c)
            .map((i) => {
              const trip = trips[i];
              return row(
                trip.icon,
                trip.name,
                trip.detail +
                  '<br><strong>' +
                  (i === 2 && onMarch(c)
                    ? 'Treat up to ' + treatmentLeft(c) + ' patients · +12 morale'
                    : trip.benefit) +
                  '</strong>',
                'expedition:' + i,
                c.expedition === i ? 'Returned' : c.expedition < 0 ? 'Send party' : 'Unavailable',
                c.expedition !== -1,
              );
            })
            .join('') +
          (c.expedition !== -1
            ? '<div class="ribbon center">' +
              button('close', 'ok', 'Return to camp', '', 'primary') +
              '</div>'
            : ''),
      ];
    case 'traditions':
      return ['Traditions', c.glory + ' renown available', researchBook(g)];
    case 'identity': {
      const current = !c.route ? 'standard' : g.coloursPage;
      const tabs = colourTabs(g);
      const draft = g.coloursDraft ?? c;
      const detail = `<form id="identity">
      <label>Name of the regiment<input id="rname" maxlength="32" value="${safe(draft.name)}" required></label>
      <label>Regimental motto<input id="motto" maxlength="40" value="${safe(draft.motto)}" required></label>
      <div class="liveries">${values(colours)
        .map(
          (l: Livery) =>
            `<label><input type="radio" name="livery" value="${l}" ${l === draft.livery ? 'checked' : ''}><img src="${portrait('line', 0, l)}" alt="">${colours[l].name}</label>`,
        )
        .join('')}</div>
      <button class="primary" type="submit">${g.coloursDraft ? 'Apply changes' : 'Raise the colours'}</button></form>`;
      return [
        'Colours',
        safe(c.name),
        tabs +
          (current === 'trophies'
            ? trophiesWall(g)
            : current === 'companies'
              ? companyColours(g, fieldColour)
              : (c.route ? regimentalColours(c) : '') + detail),
      ];
    }
    case 'campaign':
      if(c.route?.survival)return [
        'Endless · The Marchfeld',g.fighting?'Wave '+b.wave+' · '+count(b.kills)+' kills':'Survival challenge',
        '<p class="lead">'+b.plan.report+'</p>'+
        row('award',bestLabel(),g.fighting?timeHeld(b.time)+' · Next attack · '+invasion(b.wave+1).name:'Advance as far as you can. Every new army hits harder.')+
        row('people',count(b.fit)+' troops · '+b.squads.length+' companies','All companies start at level '+endlessStartLevel+' with fully upgraded weapons. Earn promotions in battle.')+
        row('flag',g.fighting?count(b.mobs.length)+' enemies on the field':'First attack · '+count(b.plan.waveCounts[0]),'Armies arrive from the centre and both flanks. Later waves mix regulars, cavalry, artillery and the dead.')+
        row('coin',count(c.stores)+' crowns',killCoins+' crowns per kill. Camp upgrades take effect immediately and last until defeat. Your campaign is safe.','camp','Field camp')];
      return [
        c.route ? maps[b.map].name : 'The western road',
        c.route
          ? stageDay(c) > campaignLength(c)
            ? 'Endless campaign'
            : campaignTitle(c) + ' · ' + stageDay(c) + ' / ' + campaignLength(c)
          : c.night > 7
            ? 'Endless campaign'
            : 'Seven nights • Winter 1812',
        `
      <p class="lead">${c.route ? '' : maps[b.map].text + ' '}${b.plan.report}</p>
      ${b.orders ? row('crown', 'Headquarters · ' + b.orders.index + ' / ' + b.orders.count, b.orders.script.path.map((p) => safe(p.name)).join(' → ') + '<br><strong>' + safe(b.orders.detail) + '</strong>') : ''}
      <div class="ribbon stats">${badge('moon', b.plan.title)}${badge('skull', b.orders?.march && !b.orders.march.confirmed ? '?' : b.plan.total)}${badge('cart', b.resolve + '%')}</div>
      ${row('flag', 'Optional · ' + b.objectiveSite.name, b.objectiveSite.text + ' ' + instructions(b.objectiveSite) + '<br><strong>' + reward(b.objectiveSite) + '</strong>')}
      <div class="ribbon">${
        b.objective === 'held'
          ? badge('ok', 'Secured')
          : b.objective === 'closed'
            ? badge('moon', 'Missed')
            : b.orders?.march
              ? button(
                  g.fighting ? 'march-scout' : 'march-find',
                  'scout',
                  g.fighting ? 'Scout with ' + ranks[id] : 'Show lookout',
                  b.objectiveSite.text,
                  'minor',
                )
              : !fixedPost(b.objectiveSite)
                ? badge('flag', b.sortie.text) +
                  (g.fighting
                    ? button(
                        'mission-drop',
                        'eye',
                        'Locate on field',
                        'Find a dropped standard or supplies',
                        'minor',
                        !b.duty?.drops.some((p) => !!p.colours === (b.objectiveSite.kind === 'colours')),
                      )
                    : '')
                : b.sortie.escort >= 0
                  ? button(
                      'dispatch',
                      'flag',
                      'Bring ' + ranks[b.sortie.escort] + ' home',
                      'Deliver the stranded party · Shift+O',
                      'minor',
                    )
                  : button(
                      'dispatch',
                      'flag',
                      (g.fighting ? 'Send ' : 'Deploy ') +
                        ranks[id] +
                        ' Company to ' +
                        (b.sortie.second ? 'the second post' : 'the star'),
                      '',
                      'minor',
                      !g.squad.men.length || g.squad.routing > 0,
                    )
      }</div>
      ${b.orders?.march ? `<h4>Field intelligence</h4><p>${safe(b.orders.march.report + ' ' + b.orders.march.response)}</p><p>${safe(b.orders.detail)}</p>` : `<h4>Enemy approaches</h4><div class="approaches">${b.plan.waveCounts.map((n, i) => `<div class="${i === Math.max(0, b.wave - 1) ? 'current' : ''}"><small>Wave ${i + 1}</small><b>${fronts[b.plan.fronts[i]]}</b><span>${n} ${b.enemyName}${b.plan.guns[i] ? '<br>' + b.plan.guns[i] + ' guns' : ''}${b.plan.hollow[i] ? '<br>' + b.plan.hollow[i] + ' Guard' : ''}</span></div>`).join('')}</div>`}
      ${
        c.route
          ? g.routeAvailable
            ? button('road', 'scout', 'Campaign map')
            : ''
          : '<h4>Route of the convoy</h4>' +
            maps
              .slice(0, 3)
              .map((area, i) =>
                row(
                  i === b.map ? 'flag' : i < b.map ? 'ok' : 'tent',
                  area.name,
                  area.region +
                    ' · ' +
                    nights
                      .map((_, j) => j + 1)
                      .filter((day) => mapIndex(day) === i)
                      .map((n) => 'Night ' + n)
                      .join(' / '),
                ),
              )
              .join('')
      }
      <div class="ribbon">${button('journal', 'book', 'Journal', '', 'minor')}${g.fighting ? '' : button('bolster', 'cart', 'Repair 10% · 12 crowns', '', 'minor', c.refugees >= 100 || c.stores < 12)}</div>`,
      ];
    case 'journal':
      return ['Campaign journal', safe(c.motto), journal(g), g.journalFrom];
    case 'march':
      return ['March orders', 'Army headquarters', routeSheet(g), 'report'];
    case 'opening':
      return [
        g.register?.book.guard ? 'Imperial Guard' : 'Opening roll',
        safe(c.name),
        openingPage(g.register!.book),
        g.register!.from,
      ];
    case 'army-roll':
      return [
        'Muster roll',
        'Russia · 1812',
        russianReturn(c, g.registerDay, g.registerCompany),
        g.registerFrom,
      ];
    case 'trace':
      return ['Trace the march', 'Russia · 1812', '', g.traceFrom];
    case 'plate':
      return [
        'The Russian march',
        'Strength returns · 1812',
        '<div class="russian-scroll">' + russianChart(c, latestHalt(c, c.night), false) + '</div>',
        g.plateFrom,
      ];
    case 'report':
      if(c.route?.survival){
        const r=b.report!;
        const best=r.companies?.slice().sort((a,b)=>b.slain-a.slain)[0];
        return [
          'Endless · Wave '+b.wave, 'The Marchfeld · '+timeHeld(b.time),
          '<p class="lead">'+(r.outcome==='withdrew'?'You withdrew from the field.':r.outcome==='routed'?'The line broke.':'The last company fell.')+'</p>'+
          '<p class="bounty">'+badge('skull',count(b.kills)+' kills')+badge('coin',count(b.bounty)+' crowns earned')+'</p>'+
          row('flag',invasion(b.wave).name,'Held for '+timeHeld(b.time)+' · '+bestLabel())+
          row('medic',count(r.lost.length)+' lost · '+count(r.hurt.length)+' wounded',count(b.hospital?.returned??0)+' returned to duty during the battle.')+
          (best?.slain?row('award','Leading company',safe(c.companies[r.companies!.indexOf(best)].name)+' · '+count(best.slain)+' kills'):'')+
          '<p class="caption">A fresh army and treasury await. Your campaign is unchanged.</p>'];
      }
      return [
        'After action',
        (c.route ? 'Battle ' : 'Night ') + stageDay(c) + ' · ' + maps[b.map].name,
        report(g),
      ];
    case 'new':
      return [
        'New campaign',
        c.route?.grand ? safe(campaignTitle(c)) : c.route ? 'Russia · 1812' : 'Winter 1812',
        `<p class="lead">${c.route?.custom ? 'Begin ' + safe(campaignTitle(c)) + ' again with the starting roster.' : itinerary(c).solo ? 'Begin ' + safe(campaignTitle(c)) + ' again with a fresh army. All other campaigns keep their own saves.' : c.route?.grand ? 'Lead one French regiment through all 180 battles. Keep your men, honours and kit. Win Waterloo to restore the Empire.' : c.route ? 'Lead 2,150 men in 24 companies from Smolensk to Moscow without replacements and bring the convoy home across the Berezina. Your Seven nights save stays separate.' : 'Take command of 240 survivors. Hold three villages against the dead and bring the convoy home.'}</p>
      <p>Choosing a difficulty replaces the current campaign and its checkpoint.</p>` +
          values(levels)
            .filter((k) => !c.route || k !== 'imperial')
            .map((k: Difficulty) => row('guard', levels[k].name, levels[k].desc, 'newgame:' + k, 'Begin'))
            .join(''),
        c.status === 'camp' ? 'menu' : 'report',
      ];
    case 'withdraw':
      if(c.route?.survival)return ['End this stand?', 'Wave '+b.wave+' · '+count(b.kills)+' kills',
        '<p class="lead">Withdraw and record your score, or keep fighting.</p><div class="ribbon center">'+button('close','back','Keep fighting','','minor')+button('retire-army','flag','End run','','primary')+'</div>'];
      return [
        'Withdraw?',
        'Return to dusk',
        `<p class="lead">Return to your last deployment. All progress from this night will be lost.</p><div class="ribbon center">${button('close', 'back', 'Remain', '', 'minor')}${g.b.orders ? button('retire-army', 'flag', 'End with report', 'Record a withdrawal and see the losses. Retry from deployment.') : ''}${button('retry', 'reset', 'Redeploy', '', 'primary')}</div>`,
        'menu',
      ];
    case 'settings':
      return [
        'Settings',
        'Presentation',
        `
      <section class="bandstand">
      <header>${icon('horn')}<div><small><span id="playing-caption" hidden>Now playing · </span>${useRecordings(prefs) ? 'Chants et marches · Local recordings' : '<span id="programme-name">Campaign orchestra</span>'}</small><strong id="playing" role="status">${prefs.music ? 'Orchestra' : 'Music off'}</strong></div>
      ${button('music', prefs.music ? 'sound' : 'mute', prefs.music ? 'On' : 'Off', 'Music on or off', 'minor')}
      </header>
      ${
        !useRecordings(prefs)
          ? `<nav class="orchestra-controls" aria-label="Playback">
      ${button('music-step:-1', 'back', 'Previous', 'Previous track')}
      ${button('music-step:0', 'reset', 'Restart', 'Restart track')}
      ${button('music-step:1', 'next', 'Next', 'Next track')}
      </nav>`
          : ''
      }
      <label>Music volume<input aria-label="Music volume" type="range" min="0" max="100" step="5" value="${prefs.musicLevel}" id="music-level"><output id="music-value">${prefs.musicLevel}%</output></label>
      ${library ? `<nav class="record-source">${button('score-type:local', 'horn', 'Recordings · ' + library.sequence, 'Play the local programme', useRecordings(prefs) ? 'active' : '')}${button('score-type:orchestra', 'drum', 'Orchestra · ' + pieces.length, 'Play the original instrumental programme', !useRecordings(prefs) ? 'active' : '')}</nav>` : ''}
      ${
        library && useRecordings(prefs)
          ? `
      <div class="record-controls">
      ${button('record-step:-1', 'back', '', 'Previous track')}${button('record-step:1', 'next', '', 'Next track')}
      <input aria-label="Track position" type="range" min="0" max="1000" step="1" value="0" id="record-seek"><time id="record-time">0:00</time>
      ${button('record-loop', 'reset', prefs.repeat ? 'Repeat one' : 'Play all', 'Switch between repeat one and play all', prefs.repeat ? 'active' : '')}
      </div>
      <p id="record-fallback" hidden>Local audio unavailable. Playing the campaign orchestra.</p>
      <div id="record-list" class="score-list">
      ${library.tracks
        .map(
          (
            t,
            i,
          ) => `<button class="piece" data-track="${safe(t.title)}" data-action="record:${i}" aria-pressed="false" data-tip="Play ${safe(t.title)}">
       <span>${String(i + 1).padStart(2, '0')}</span><div>${safe(t.title)}${i >= library!.sequence ? '<small>Alternate · ' + safe(t.author) + '</small>' : ''}</div><time>${runningTime(t.seconds)}</time></button>`,
        )
        .join('')}
      </div>`
          : `<div class="score-list">
      ${[programme, ...pieces]
        .map(
          (
            v,
            i,
          ) => `<button class="piece" data-track="${i ? safe(v.title) : ''}" data-action="piece:${i - 1}" aria-pressed="${prefs.piece === i - 1}" data-tip="${i ? 'Play this piece on repeat' : 'Rotate through music for the current scene'}">
      <span>${prefs.piece === i - 1 ? icon('play') : String(i).padStart(2, '0')}</span><div>${v.title}<small>${v.author}</small></div><time>${v.time}</time></button>`,
        )
        .join('')}
      </div>`
      }
      </section>
      ${row('sound', 'Master audio', 'Mute the entire game with M. Shift + M opens the soundtrack.', 'audio', prefs.sound ? 'On' : 'Off')}
      ${row('drum', 'Battle sounds', 'Bells, drums, fifes and the sounds of the field.', 'effects', prefs.effects ? 'On' : 'Off')}
      ${row('eye', 'Art style', 'Switch the battlefield, camp and figure viewer.', 'pixelArt', prefs.pixelArt ? 'Pixel art' : 'Original')}
      ${row('flag', 'Team ink', 'Tab toggles team colours. Selected units keep a white outline.', 'teamInk', prefs.teamInk ? 'On' : 'Off')}
      ${row('eye', 'Pixel scale', 'Choose between a coarse pixel grid, classic and fine detail.', 'quality', prefs.quality < 1 ? 'Coarse' : prefs.quality > 1 ? 'Fine' : 'Classic')}
      ${row('flag', 'Company markers', 'Show standards above companies.', 'badges', prefs.badges ? 'On' : 'Off')}
      ${row('scout', 'Edge scrolling', 'Pan when the pointer reaches the edge of the battlefield.', 'edge', prefs.edge ? 'On' : 'Off')}
      ${row('skull', 'Blood & dismemberment', 'Show bloodstains, spatter and separated limbs on heavy impacts.', 'gore', prefs.gore ? 'On' : 'Off')}
      ${row('camera', 'Camera shake', 'Subtle impact when the convoy takes damage.', 'shake', prefs.shake ? 'On' : 'Off')}`,
        'menu',
      ];
    case 'menu':
      return [
        'Austerbitz',
        g.practice
          ? g.replay
            ? 'Replay · ' + trials[g.replay.trial].name
            : c.route
              ? c.route.survival ? 'Endless · The Marchfeld' : maps[g.b.map].name + ' · Practice battle'
              : 'Quick siege · Campaign save untouched'
          : levels[c.difficulty].name + ' • ' + safe(c.motto),
        `<div class="menu-list">
      ${button('close', 'play', g.fighting ? 'Back to battle' : c.route?.survival ? 'Deployment' : 'Return to camp', '', 'primary')}
      ${button(g.routeAvailable ? 'road' : 'campaign', 'flag', g.routeAvailable ? 'Campaign map' : 'Field orders')}${button('manual', 'book', 'Field guide')}${button('settings', 'gear', 'Settings')}
      ${!g.fighting ? button('identity', 'flag', 'Regimental colours') : button('withdraw', 'back', c.route?.survival ? 'End run' : 'Withdraw to dusk')}
      ${
        g.practice
          ? button(
              'leave-siege',
              'back',
              c.route?.survival ? 'Battles' : g.b instanceof RedMill
                ? 'Main menu'
                : c.route?.custom && !g.replay
                  ? 'Return to editor'
                  : g.originalCountry === 'belgium' && !g.replay
                    ? 'Hundred Days'
                    : 'Return to campaign',
              'Leave this practice battle',
            )
          : button('export', 'save', 'Export campaign') +
            (!g.fighting
              ? button('import', 'book', 'Load from file') +
                button('editor', 'edit', 'Campaign editor', 'Design a campaign or play an authored march') +
                button(
                  'drill',
                  'flag',
                  'Hold or charge?',
                  'Valmy · Compare two companies in a nine-second drill',
                ) +
                button(
                  'berezina',
                  'cart',
                  'Berezina',
                  'Practice retreat · Protect 2,400 men and the hospital train',
                ) +
                button(
                  'waterloo',
                  'crown',
                  'Waterloo',
                  'Practice as Napoleon · Choose where to commit the Guard',
                ) +
                button(
                  'borodino',
                  'horse',
                  'Borodino',
                  'Practice battle · From Russian lines to the rising dead',
                ) +
                button(
                  'siege',
                  'fort',
                  'Quick siege',
                  'One battle · 192 defenders · Campaign save untouched',
                ) +
                (c.route?.grand && !c.route.custom
                  ? ''
                  : button(
                      'grand',
                      'crown',
                      'Grand Campaign',
                      '1792–1815 · All 180 battles · Separate save',
                    )) +
                (c.route && !c.route.grand
                  ? ''
                  : button('russia', 'flag', 'Russian campaign', '1812 · 12 battles · Separate save')) +
                (c.route ? button('classic', 'tent', 'Seven nights', 'Winter · Separate save') : '') +
                button('new', 'reset', 'New campaign')
              : '')
      }
      ${!g.fighting && !g.practice ? button('title', 'home', 'Main menu', 'Return to the parade ground', 'games') : ''}
      ${location.protocol === 'file:' || location.pathname.includes('regiment-preview') ? '' : '<a class="games" href="./index.html">Austerbitz main menu</a>'}</div>`,
      ];
  }
}
const windowMarks: Record<Panel, string> = {
  'field-camp':'tent',
  road: 'scout',
  march: 'wagon',
  trace: 'people',
  plate: 'scout',
  'army-roll': 'book',
  opening: 'book',
  base: 'tent',
  deployment: 'line',
  posting: 'people',
  menu: 'menu',
  muster: 'people',
  service: 'shako',
  traditions: 'star',
  scout: 'scout',
  manual: 'book',
  identity: 'flag',
  memorial: 'grave',
  journal: 'quill',
  report: 'dispatch',
  new: 'tent',
  withdraw: 'horse',
  person: 'people',
  campaign: 'flag',
  settings: 'gear',
  transfer: 'wagon',
  hospital: 'medic',
  growth: 'star',
  perks: 'award',
  banners: 'flag',
  hire: 'horse',
  equipment: 'shield',
  command: 'horn',
  staff: 'drum',
  attaches: 'quill',
};
export function panel(g: Session, keepScroll = false) {
  const shade = el('shade');
  shade.hidden = !g.panel;
  el('hud').inert = !!g.panel;
  document.body.classList.toggle('browsing', g.parade);
  shade.classList.toggle('maximised', g.chartFull && g.panel === 'road');
  if (!g.panel) {
    shade.replaceChildren();
    return;
  }
  if (g.panel === 'base') {
    showCamp(g, keepScroll);
    return;
  }
  if (g.panel === 'road') {
    showAtlas(g);
    return;
  }
  ledgerStamp = '';
  const same = keepScroll && shade.querySelector('.folio')?.classList.contains(g.panel);
  if (same && g.panel === 'command' && g.fighting) {
    updateLedger(g, performance.now(), true);
    return;
  }
  const [title, kicker, body, parent] = page(g);
  const old = keepScroll ? el('paper')?.scrollTop : 0;
  const staffScroll = keepScroll ? el('shade').querySelector('.staff-table,.kit-matrix')?.scrollLeft : 0;
  const playlistScroll = keepScroll ? el('record-list')?.scrollTop : undefined;
  // At headquarters the enclosing window owns the only exit. Bound pages
  // either have their own return row or go back one level within the books.
  const nested =
    ['transfer', 'memorial', 'opening', 'plate', 'army-roll', 'trace'].includes(g.panel) ||
    (g.panel === 'posting' && !!g.partyBack);
  const back = g.campReview
    ? nested || (g.fromCamp && g.panel !== 'person')
      ? button(
          'close',
          'back',
          '',
          nested || g.bannerReview ? 'Back one page • Esc' : 'Back to camp • Esc',
          'square-btn',
        )
      : ''
    : parent
      ? button(parent, 'back', '', 'Back', 'square-btn')
      : '';
  const close =
    g.panel === 'report' || g.campReview ? '' : button('close', 'close', '', 'Close • Esc', 'square-btn');
  const bookHtml = `<section class="folio ${g.panel}" role="dialog" aria-modal="true" aria-label="${title}">
    <div class="binding">${back}<div><small class="eyebrow">${kicker}</small><h1>${icon(windowMarks[g.panel])}${title}</h1></div>${close}</div>
    ${g.campReview ? '' : reviewBooks(g)}${g.panel === 'person' ? button('person-back', 'back', 'Back to ' + returnTitle(g.prevPanel) + '<small>Esc</small>', 'Return to your place', 'person-back') : ''}<div class="paper" id="paper">${body}</div>${g.panel === 'posting' ? postingActions(g) : g.panel === 'report' ? aftermathActions(g) : g.panel === 'march' ? marchActions(g) : g.panel === 'plate' || g.panel === 'army-roll' ? plateActions(g.c, g.panel === 'plate', g.registerCompany) : ''}</section>`;
  const oldCards = shade.querySelector<HTMLElement>('.parade-list');
  const previous =
    oldCards?.dataset.current === String(g.reviewCompany)
      ? { left: oldCards.scrollLeft, top: oldCards.scrollTop }
      : undefined;
  shade.innerHTML = g.campReview ? reviewGround(g, bookHtml) : bookHtml;
  if (g.campReview) {
    const cards = shade.querySelector<HTMLElement>('.parade-list');
    if (previous) cards?.scrollTo(previous);
    else cards?.querySelector('.chosen')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  if (g.panel === 'command' && g.fighting) {
    const paper = el('paper');
    paper.addEventListener('toggle', () => updateRoll(g, paper), true);
  }
  if (g.panel === 'deployment' || g.panel === 'posting') paintFormationMaps(shade, g.b.map);
  if (g.panel === 'trace') mountTrace(el('paper'), marchHistory(g.c));
  if (g.panel === 'journal' || g.panel === 'report') bindReturns(g, shade, fieldColour);
  if (g.panel === 'opening')
    bindOpening(shade.querySelector<HTMLElement>('.opening-return')!, g.c, g.register!.book, g.register!.id);
  const map = shade.querySelector<HTMLElement>('.russian-scroll');
  if (map) scrollChart(map);
  if (same) shade.querySelector<HTMLElement>('.folio')!.style.animation = 'none';
  el('paper').scrollTop = old || 0;
  const matrix = shade.querySelector('.staff-table,.kit-matrix');
  if (matrix && staffScroll) matrix.scrollLeft = staffScroll;
  if (playlistScroll && el('record-list')) el('record-list').scrollTop = playlistScroll;
  const first =
    g.panel === 'posting'
      ? shade.querySelector<HTMLElement>(
          '[data-action="pick-apply"]:enabled,[data-action="pick-auto"]:only-child',
        )
      : g.panel === 'army-roll'
        ? shade.querySelector<HTMLElement>('.return-row.current, .company-choices [aria-pressed="true"]')
        : shade.querySelector<HTMLElement>('button:not(:disabled),input');
  first?.focus({ preventScroll: true });
  const rail = first?.closest<HTMLElement>('.company-choices');
  if (rail && first && rail.scrollWidth > rail.clientWidth)
    rail.scrollLeft = first.offsetLeft - rail.offsetLeft + (first.offsetWidth - rail.clientWidth) / 2;
}

// The simulation continues while the book is open. Keep the coin count,
// promotion pips, targets and affordability current without replacing the
// focused button or restarting the opening animation every few frames.
let ledgerStamp = '';
let lastLedgerTick = 0;
export function updateLedger(g: Session, now: number, immediate = false) {
  if (
    !g.fighting ||
    !g.panel ||
    !['growth', 'perks', 'equipment', 'banners', 'hire', 'command'].includes(g.panel) ||
    (!immediate && now - lastLedgerTick < 240)
  )
    return;
  const paper = el('paper');
  if (!paper || (!immediate && paper.querySelector('button:active'))) return;
  lastLedgerTick = now;
  const following = g.panel === 'command';
  const stamp = following
    ? 'command-' + g.b.time
    : [g.c.stores, g.paused, g.prefs.speed, ...g.b.squads.map((s) => s.merit + '-' + s.men.length)].join('/');
  if (!immediate && stamp === ledgerStamp) return;
  ledgerStamp = stamp;
  const [, kicker, body] = page(g);
  const top = el('shade').querySelector<HTMLElement>('.binding .eyebrow')!;
  if (top.innerHTML !== kicker) top.innerHTML = kicker;
  const draft = document.createElement('div');
  draft.innerHTML = body;
  if (following && paper.querySelector('details[open]'))
    draft.querySelector('details')?.setAttribute('open', '');
  const patch = (a: Element, b: Element) => {
    if (following && a.classList.contains('roll-live')) return;
    if (a.isEqualNode(b)) return;
    for (const attr of Array.from(a.attributes)) if (!b.hasAttribute(attr.name)) a.removeAttribute(attr.name);
    for (const attr of Array.from(b.attributes))
      if (a.getAttribute(attr.name) !== attr.value) a.setAttribute(attr.name, attr.value);
    if (a.childNodes.length !== b.childNodes.length) {
      a.replaceChildren(...Array.from(b.childNodes));
      return;
    }
    for (let i = 0; i < b.childNodes.length; i++) {
      const from = a.childNodes[i],
        to = b.childNodes[i];
      if (from.nodeName !== to.nodeName) from.replaceWith(to.cloneNode(true));
      else if (from instanceof Element && to instanceof Element) patch(from, to);
      else if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
    }
  };
  const height = paper.scrollTop;
  draft.id = paper.id;
  draft.className = paper.className;
  patch(paper, draft);
  if (following) updateRoll(g, paper);
  paper.scrollTop = height;
}
