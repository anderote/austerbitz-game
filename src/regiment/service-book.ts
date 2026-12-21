import { atCamp, carrying } from './baggage';
import {
  reserveBonus,
  nextReserveBonus,
  reserveRate,
  honourRate,
  trophies,
  prizeValue,
  gradeOf,
  suitOf,
  suitNames,
  suitIcons,
  grades,
  flagXP,
  strongestSet,
  saleQuote,
  bulkSelection,
} from './spoils';
export { trophies } from './spoils';
import { button } from './hud';
import { type Session, safe } from './state';
import { companyPortrait, icon } from './insignia';
import { ranks, maps, fieldIndex } from './world';
import { uniforms } from './career';
import { type Campaign, type Soldier, jobs, arms, fit, gradeName } from './regiment';
import { corps } from './units';
import { service } from './growth';
import { apportion } from './ranks';
import {
  distinctions,
  distinction,
  honours,
  temperament,
  temperaments,
  ambition,
  scars,
  medals,
  veteran,
  novice,
  type Medal,
  type Colours,
  type Citation,
} from './distinctions';
import './service-book.css';

const face = (c: Campaign, m: Soldier) =>
  '<img class="likeness" src="' + companyPortrait(c, m.company, m) + '" alt="">';
export const award = (key: Medal) => {
  const [name, condition, colour] = medals[key];
  return (
    '<span class="decoration" data-tip="' +
    safe(condition) +
    '"><i style="--silk:' +
    colour +
    '"></i>' +
    name +
    '</span>'
  );
};
const nameLink = (m: Soldier) =>
  '<button class="service-link" data-action="person:' + m.id + '">' + safe(m.name) + '</button>';
const label = (c: Campaign, m: Soldier) => ranks[m.company] + ' · ' + safe(c.companies[m.company].name);
const colour = (n: number) => '#' + n.toString(16).padStart(6, '0');
export function regimentalFlag(t: Colours) {
  const u = uniforms[t.enemy],
    cloth = t.corrupt ? '#302037' : colour(u.flag);
  return (
    '<span class="pennon ' +
    suitOf(t) +
    ' quality-' +
    gradeOf(t) +
    '" style="--cloth:' +
    cloth +
    ';--facing:' +
    colour(u.facing) +
    ';--centre:' +
    colour(u.coat) +
    '"><i></i></span>'
  );
}

export function citationLine(c: Campaign, r?: Citation) {
  if (!r) return '';
  const names = new Map(c.roster.map((m) => [m.id, m]));
  const items: string[] = [];
  for (const f of r.colours) {
    const soldier = names.get(f.man);
    items.push(
      regimentalFlag(f) +
        '<span><strong>' +
        safe(soldier?.name) +
        '</strong> took the ' +
        (f.corrupt ? 'black' : f.enemy) +
        ' colours of No. ' +
        f.number +
        ' · ' +
        suitNames[suitOf(f)] +
        ' · ' +
        grades[gradeOf(f)] +
        ' · ' +
        ranks[f.company] +
        ' Company' +
        (f.grade ? ' · +' + flagXP(f) + ' company XP, +' + gradeOf(f) + ' XP per survivor' : '') +
        '</span>',
    );
  }
  for (const id of r.captains) {
    const m = names.get(id);
    if (m)
      items.push(
        face(c, m) +
          '<span><strong>' +
          safe(m.name) +
          '</strong> took command of ' +
          label(c, m) +
          '.</span>',
      );
  }
  for (const name of r.earned)
    items.push(icon('award') + '<span>Tradition earned · ' + safe(name) + '</span>');
  const totals = [
    r.medals ? r.medals + ' decorations' : '',
    r.scars ? r.scars + ' scars' : '',
    r.taught ? r.taught + ' recruits trained' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  if (!totals && !items.length) return '';
  return (
    '<details class="citation"><summary>' +
    icon('award') +
    ' Regimental record · ' +
    (totals || items.length + ' entries') +
    '</summary>' +
    items.map((s) => '<div>' + s + '</div>').join('') +
    r.heroes
      .map((id) => names.get(id))
      .filter((m): m is Soldier => !!m && !r.captains.includes(m.id))
      .map(
        (m) =>
          '<div>' +
          face(c, m) +
          '<span>' +
          safe(m.name) +
          ' · ' +
          (r.ribbons?.[m.id] ?? m.personal?.medals ?? []).map((k) => medals[k][0]).join(' · ') +
          '</span></div>',
      )
      .join('') +
    '</details>'
  );
}
export function personalDetails(c: Campaign, m: Soldier) {
  if (!c.route) return '';
  const a = ambition(c, m),
    [title, effect] = temperaments[temperament(c, m)];
  const previous = m.personal?.predecessor
    ? c.roster.find((s) => s.id === m.personal!.predecessor)
    : undefined;
  const summary = m.personal?.met
    ? 'Fulfilled on day ' + m.personal.met
    : Math.min(a.earned, a.goal) + ' / ' + a.goal;
  const mentor = m.personal?.mentor;
  return (
    '<section class="personal-book">' +
    '<div class="service-intent"><b>' +
    title +
    '</b> · ' +
    (m.role === 'officer' ? 'As captain' : 'If promoted to captain') +
    ' · ' +
    effect +
    '</div>' +
    '<div class="service-intent"><b>Ambition</b> · ' +
    a.text +
    ' · ' +
    summary +
    '</div>' +
    (previous ? '<div>Successor to Captain ' + safe(previous.name) + '</div>' : '') +
    (mentor
      ? '<div><b>Instructor</b> · ' +
        (m.personal?.taught ?? 0) +
        ' lessons · ' +
        Math.max(0, mentor + 4 - c.night) +
        ' battles left</div>'
      : '') +
    (m.personal?.scars ?? [])
      .map((k) => '<div class="scar-note"><b>' + scars[k][0] + '</b> · ' + scars[k][1] + '</div>')
      .join('') +
    '<div class="medal-band">' +
    (m.personal?.medals ?? []).map(award).join('') +
    '</div>' +
    (c.status === 'camp' && veteran(c, m)
      ? button(
          'offer:' + m.id,
          'book',
          'Transfer as instructor',
          'Review eligible companies before transferring.',
          'minor',
        )
      : '') +
    '</section>'
  );
}
const selector = (g: Session) =>
  g.campReview
    ? ''
    : '<div class="switcher">' +
      g.c.companies
        .map((co, i) => button('company:' + i, '', ranks[i], co.name, g.id === i ? 'active' : ''))
        .join('') +
      '</div>';
function officers(g: Session) {
  const c = g.c;
  const captains = c.roster.filter((m) => !m.fallen && m.role === 'officer');
  const serving = captains.filter((m) => fit(c, m));
  return (
    '<div class="service-explainer"><span><b>' +
    serving.length +
    ' of ' +
    c.companies.length +
    ' captains present.</b> If a captain falls, command passes after victory to the senior fit sergeant or private with at least 12 XP.</span>' +
    button('staff', 'drum', 'Appointments') +
    '</div>' +
    '<div class="officer-list">' +
    c.companies
      .map((co, i) => {
        const m = captains.find((m) => m.company === i);
        const company = ranks[i] + ' · ' + safe(co.name);
        if (!m)
          return (
            '<button data-action="vacancy:' +
            i +
            '" class="officer-sheet vacancy">' +
            icon('flag') +
            '<div><small>' +
            company +
            '</small><strong>Vacant</strong><span>Choose a successor</span></div></button>'
          );
        const [title, effect] = temperaments[temperament(c, m)],
          amb = ambition(c, m);
        return (
          '<button type="button" class="officer-sheet" data-action="person:' +
          m.id +
          '" data-tip="' +
          safe(effect) +
          '">' +
          face(c, m) +
          '<div><small>' +
          company +
          '</small><strong>' +
          safe(m.name) +
          '</strong><span>' +
          (fit(c, m)
            ? title + ' · ' + m.xp + ' XP · ' + m.served + ' battles'
            : 'In hospital · Day ' + m.returnDay) +
          '</span></div>' +
          '<em>' +
          (m.personal?.met ? '✓ ' : '') +
          amb.text +
          '</em></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
export function instructors(c: Campaign, id: number) {
  const arm = corps(c.companies[id].arm);
  return c.roster
    .filter((m) => m.company !== id && veteran(c, m) && corps(c.companies[m.company].arm) === arm)
    .sort((a, b) => b.xp - a.xp || a.id - b.id);
}
function cadre(g: Session) {
  const { c, id } = g,
    co = c.companies[id],
    recipient = novice(c, id);
  const eligible = instructors(c, id),
    m = eligible.find((m) => m.id === g.instructor) ?? eligible[0];
  const included = new Set<number>(),
    rows: Soldier[] = [];
  for (const p of eligible)
    if (!included.has(p.company)) {
      included.add(p.company);
      rows.push(p.company === m?.company ? m : p);
    }
  return (
    '<div class="service-explainer"><span><b>Choose a receiving company.</b> Exchange one recruit for a veteran of the same arm. After each of four battles, a surviving instructor grants up to eight new soldiers 4 XP each on victory, up to Regular.</span></div>' +
    selector(g) +
    '<div class="service-exchange"><div><small>Receiving company</small><strong>' +
    ranks[id] +
    ' · ' +
    safe(co.name) +
    '</strong><span>' +
    arms[co.arm].name +
    '</span></div>' +
    (recipient
      ? '<div>' +
        face(c, recipient) +
        '<small>Outgoing recruit</small>' +
        nameLink(recipient) +
        '<span>' +
        recipient.xp +
        ' XP</span></div>'
      : '<div><b>No recruit available</b><span>Choose a different company.</span></div>') +
    (m
      ? '<div>' +
        face(c, m) +
        '<small>Incoming instructor</small>' +
        nameLink(m) +
        '<span>' +
        m.xp +
        ' XP · ' +
        ranks[m.company] +
        '</span></div>'
      : '<div><b>No veteran available</b></div>') +
    button(
      'exchange:' + (m?.id ?? 0),
      '',
      'Exchange',
      'Both soldiers keep their records. Company XP stays with the colours.',
      'primary',
      !recipient || !m,
    ) +
    '</div>' +
    '<p class="caption">Company XP remains where it was earned. Each soldier may transfer once per day. The receiving company keeps the instructor.</p>' +
    (rows.length
      ? '<h4>Available instructors · ' +
        corps(co.arm) +
        '</h4><div class="service-cadre">' +
        rows
          .map(
            (p) =>
              '<button data-action="instructor:' +
              p.id +
              '" class="' +
              (p === m ? 'picked' : '') +
              '">' +
              face(c, p) +
              '<span><b>' +
              safe(p.name) +
              '</b><small>' +
              label(c, p) +
              ' · ' +
              p.xp +
              ' XP</small></span></button>',
          )
          .join('') +
        '</div>'
      : '<div class="no-record">A private becomes eligible after three battles and ' +
        (c.route?.grand ? 72 : 28) +
        ' XP.</div>') +
    '<p class="caption">Choose the leading veteran from each company above, or open any eligible private in the muster book.</p>'
  );
}

function traditions(g: Session) {
  const { c, id } = g,
    co = c.companies[id];
  return (
    selector(g) +
    '<div class="service-explainer"><b>' +
    ranks[id] +
    ' · ' +
    safe(co.name) +
    '</b><span>' +
    co.ribbons +
    ' victories</span></div>' +
    '<div class="legacy-list">' +
    distinctions
      .map((k) => {
        const [title, goal, text, reward] = honours[k],
          n = co.record?.[k] ?? (k === 'veterans' ? Math.min(goal, service(c, id)) : 0),
          met = distinction(co, k);
        return (
          '<div class="' +
          (met ? 'earned' : '') +
          '">' +
          icon(met ? 'award' : k === 'flags' ? 'flag' : k === 'survivors' ? 'medic' : 'star') +
          '<div><b>' +
          title +
          '</b><span>' +
          (met ? reward : n >= goal ? 'Confirm on the next victory.' : text) +
          '</span>' +
          (met ? '' : '<small>' + reward + '</small>') +
          '</div>' +
          '<strong>' +
          (met ? '✓' : n + ' / ' + goal) +
          '</strong><meter max="' +
          goal +
          '" value="' +
          n +
          '"></meter></div>'
        );
      })
      .join('') +
    '</div>' +
    (co.honours.length
      ? '<h4>Roll of honour</h4><p class="service-scroll">' +
        co.honours.slice().reverse().map(safe).join('<br>') +
        '</p>'
      : '')
  );
}
export function trophiesWall(g: Session) {
  const c = g.c,
    captures = trophies(c),
    roster = new Map(c.roster.map((m) => [m.id, m]));
  const stock = captures.filter((t) => !t.exchanged);
  const selected = g.trade.map((i) => captures[i]);
  const quote = saleQuote(selected),
    room = carrying(c) - (c.baggage?.supplies ?? 0),
    short = quote ? Math.max(0, quote.supplies - room) : 0,
    picked = new Set(g.trade),
    camp = atCamp(c),
    next = strongestSet(stock),
    max = bulkSelection(captures, room).length / 3;
  const bank = Number(honourRate(captures.length).toFixed(2)),
    bonus = reserveBonus(stock.length),
    after = Number(reserveRate(stock.length - selected.length).toFixed(2)),
    goal = nextReserveBonus(bonus);
  const rate = (n: number) => Number(reserveRate(n).toFixed(2));
  function selectionLabel() {
    if (!camp) return 'Sell in camp';
    if (short) return 'Need ' + short + ' more storage';
    const n = selected.length;
    if (quote) return `${n} flags · ${icon('wagon')} +${quote.supplies} · ${icon('coin')} +${quote.crowns}`;
    if (n) return n + ' selected · ' + (n % 3 ? 'Pick ' + (3 - (n % 3)) + ' more' : 'Check the arms');
    if (!next.length) return 'No complete sets';
    return max ? stock.length + ' flags available' : 'Need wagon space';
  }
  const card = (t: Colours, i: number) => {
    const chosen = picked.has(i);
    const man = roster.get(t.man),
      suit = suitOf(t);
    return `<div class="trophy-card ${chosen ? 'chosen' : ''} ${t.exchanged ? 'spent' : ''}">
      <button class="trophy-pick" aria-pressed="${chosen}" data-action="trade-flag:${i}" ${t.exchanged || !camp ? 'disabled' : ''} data-tip="${safe(maps[fieldIndex(c, t.day)].name)} · Day ${t.day}${t.wave ? ' · Wave ' + t.wave : ''} · ${ranks[t.company]} Company">
      <strong>${icon(suitIcons[suit])}${suitNames[suit]}</strong>
      ${regimentalFlag(t)}<span>${t.corrupt ? 'Black' : t.enemy} · № ${t.number}</span>
      <small>${grades[gradeOf(t)]} · ${ranks[t.company]} Co.</small>
      <b>${t.exchanged ? 'Traded · Day ' + t.exchanged : (chosen ? '✓ ' : '') + icon('wagon') + ' ' + prizeValue(t) + '  ·  ' + icon('coin') + ' ' + gradeOf(t)}</b>
      </button>${man ? nameLink(man) : ''}
    </div>`;
  };
  return (
    `<section class="trophy-desk">
    <div class="trophy-cap"><span>${icon('flag')} ${stock.length} held · ${captures.length} taken</span><span>${icon('wagon')} ${c.baggage?.supplies ?? 0}/${carrying(c)} supplies</span><span>${icon('coin')} ${c.stores} crowns</span><span data-tip="Each capture adds a smaller bonus. Traded flags still count toward supplies. Fractions carry over.">${icon('award')} +${bank} per victory</span></div>
    <div class="keep-or-trade"><div>${icon('drum')}<b>Keep · +${rate(stock.length)} XP per reservist</b><span>Each kept flag also grants its company +3% damage and +0.25 morale/s until sold. +${bonus + 1} XP at ${goal} held.</span></div>
    <div>${icon('wagon')}<b>${quote ? '+' + quote.supplies + ' supplies · +' + quote.crowns + ' crowns' : 'Sell sets of three'}</b><span>${quote ? 'Keep ' + (stock.length - selected.length) + ' flags for +' + after + ' XP per reservist. Victory income stays the same.' : 'Three of one arm or one of each. Max sets sells the most flags that fit, regulars first.'}</span></div></div>
    ${
      stock.length
        ? `<div class="trade-bar">
     <span>${selectionLabel()}</span>
     ${button('trade-best', 'star', 'Best set', 'Select the highest value trio', '', !next.length || !camp)}
     ${button('trade-max', 'flag', 'Max sets' + (max ? ' · ' + max : ''), 'Select as many full sets as the wagons can hold, starting with lower grades', '', !max || !camp)}
     ${button('trade-clear', '', 'Clear', '', '', !g.trade.length)}
     ${button('trade-set', 'coin', quote ? 'Sell ' + quote.sets + (quote.sets === 1 ? ' set' : ' sets') : 'Sell sets', 'Receive supplies and crowns for the selected colours', 'primary', !quote || !!short || !camp)}
     </div>`
        : ''
    }
    <div class="trophy-wall">${captures
      .map((t, i) => (t.exchanged ? '' : card(t, i)))
      .reverse()
      .join('')}</div>
    ${!stock.length ? '<div class="no-record">' + icon('flag') + 'Keep troops inside a fallen flag’s ring for 4 seconds, even on the march. Guard the carrier until victory.</div>' : ''}
    ${captures.length > stock.length ? button('trade-history', 'book', (g.trophyArchive ? 'Hide' : 'Show') + ' traded standards · ' + (captures.length - stock.length)) : ''}
    ${
      g.trophyArchive
        ? '<div class="trophy-wall">' +
          captures
            .map((t, i) => (t.exchanged ? card(t, i) : ''))
            .reverse()
            .join('') +
          '</div>'
        : ''
    }
    </section>` +
    '<h4>Decorations</h4><div class="award-list">' +
    (Object.keys(medals) as Medal[])
      .map((k) => {
        const names = c.roster.filter((m) => m.personal?.medals?.includes(k)).sort((a, b) => b.xp - a.xp);
        return (
          '<details><summary>' +
          award(k) +
          '<b>' +
          names.length +
          '</b></summary><p>' +
          medals[k][1] +
          '</p>' +
          names
            .slice(0, 20)
            .map((m) => '<div>' + nameLink(m) + ' · ' + jobs[m.role] + ' · ' + gradeName(m) + '</div>')
            .join('') +
          (names.length > 20 ? '<p>Showing the first twenty by XP.</p>' : '') +
          '</details>'
        );
      })
      .join('') +
    '</div>'
  );
}
function redistribution(g: Session) {
  const { c, id, detail } = g,
    plan = apportion(c, id, detail);
  const choose = selector(g);
  if (!plan)
    return (
      choose +
      '<p class="caption">' +
      (c.route?.replay
        ? 'Play the current field to reassign men in camp.'
        : 'Select infantry or cavalry. Guns and crews stay with their batteries.') +
      '</p>'
    );
  const { arm, rows, moves, focus, goal } = plan;
  const ready = rows.reduce((n, r) => n + r.before, 0);
  const changed = rows.filter((r) => r.after !== r.before).length;
  const commands =
    button(
      'detail:even',
      'line',
      'Even ranks',
      'Share fit privates among the companies of this arm',
      detail === 'even' ? 'primary' : '',
    ) +
    button(
      'detail:fill',
      'flag',
      'Reinforce ' + ranks[id],
      'Bring this company up to its starting strength',
      detail === 'fill' ? 'primary' : '',
    );
  const why =
    detail === 'fill'
      ? focus.before >= goal
        ? 'This company is at strength or holding places for its patients.'
        : 'No other company can spare a fit private.'
      : 'No eligible transfers would even the ranks.';
  const preview = rows
    .map((r) => {
      const co = c.companies[r.id],
        diff = r.after - r.before;
      const scale = r.limit + r.care;
      const colour = diff === 0 ? '' : diff < 0 ? 'donor' : 'reinforced';
      const bar = (k: string, n: number) =>
        '<i class="' + k + '" style="width:' + (n * 100) / scale + '%"></i>';
      return `<button class="post-row ${colour} ${r.id === id ? 'selected' : ''}" data-action="company:${r.id}" aria-pressed="${r.id === id}">
      <b>${ranks[r.id]}</b><div><strong>${safe(co.name)}</strong><small>${arms[co.arm].name}${r.care ? ' · ' + r.care + ' in care' : ''}</small></div>
      <div class="post-numbers"><span>${r.before} → <b>${r.after}</b></span><div>${bar('held', Math.min(r.before, r.after))}${bar('move', Math.abs(diff))}</div></div>
      <span class="post-change">${diff ? (diff > 0 ? '+' : '−') + Math.abs(diff) : '–'}</span></button>`;
    })
    .join('');
  return `<div class="detail-intro"><b>${arm} · ${ready.toLocaleString('en-US')} fit</b><span>Choose a company. Each fit private can move once per day. Staff, instructors and patients stay in place.</span></div>
 ${choose}
 <div class="detail-line">${commands}${button('post-men', 'ok', moves.length ? 'Reassign ' + moves.length : 'No moves', 'Confirm the transfers shown below', 'primary', !moves.length)}</div>
 <p class="caption">${moves.length ? (detail === 'even' ? changed + ' companies will change strength.' : ranks[id] + ' receives ' + moves.length + ' men from ' + (changed - 1) + ' ' + (changed === 2 ? 'company.' : 'companies.')) + ' The army gains no men. Each company keeps its kit and kill count.' : why}</p>
 <div class="post-table">${preview}</div>
 ${!moves.length ? '' : '<details class="posting-list"><summary>View names · ' + moves.length + '</summary><ol>' + moves.map((m) => '<li>' + safe(m.man.name) + '<small>' + m.man.xp + ' XP · ' + ranks[m.from] + ' → ' + ranks[m.to] + '</small></li>').join('') + '</ol></details>'}
 `;
}
const pages = {
  officers: ['Officers', 'shako'],
  cadre: ['Teachers', 'book'],
  ranks: ['Reassign', 'people'],
  honours: ['Honours', 'award'],
};
export function serviceBook(g: Session) {
  const t = g.servicePage;
  return (
    '<nav class="record-nav">' +
    Object.entries(pages)
      .map(([k, [name, mark]]) => button('service-page:' + k, mark, name, '', k === t ? 'primary' : ''))
      .join('') +
    '</nav>' +
    (t === 'officers'
      ? officers(g)
      : t === 'cadre'
        ? cadre(g)
        : t === 'ranks'
          ? redistribution(g)
          : traditions(g))
  );
}
