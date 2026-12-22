import { rounds } from './camp-rounds';
import { campHint, paradeHint, projectHint } from './camp-hints';
import { combatReadout } from './ledger';
import {
  activeRank,
  campRanks,
  tentCount,
  towerCount,
  guardFloors,
  guardFiles,
  towerRange,
  projectPower,
  projectBenefit,
  awardShares,
  campLimit,
} from './baggage';
import { coverage, wardOrder, wardOrders } from './care';
import { scoutNotes } from './staff-duty';
import { campaignLength } from './road';
import { branches, torchKit, findStudy, researchPoints, studied, setting, settings, type Setting } from './studies';
import { engagements } from './engagements';
import { progress, companyTitle } from './growth';
import { reviewBooks } from './review-books';
import { marchingCamp } from './march-book';
import { winterAt, closing, lastLeg, onMarch, treatmentLeft } from './column';
import { campPosts, posts, postFor, stationFor } from './camp-model';
import { quarantine } from './blight-book';
import { corps, cardOrder } from './units';
import { fieldIndex, maps, ranks } from './world';
import './camp-office.css';
import { type Session, el, safe } from './state';
import { button } from './hud';
import { eagle, icon, companyPortrait } from './insignia';
import { supportNames, supportNotes } from './field-support';
import { needsTrain } from './baggage';
import { canShowLeg, showLeg } from './arrival';
import { alternateDuty } from './orders-book';
import { paintCamp } from './camp-paint';
import { arms, available, slots, openBillets, troopCap, workCap, enlisted, type Campaign } from './regiment';
import { bivouac } from './camp';
import {
  missingProject,
  carePlan,
  extraTeams,
  researchIncome,
  studyCost,
  improvements,
  projectCost,
  funded,
  stations,
  depots,
  standing,
  repairCost,
  convoyReturn,
  carrying,
  rations,
  issuePlan,
  details,
  detailMarks,
  requiredMarks,
  detailEffect,
  detailPrice,
  type Project,
  type Station,
  type Ration,
} from './baggage';

export const chest =
  '<svg class="camp-chest" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="#312332" d="M0 3h2V2h12v1h2v11H0z"/><path fill="#a7582b" d="M1 4h14v9H1z"/><path fill="#6f3922" d="M1 7h14v1H1zm0 3h14v1H1z"/><path fill="#e8963a" d="M1 4h14v2H1zm0 8h14v1H1z"/><path fill="#ffd776" d="M1 4h14v1H1zm1 1h2v8H2zm10 0h2v8h-2z"/><path fill="#312332" d="M6 6h4v4H6z"/><path fill="#ffe684" d="M7 7h2v2H7z"/></svg>';
const tabs = {
  train: {
    title: 'Buildings',
    icon: 'tent',
    goods: [
      'wagons',
      'market',
      'kitchen',
      'billets',
      'reserve',
      'school',
      'academy',
      'mess',
      'remounts',
      'forge',
      'wheels',
    ],
  },
  hospital: {
    title: 'Hospital',
    icon: 'medic',
    goods: ['ward', 'recovery', 'beds', 'bearers', 'surgeons', 'dispensary', 'laundry'],
  },
  defences: {
    title: 'Defences',
    icon: 'fort',
    goods: ['walls', 'guard', 'shelter', 'gabions', 'palisade', 'bell'],
  },
  repairs: { title: 'Repairs', icon: 'hammer', goods: [] },
  support: { title: 'Crews', icon: 'wagon', goods: [] },
  march: { title: 'March', icon: 'flag', goods: [] },
  research: { title: 'Research', icon: 'book', goods: [] },
} as const;
export type CampTab = keyof typeof tabs;
export const validTab = (s: string): s is CampTab => Object.hasOwn(tabs, s);
export const damages = (c: Campaign) => depots.filter((k) => repairCost(c, k) > 0);
function project(c: Campaign, k: Project) {
  const a = improvements[k],
    rank = c.baggage!.rank[k],
    cost = projectCost(c, k);
  const broken = !standing(c, a.site) || (k === 'walls' && !standing(c, 'east'));
  const needs = missingProject(c, k);
  const status = broken ? 'Repair first' : !cost ? 'Max' : chest + cost;
  const effect = projectBenefit(c, k, rank || 1);
  const upcoming = rank && cost ? projectBenefit(c, k, rank + 1) : '';
  const threshold = (key: Project, n: number) =>
    key === 'ward' ? 1 + Math.floor(projectPower(key, n)) : key === 'guard' ? towerCount(n) * guardFloors(n) * guardFiles(n) : 0;
  let milestone = '';
  if (cost && (k === 'guard' || k === 'ward')) {
    for (let n = rank + 1; n <= campLimit; n++)
      if (threshold(k, n) > threshold(k, rank)) {
        milestone = ' · Next ' + (k === 'ward' ? 'tent' : towerCount(n) > towerCount(rank) ? 'tower pair' : guardFloors(n) > guardFloors(rank) ? 'floor' : 'shooter per floor') + ' at level ' + n;
        break;
      }
  }
  const reserve = c.baggage!.fractions?.[k] ?? 0;
  const bank = reserve ? ' · ' + Math.round((100 * reserve) / awardShares) + '% carried' : '';
  const tip = broken
    ? 'Restore the facility in Repairs'
    : !cost
      ? 'Fully equipped'
      : a.name +
        ' · ' +
        cost +
        ' supplies · At level ' +
        campLimit +
        ' · ' +
        projectBenefit(c, k, campLimit) +
        milestone;
  return `<div class="camp-item" data-tip="${safe(projectHint(c, k))}"><canvas data-project="${k}" aria-hidden="true"></canvas><div><strong>${a.name}</strong> <span class="camp-level">${rank}/${a.cost.length}</span><p>${broken && k === 'billets' ? 'Inactive · ' : rank ? '' : 'Build · '}${effect}${bank}${upcoming && effect !== upcoming ? '<br><b class="camp-next">Next · ' + upcoming + '</b>' : ''}${needs ? '<br><b>Build ' + improvements[needs].name + ' first</b>' : ''}</p></div>${button(broken ? 'camp-tab:repairs' : 'camp-buy:' + k, '', status, tip, broken ? 'damaged' : 'camp-buy', !broken && !funded(c, k))}</div>`;
}
function repair(c: Campaign, k: Station) {
  const price = repairCost(c, k),
    health = c.baggage!.condition[k],
    site = (
      {
        east: 'walls',
        west: 'walls',
        ward: 'ward',
        wagons: 'wagons',
        billets: 'billets',
        forge: 'forge',
        guard: 'guard',
      } as const
    )[k];
  return `<div class="camp-item"><canvas aria-hidden="true" data-project="${site}"></canvas><div><strong>${stations[k]}</strong><p class="camp-state">${health ? health + '% intact' : 'Destroyed · Out of service'}</p><meter min="0" max="100" value="${health}"></meter></div>${button('camp-fix:' + k, '', chest + price, 'Restore ' + stations[k] + ' to full health', 'camp-buy', price > c.baggage!.supplies)}</div>`;
}
function support(g: Session) {
  const { c, b } = g,
    t = c.baggage!,
    cost = b.party?.cost ?? 0;
  const kind = b.orders?.script.engagement;
  const title = kind ? engagements[kind][0] : 'Hold the field';
  const objective = b.orders?.objective ?? 'Defend the convoy';
  const intro = '<div class="camp-detail"><b>' + title + '</b> · ' + safe(objective) + '</div>';
  const rows = details
    .map((k) => {
      const a = improvements[k],
        rank = t.rank[k],
        fee = detailPrice(k, rank || 1);
      const need = requiredMarks(c, k),
        marks = detailMarks(c, k),
        price = projectCost(c, k);
      const broken = !standing(c, a.site),
        queued = t.detail === k,
        available = issuePlan(c, cost, k).detail === k;
      const next =
        rank && price
          ? 'Next · ' +
            detailEffect(k, rank + 1).replace(/\.$/, '') +
            ' · ' +
            detailPrice(k, rank + 1) +
            ' supplies'
          : '';
      const buy = broken
        ? button('camp-tab:repairs', '', 'Repair', 'Restore ' + stations[a.site], 'damaged')
        : price
          ? button(
              'camp-buy:' + k,
              '',
              '<span>' + (rank ? 'Upgrade' : 'Build') + '</span><span>' + chest + price + '</span>',
              next || 'Open this service',
              'camp-buy',
              !funded(c, k),
            )
          : '<b>Max</b>';
      const pack =
        !b.hasCamp && needsTrain(k)
          ? '<b>Stays in camp</b>'
          : rank && !broken
            ? button(
                'camp-pack:' + k,
                '',
                queued ? (available ? 'Packed ✓' : 'Unpack') : 'Pack ' + chest + fee,
                queued
                  ? 'Remove from the march'
                  : available
                    ? 'Reserve for this battle'
                    : 'Short of supplies after rations and attachments',
                queued ? 'chosen' : '',
                !queued && !available,
              )
            : '';
      const earned =
        rank && price
          ? '<p class="crew-marks">' +
            Math.min(marks, need) +
            '/' +
            need +
            ' marks ' +
            (marks >= need ? ' · Ready' : '') +
            '</p><p class="crew-next">' +
            next +
            '</p>'
          : '';
      return (
        '<div class="camp-item crew' +
        (queued && available ? ' packed' : '') +
        '"><canvas data-project="' +
        k +
        '" aria-hidden="true"></canvas><div><strong>' +
        a.name +
        '</strong> <span class="camp-level">' +
        rank +
        '/' +
        campLimit +
        '</span><p>' +
        detailEffect(k, rank || 1) +
        '</p><p>' +
        fee +
        ' supplies per battle</p>' +
        earned +
        '</div><div class="crew-actions">' +
        buy +
        pack +
        '</div></div>'
      );
    })
    .join('');
  return (
    intro +
    '<p class="crew-copy">Pack one crew for the next battle. Pay on departure. A win earns one mark, plus one for completing all orders.</p>' +
    rows
  );
}
const orderLabels: Record<Setting, string> = {
  ledger: 'March reserve',
  carpentry: 'Wagon load',
  forward: 'Depot site',
  contracts: 'Routes',
  flying: 'Field care',
  signals: 'Opening objective',
  survey: 'First relief',
  rotation: 'Second relief',
  rally: 'Rally standard',
  instructors: 'Second objective',
  search: 'Search party',
  vigil: 'Burial watch',
  rollcall: 'Last roll call',
};
function staffOrders(g: Session) {
  const { c, b, studyBranch: i } = g;
  const notes: string[] = [];
  const select = (key: Setting) => {
    if (!studied(c, key)) return '';
    const current = setting(c, key);
    const options = settings[key];
    const opt = (v: number, name: string, disabled = false) =>
      `<option value="${v}" ${current === v ? 'selected' : ''} ${disabled ? 'disabled' : ''}>${safe(name)}</option>`;
    const lead = c.companies[setting(c, 'signals') - 1];
    const choices =
      options === 'company'
        ? opt(0, 'Unassigned') +
          c.companies
            .map((co, j) => {
              const off = !b.onField(j) || !b.squads[j]?.men.length;
              const mismatch =
                lead && (key === 'survey' || key === 'rotation') && corps(lead.arm) !== corps(co.arm);
              return opt(
                j + 1,
                ranks[j] + ' · ' + co.name + (off ? ' · Absent' : mismatch ? ' · Other arm' : ''),
                off || !!mismatch,
              );
            })
            .join('')
        : options.map((name, v) => opt(v, name)).join('');
    return `<label>${orderLabels[key]}<select data-study="${key}">${choices}</select></label>`;
  };
  const controls = branches[i].nodes
    .map((n) => (Object.hasOwn(settings, n.key) ? select(n.key as Setting) : ''))
    .join('');
  if (i === 0 && studied(c, 'ledger')) {
    notes.push(`${b.issue.protectedStores} supplies protected from extra rations and support fees.`);
    if (studied(c, 'carpentry'))
      notes.push('Provisions add 2 loads. Stretchers exchange 2 loads for 1 team.');
    if (studied(c, 'packing')) notes.push('A local depot offers 4 supplies on the march at 50 reputation.');
  }
  if (i === 1 && studied(c, 'nursing')) {
    const p = carePlan(c);
    if (studied(c, 'relays')) notes.push('Bearer relays · 3 extra stretcher teams.');
    notes.push(`${p.beds} beds · ${p.bearers} teams · ${p.seconds}s per patient`);
  }
  if (i === 2 && studied(c, 'signals')) {
    const path = b.orders?.script.path;
    notes.push(
      path?.length
        ? path
            .slice(0, studied(c, 'instructors') ? 2 : 1)
            .map((p) => p.name)
            .join(' → ')
        : 'No objective orders on this field.',
    );
    notes.push('Orders repeat until changed. Garrisons stay put. Manual orders take priority.');
    if (studied(c, 'survey'))
      notes.push('Choose the same arm for relief. The reserve moves at 60 fatigue within 110 m.');
    if (studied(c, 'rally')) notes.push('A living bearer gives +14 points to rally chances within 45 m.');
  }
  if (i === 3 && studied(c, 'surveyors')) {
    notes.push('Compare routes after victory. Hold Space to see surveyed ground.');
    const reports = scoutNotes(b).filter((n) => n.kind !== 'watch');
    for (const p of reports)
      notes.push(p.text + (p.kind === 'road' ? ` · ${Math.round(p.x)}, ${Math.round(p.z)}` : ''));
    if (studied(c, 'landmarks')) {
      const previous = c.history.filter((r) => fieldIndex(c, r.night) === b.map).at(-1);
      if (previous)
        notes.push(`Previous return · ${previous.lost.length} dead · ${previous.hurt.length} wounded`);
    }
  }
  if (i === 4 && studied(c, 'rolls')) {
    const named = new Set(c.history.flatMap((r) => r.curse?.named ?? []));
    for (const [title, list] of [
      ['Missing', c.roster.filter((m) => m.struck === 'desertion')],
      ['Risen', c.roster.filter((m) => named.has(m.id))],
    ] as const)
      notes.push(
        title +
          ' · ' +
          list.length +
          (list.length
            ? ' · ' +
              list
                .slice(-3)
                .map((m) => m.name)
                .join(', ')
            : ''),
      );
    if (studied(c, 'search'))
      notes.push(
        'Search instead of gathering for 10s to find a missing private and 2 supplies. Escorts need a vacant place.',
      );
    if (studied(c, 'watch')) notes.push('Hold Space to check burial sites.');
  }
  if (i === 5 && studied(c, 'winter')) {
    const n = campaignLength(c) - c.night;
    const forecast = Array.from(
      { length: Math.min(n, 3) },
      (_, j) => winterAt(c, c.night + 1 + j) + ' °C',
    ).join(' → ');
    notes.push(n ? 'Next marches · ' + forecast : 'Last battle of this campaign.');
    notes.push(
      'Issue road orders after victory. Cold weather options open below 0 °C.' +
        (c.column?.cached ? ' 8 supplies cached.' : ''),
    );
  }
  if (i === 6) {
    const t = torchKit(c);
    notes.push('Throw ' + t.reach + ' m · Burn ' + (t.duration * 2.5) + ' s' +
      ' on dry ground · ' + Math.round(t.power * 100) + '% damage. Press T in battle.');
  }
  return controls || notes.length
    ? `<aside class="study-orders">
 ${controls ? `<div>${controls}</div>` : ''}
 ${notes.map((t) => `<p>${safe(t)}</p>`).join('')}
 ${i === 1 ? button('camp-tab:hospital', 'medic', 'Set hospital orders') : ''}
 </aside>`
    : '';
}
function researchPanel(g: Session) {
  const { c, studyBranch } = g,
    points = researchPoints(c);
  const menu = branches
    .map(({ title, nodes }, index) => {
      const count = nodes.filter((n) => studied(c, n.key)).length;
      return button(
        'research-branch:' + index,
        '',
        title + '<small>' + count + ' / ' + nodes.length + '</small>',
        title,
        index === studyBranch ? 'chosen' : '',
      );
    })
    .join('');
  const tree = branches[studyBranch].nodes
    .map((node) => {
      const { key, name, icon: mark, needs, effect } = node,
        cost = studyCost(c, node);
      const missing = needs.filter((k) => !studied(c, k)).map((k) => findStudy(k)!.name);
      const done = !!studied(c, key);
      const locked = missing.length > 0;
      const tip = done
        ? 'In service'
        : locked
          ? 'Requires ' + missing.join(' and ')
          : points < cost
            ? 'Need ' + (cost - points) + ' more RP'
            : 'Spend ' + cost + ' RP';
      const label = done ? '✓ Learned' : locked ? 'Locked · ' + cost + ' RP' : cost + ' RP';
      return button(
        'camp-study:' + key,
        '',
        '<b>' +
          icon(mark) +
          safe(name) +
          '</b><span>' +
          safe(effect) +
          '</span><strong>' +
          label +
          '</strong>',
        name + ' · ' + tip + ' · ' + effect,
        'study-node ' + (done ? 'learned' : locked ? 'locked' : points < cost ? 'saving' : 'ready'),
        done || locked || points < cost,
      );
    })
    .join('');
  return `<section class="research-book">
    <div class="camp-detail">${icon('book')} ${points} research points · +${researchIncome(c)} next win</div>
    <p>+1 for all orders · Staff college pays ${c.route?.itinerary === 'europe' ? 'on the first win per theatre' : 'per win'}.</p>
    <div class="branch-tabs">${menu}</div>
    ${staffOrders(g)}
    <div class="branch-tree">${tree}</div>
    <p>Complete both paths to unlock ${branches[studyBranch].nodes[5].name}. ${campaignLength(c) <= 30 ? 'Reduced costs apply on short campaigns.' : 'Studies last the full campaign.'}</p>
  </section>`;
}
function hospitalOrders(g: Session) {
  const { c, b } = g;
  if (!b.hospital || !standing(c, 'ward')) return '';
  const care = c.baggage!.care!;
  const selected = care.company;
  const orders = studied(c, 'nursing');
  const ward = studied(c, 'rounds');
  const flag = selected !== undefined && b.hospital.eligible(b, selected);
  const list = c.companies
    .map((co, i) =>
      b.hospital!.eligible(b, i)
        ? button(
            'aid-cover:' + i,
            '',
            ranks[i],
            co.name + ' · ' + b.squads[i].men.length + ' deployed',
            flag && selected === i ? 'chosen' : '',
          )
        : '',
    )
    .join('');
  const priority = Object.entries(wardOrders)
    .map(([k, label]) =>
      button(
        'ward-order:' + k,
        '',
        label,
        'Applies to crews, group treatment and dawn discharges',
        wardOrder(c) === k ? 'chosen' : '',
      ),
    )
    .join('');
  const last = c.history.at(-1);
  const report = last?.night === c.night - 1 ? last.care : undefined;
  return `<div class="care-orders">
    <strong>${icon('medic')} Stretcher post ${orders ? (flag ? '· ' + ranks[selected!] + ' Company' : '· None') : '· Field nursing required'}</strong>
    <p>${orders ? 'Choose a starting company. Use Rescue in battle to move the post.' : 'Study Field nursing to build aid posts and mark a collection area.'} Casualties within ${coverage} m get priority on two trips in three. Every third trip takes the nearest safe casualty anywhere. Bearers avoid live zombies.</p>
    ${orders ? `<p><b>Battlefield aid posts</b> · ${4 + Math.round(activeRank(c, 'beds'))} beds each · ${Number((8 + carePlan(c).seconds).toFixed(1))} s per patient. Build on the field to shorten stretcher trips.</p>` : ''}
    ${orders ? `<div>${button('aid-cover:none', '', 'None', 'Collect across the field', flag ? '' : 'chosen')}${list}</div>` : ''}
    ${selected !== undefined && !flag ? '<p class="camp-state">Chosen company absent. Choose another company or clear the post.</p>' : ''}
    ${ward ? `<strong>Ward priority</strong><div>${priority}</div><p>Applies within each area, to group treatments and at dawn.</p>` : button('medical-research', 'book', orders ? 'Study Ward rounds · Priorities' : 'Medical corps · Research')}
    ${report ? `<p><b>Last battle</b> · ${report.awaiting} awaiting pickup · ${report.carried} on stretchers · ${report.admitted} in beds · ${report.rescued} rejoined</p>` : ''}
    ${care.inherited ? `<p>Includes ${care.inherited} beds carried over from earlier service.</p>` : ''}
  </div>`;
}
function goods(g: Session) {
  const { c, b, campTab: tab } = g,
    h = carePlan(c),
    r = campRanks(c);
  const items = tabs[tab].goods
    .filter((k) => k !== 'school' || !c.route?.custom)
    .map((k) => {
      const category =
        k === 'wagons'
          ? 'Supply train'
          : k === 'billets'
            ? 'Quarters & training'
            : k === 'forge'
              ? 'Workshop'
              : '';
      return (category ? '<div class="yard-heading">' + category + '</div>' : '') + project(c, k);
    })
    .join('');
  const small = (msg: string) => '<div class="camp-detail">' + msg + '</div>';
  if (tab === 'research') return researchPanel(g);
  if (tab === 'support') return support(g);
  if (tab === 'march' && onMarch(c)) return marchingCamp(c, chest);
  if (tab === 'repairs') {
    const list = damages(c);
    const train =
      c.refugees < 100
        ? '<div class="camp-item">' +
          chest +
          '<div><strong>Convoy</strong><p class="camp-state">' +
          (c.refugees ? c.refugees + '% intact' : 'Lost · No rally point') +
          '</p><meter min="0" max="100" value="' +
          c.refugees +
          '"></meter></div>' +
          button(
            'bolster',
            'coin',
            c.refugees ? 'Repair 10% · 12' : 'Rebuild · 12',
            'Restore 10% integrity for 12 crowns',
            'camp-buy',
            c.stores < 12,
          ) +
          '</div>'
        : '';
    return list.length || train
      ? small(
          'Keep the convoy and at least one of the hospital, barracks and baggage train intact so troops can rally.',
        ) +
          train +
          list.map((s) => repair(c, s)).join('')
      : small('The camp is in good order. Damaged facilities can be repaired here after battle.');
  }
  if (tab === 'hospital') {
    const ambulance = issuePlan(c, b.party?.cost).detail === 'ambulances' ? extraTeams(r.ambulances) : 0;
    return (
      (!b.hasCamp
        ? small('Fixed force · The hospital stays here. No treatment during the next battle.')
        : '') +
      small(
        standing(c, 'ward')
          ? tentCount(c) +
              (tentCount(c) === 1 ? ' tent · ' : ' tents · ') +
              (h.beds + ambulance * 2) +
              ' beds · ' +
              (h.bearers + ambulance) +
              ' teams · ' +
              Number(h.seconds.toFixed(1)) +
              's per patient' +
              (ambulance ? ' · Crew included' : '')
          : 'Hospital destroyed · Repairs needed',
      ) +
      '<div class="camp-row">' +
      button('hospital', 'medic', 'Triage · ' + b.issue.wounded, 'Treat the wounded on the muster roll') +
      '<span>' +
      h.discharge +
      ' free discharges at dawn</span></div>' +
      hospitalOrders(g) +
      items +
      quarantine(c, chest)
    );
  }
  if (tab === 'defences')
    return (
      small('These defences travel with the camp and deploy on the rear road.') +
      items +
      '<div class="camp-garrison"><b>' +
      icon('fort') +
      ' Rear guard</b><p>' +
      (r.walls
        ? (c.baggage!.rank.walls >= 15
            ? 'Four walls'
            : c.baggage!.rank.walls >= 7
              ? 'Rear wall at level 15'
              : 'Side walls at level 7') +
          ' · ' +
          Math.round(200 + r.walls * 130) +
          ' HP each'
        : 'No breastworks') +
      '</p><p>' +
      (r.guard
        ? b.towers.filter((post) => post.life > 0).length +
          ' / ' +
          b.towers.length +
          ' towers · ' +
          b.towers.reduce((n, post) => n + (post.life ? (post.sentries ?? 0) : 0), 0) +
          ' sentries · ' +
          Number(towerRange(r.guard).toFixed(1)) +
          'm range · ' +
          Math.round(220 + r.guard * 70 + 90 * (r.palisade || 0)) +
          ' HP each'
        : 'No guardhouse') +
      '</p></div>' +
      '<div class="camp-row">' +
      button('camp-view', 'eye', 'Inspect camp', 'See your camp on the battlefield') +
      '</div>'
    );
  return (
    small(
      (closing(c) ? treatmentLeft(c) + ' treatments · ' : b.reserves + ' reserves · ') +
        workCap(c) +
        ' field works · ' +
        convoyReturn(c) +
        ' supplies per victory',
    ) + items
  );
}
export function showCamp(g: Session, keep: boolean) {
  const { c, b } = g,
    t = c.baggage!,
    n = issuePlan(c, b.party?.cost),
    damaged = damages(c).length + Number(c.refugees < 100),
    holder = el('shade');
  const reading = keep ? holder.querySelector('.post-copy')?.scrollTop : 0;
  const fullPage = keep && !!holder.querySelector('.leg-spread.reading');
  const scroll = keep ? el('camp-orders')?.scrollTop : 0,
    top = keep ? el('camp-body')?.scrollTop : 0;
  const focus = (document.activeElement as HTMLElement)?.dataset.action;
  const scene = bivouac(b.map);
  const pins = posts
    .map((k) => {
      const [, , , , , title, mark] = campPosts[k],
        site = stationFor(k);
      const hurt = site && !standing(c, site);
      return button(
        'inspect:' + k,
        mark,
        '<span>' + title + '</span>',
        campHint(c, k),
        'camp-place' + (k === g.campPost ? ' chosen' : '') + (hurt ? ' damaged' : ''),
      );
    })
    .join('');
  const stops = g.tour && g.campRound !== undefined ? rounds(c) : undefined;
  const stop = stops?.[g.campRound ?? 0];
  const round = stop
    ? `<aside class="camp-stop" aria-label="Camp rounds">
     <div><b>${safe(stop.name)}</b><span>${(g.campRound ?? 0) + 1} / ${stops!.length}</span></div>
     <p>${safe(stop.detail)}</p>
     <nav>${button('tour:back', '', '‹ Back')}${stop.link ? button(stop.link[0], '', stop.link[1]) : ''}${button('tour:forward', '', 'Next ›')}</nav>
    </aside>`
    : '';
  const look = (key: string, mark: string, label: string, tip: string) =>
    button(
      'tour:' + key,
      mark,
      label,
      tip,
      (key === 'night' && g.lampLight) || (key === 'walk' && g.onFoot) ? 'chosen' : '',
    );
  const inspector = () => {
    const post = g.campPost;
    if (!post) return '';
    const [, , , , , title] = campPosts[post];
    const action =
      post === 'fire'
        ? button('service', 'award', 'Service records')
        : post === 'horses'
          ? button('muster', 'horse', 'Muster roll')
          : post === 'headquarters'
            ? button('staff', 'flag', 'Staff')
            : post === 'ward'
              ? button('hospital', 'medic', 'Triage')
              : post === 'billets'
                ? button('hire', 'people', 'Recruit')
                : '';
    return (
      '<div class="visiting-post"><b>' +
      title +
      '</b>' +
      action +
      look('home', 'reset', '', 'Return to overview') +
      '</div>'
    );
  };

  const report = c.history.at(-1)?.supply;
  const march = lastLeg(c);
  const subtitle = march
    ? 'On the march · ' +
      march.died +
      ' died · ' +
      march.left +
      ' missing · ' +
      march.recovered +
      ' returned to duty'
    : report
      ? 'Last battle · ' +
        report.returned +
        ' returned to duty · +' +
        report.earned +
        ' supplies' +
        (report.research ? ' · +' + report.research + ' RP' : '')
      : (scene?.title ?? 'Army camp');
  const guides: Record<CampTab, string> = {
    train: 'Build up the wagon train, quarters and training grounds',
    hospital: 'Care for casualties and improve the hospital',
    defences: 'Protect the rear of the camp',
    repairs: 'Restore damaged facilities',
    support: 'Pack one support crew for the next battle',
    march: 'Plan the next march and fund local services',
    research: 'Spend research points on permanent campaign bonuses',
  };
  const tabsHtml = (Object.keys(tabs) as CampTab[])
    .filter((k) => k !== 'march' || onMarch(c))
    .map((k) =>
      button(
        'camp-tab:' + k,
        tabs[k].icon,
        tabs[k].title + (k === 'repairs' && damaged ? ' ' + damaged : ''),
        guides[k],
        k === g.campTab ? 'chosen' : k === 'repairs' && damaged ? 'damaged' : '',
      ),
    )
    .join('');
  const rationHtml = (Object.keys(rations) as Ration[])
    .map((k) => {
      const price = Math.ceil(n.need * (k === 'lean' ? 0.5 : k === 'hearty' ? 2 : 1));
      return button(
        'ration:' + k,
        '',
        rations[k].name + ' ' + chest + price,
        rations[k].text,
        k === n.selected ? 'chosen' : '',
      );
    })
    .join('');
  const message =
    t.detail && !n.detail
      ? 'Crew stood down · Check supplies and repairs.'
      : n.detail
        ? improvements[n.detail].name + ' packed · ' + n.detailCost + ' supplies'
        : n.ration !== n.selected
          ? 'Short of supplies · ' + rations[n.ration].name.toLowerCase() + ' rations today.'
          : rations[n.ration].text;
  const count = (mark: string, label: string, num: number | string) =>
    '<div>' + icon(mark) + '<span>' + label + '</span><b>' + num + '</b></div>';
  holder.innerHTML = `<section class="camp-office ${g.tour ? 'tour' : ''} ${g.onFoot ? 'on-foot' : ''}" role="dialog" aria-modal="true" aria-label="Army camp">
 ${campTitle(g)}
 <div class="camp-body" id="camp-body"><div class="camp-picture">
 <div class="camp-paint${stop?' on-rounds':''}" id="camp-art" role="region" aria-label="Camp of ${safe(c.name)}">${pins}
 ${button('review-ground', 'line', '<span>Parade</span>', paradeHint, 'camp-place parade-pin')}
 <div class="project-marker" hidden></div>
 <nav class="camp-camera">${look('map', 'eye', g.tour ? 'Manage' : 'Explore', 'Show the whole camp')}${look('walk', 'people', g.onFoot ? 'Overhead' : 'Walk', 'Walk through camp with WASD · Drag to look')}${look('night', 'sun', '', 'Change the time of day')}${stop?look('home','','End rounds','Close the tour and return to the camp overview'):look('rounds','scout','Rounds','Visit the people and buildings of the camp')}</nav>${round}
 <nav class="camp-lens">${look('left', 'reset', '', 'Turn left · Q')}${look('right', 'reset', '', 'Turn right · E')}${look('out', 'minus', '', 'Zoom out')}${look('in', 'plus', '', 'Zoom in')}${look('home', 'scout', '', 'Return to overview · Home')}</nav>
 <div class="camp-hint"></div><div class="camp-hover" role="tooltip" hidden></div></div>
 <div class="camp-caption">${c.guard ? button('guard-roll', 'crown', march?.guard ? (march.guard > 0 ? march.guard + ' veterans return · Inspect the Guard' : -march.guard + ' veterans enter the Guard · Inspect roll') : c.guard.returnDay ? 'Imperial Guard · View veterans' : 'Veterans on Guard service · View roll', 'Open the Guard roll and inspect individual service', 'guard-link') : safe(subtitle)}</div>
 <div class="camp-roll">${count('people', 'Fit', n.personnel)}${count('medic', 'In care', n.wounded)}${count('grave', 'Dead', n.dead)}
 ${count('tent', 'Roll', enlisted(c) + '/' + troopCap(c))}${count('horse', 'Horses', n.horses)}${count('fort', 'Guns', n.guns)}</div>
 <div class="camp-food"><div><strong>March rations</strong><span>After issue &nbsp; ${chest} ${t.supplies - n.issued}</span></div><div class="camp-choices">${rationHtml}</div>
 <p class="${(t.detail && !n.detail) || n.ration !== n.selected ? 'camp-state' : ''}">${message}</p></div>
 </div>
 <div class="camp-ledger">${headquartersBooks(g)}<nav>${tabsHtml}</nav>${inspector()}<div id="camp-orders">${goods(g)}</div>
 <div class="camp-note">${damaged ? button('camp-tab:repairs', 'hammer', damaged + ' damaged · View repairs', '', 'damaged') : closing(c) ? 'No replacements · See March for winter kit and the return.' : g.campTab === 'research' ? 'Spend RP here · Spend renown in Traditions' : 'Facilities can fall in battle. Rebuild here between marches.'}</div></div></div>
 ${campFooter(g)}
 </section>`;

  for (const canvas of holder.querySelectorAll<HTMLCanvasElement>('[data-project]')) {
    const k = canvas.dataset.project as Project;
    paintCamp(canvas, c, b.map, k);
    if (g.campPost === postFor(k)) canvas.closest('.camp-item')?.classList.add('visiting');
  }
  el('camp-orders').scrollTop = scroll ?? 0;
  el('camp-body').scrollTop = top ?? 0;
  if (g.arrival && canShowLeg(c)) return showLeg(g, holder, reading, fullPage);
  const candidates = Array.from(holder.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
  const selected = keep && focus ? candidates.find((it) => it.dataset.action === focus) : undefined;
  (selected ?? holder.querySelector<HTMLButtonElement>('.camp-deploy'))?.focus({ preventScroll: true });
}
export function campTitle(g: Session, review = false) {
  const c = g.c,
    t = c.baggage!,
    title = safe(maps[g.b.map].name);
  return `<header class="camp-title"><span>${eagle}</span>
 <div class="camp-switch" role="navigation" aria-label="Army headquarters">
 ${button('quarters', 'tent', 'Camp', 'Manage facilities and rations', review ? '' : 'chosen')}
 ${button('review', 'book', 'Parade', 'Review soldiers, skills, equipment, banners and recruitment', review ? 'chosen' : '')}</div>
 <small>${c.night} · ${title}</small>
 <div class="camp-purse"><span data-tip="Crowns for regiments and field works">${icon('coin')}${c.stores}</span><span data-tip="Renown for traditions">${icon('award')}${c.glory}</span>${button('research-desk', 'book', researchPoints(c) + ' RP', 'Research points · Open the camp research tree', 'rp-balance')}<b data-tip="Supplies for the march and camp upgrades">${chest}<i>Supplies</i> ${t.supplies}/${carrying(c)}</b></div>
 ${button('leave-camp', 'close', '', g.picking ? 'Return to the field with the confirmed companies' : 'Return to the field', 'square-btn')}</header>`;
}
function campFooter(g: Session) {
  const b = g.b;
  const choosing = g.panel === 'posting' && b.party;
  const deploy = choosing
    ? button(
        'pick-apply',
        'flag',
        'Deploy ' + g.picks.length,
        'Confirm companies and arrange the line · Enter',
        'camp-deploy',
        !choosing.valid(g.picks),
      )
    : button(
        'camp-deploy',
        'flag',
        'Start next mission',
        b.party ? 'Mission briefing · ' + b.party.order.name : 'Deploy at ' + safe(maps[b.map].name),
        'camp-deploy',
      );
  return `<footer>${button('road', 'scout', 'Campaign map')}${g.panel === 'base' && canShowLeg(g.c) ? button('leg-open', 'flag', alternateDuty(g.c) ? 'Choose orders' : 'March route') : ''}<span data-tip="${supportNotes[b.support]}">${supportNames[b.support]} · ${b.orders?.ceremonial ? "Open city" : `${b.plan.total.toLocaleString()} attackers · ${b.plan.waveCounts.length} waves`}</span>${deploy}</footer>`;
}
function skillPoints(g: Session, j: number) {
  if (!g.b.squads[j]) return 0;
  const q = progress(g.c.companies[j], g.b.squads[j].merit);
  return q.stats + q.perks;
}
function headquartersBooks(g: Session) {
  const points =
    g.panel === 'growth'
      ? g.memberIds.reduce((sum, j) => sum + skillPoints(g, j), 0)
      : skillPoints(g, g.reviewCompany);
  const links = [
    ['growth', 'award', 'Skills'],
    ['equipment', 'shield', 'Gear'],
    ['hire', 'people', 'Recruit'],
  ]
    .map(([key, mark, title]) =>
      button(
        g.campReview ? 'review-ledger:' + key : key,
        mark,
        title + (key === 'growth' && points ? ' <strong>' + points + '</strong>' : ''),
        title,
        g.panel === key ? 'chosen' : '',
      ),
    )
    .join('');
  return reviewBooks(g, true, links);
}
export function reviewGround(g: Session, book: string) {
  const c = g.c,
    i = g.reviewCompany,
    co = c.companies[i],
    men = available(c, i);
  const level = progress(co, g.b.squads[i].merit).level;
  const title = companyTitle(co, level);
  const armsAtCamp = cardOrder(c.companies);
  const single = armsAtCamp.length < 2;
  const batch =
    ['growth', 'perks', 'banners', 'hire'].includes(g.panel ?? '') && g.companyScope !== 'Company';
  const ids = batch ? g.memberIds : [i],
    eligible = batch ? g.recipients().map((s) => s.id) : [];
  const picker = armsAtCamp
    .map((j) => {
      const unit = c.companies[j],
        n = skillPoints(g, j),
        fit = available(c, j).length;
      const toggle = eligible.includes(j),
        on = ids.includes(j);
      const label =
        (toggle ? (on ? 'Exclude ' : 'Include ') : 'Inspect ') +
        ranks[j] +
        ' · ' +
        unit.name +
        ' · ' +
        arms[unit.arm].name +
        ' · ' +
        fit +
        ' fit' +
        (n ? ' · ' + n + ' points available' : '');
      return `<button type="button" class="company-card ${j === i ? 'chosen' : ''} ${toggle ? (on ? 'included' : 'excluded') : ''}" aria-pressed="${on}" data-action="${toggle ? 'include' : 'review-focus'}:${j}" data-tip="${safe(label)}">
      <img src="${companyPortrait(c, j)}" alt=""><b>${ranks[j]}</b><small>${fit}</small>
      <span>${arms[unit.arm].name}</span>${n ? '<em>+' + n + '</em>' : ''}</button>`;
    })
    .join('');
  return `<div class="army-desk"><div class="camp-office review-trim">${campTitle(g, true)}
 <aside class="parade-view">
 <div id="review-art" role="region" aria-label="On parade · ${safe(co.name)}" data-tip="Drag to turn · Wheel to zoom · Double-click to reset">
 <div class="parade-head">${icon('flag')}${safe(c.name)}</div>
 <div class="parade-controls">${button('parade-turn:left', 'back', '', 'Turn left')}${button('parade-turn:out', 'minus', '', 'Zoom out')}${button('parade-turn:reset', 'reset', '', 'Reset view')}${button('parade-turn:in', 'plus', '', 'Zoom in')}${button('parade-turn:right', 'right', '', 'Turn right')}</div>
 </div>
 <div class="parade-ledger"><div class="parade-name">${button('review-step:-1', 'back', '', 'Previous company · ←', '', single)}
 <div><strong>${ranks[i]} · ${safe(co.name)}${title ? ' · ★ ' + title : ''}</strong><small>Lv ${level} · ${arms[co.arm].name} · ${men.length} fit${g.picking && g.b.party ? (g.lineCompanies!.includes(i) ? ' · Field' : ' · Reserve') : !g.b.onField(i) ? ' · Reserve' : ''}</small></div>
 ${button('review-step:1', 'right', '', 'Next company · →', '', single)}</div>
 <nav class="parade-list" aria-label="Company cards" data-current="${i}">${picker}
 ${g.campReview && !closing(c) ? button('review-ledger:hire', 'people', '+ Company ' + c.companies.length + '/' + slots(c) + '<br>' + openBillets(c) + ' free troop spaces', 'Open recruitment. New companies bring their own recruits.', 'minor') : ''}</nav>
 ${combatReadout(g, ids)}</div></aside>
 ${headquartersBooks(g)}${campFooter(g)}</div>${book}</div>`;
}
