import { carriedGuns } from './prize-book';
import { fieldIntelligence } from './battle-tactics';
import { country } from './geography';
import { enemyGrade } from './columns';
import { supportNames, supportNotes } from './field-support';
import type { Session } from './state';
import { safe } from './state';
import { intelligence } from './intelligence';
import { arena, dist2, ranks, type battlePlan } from './world';
import { scene } from './road';
import { uniforms } from './career';
import { engagements } from './engagements';
import { methods } from './field-command';
import { icon } from './insignia';
import { proposedLine } from './deployment';
import { corners } from './engineering';
import { specialists } from './attaches';
import type { Campaign } from './regiment';

const spy = specialists.find((s) => s.role === 'Spy')!;
const fmt = (n: number) => n.toLocaleString();
type Report = NonNullable<ReturnType<typeof intelligence>>;

function dispatch(intel: Report) {
  const rows = intel.waves
    .map(({ sector, strength, detail }, i) => {
      if (!sector && !strength) return '';
      const more = detail
        ? [
            detail.men > detail.horses + detail.guns &&
              fmt(detail.men - detail.horses - detail.guns) + ' foot',
            detail.horses && fmt(detail.horses) + ' cavalry',
            detail.dead && (detail.men ? fmt(detail.dead) + ' undead' : 'Undead'),
            detail.guns && detail.guns + ' guns',
            detail.guard && detail.guard + ' Hollow Guard',
            detail.flanks && fmt(detail.flanks) + ' on flanks',
          ]
            .filter(Boolean)
            .join(' · ')
        : '';
      return `<div><b>Wave ${i + 1}</b><span>${sector ?? '—'}</span><strong>${strength ? safe(strength) : '—'}</strong>${more ? '<small>' + more + '</small>' : ''}</div>`;
    })
    .join('');
  return `<div class="spy-report"><b>${icon('scout')} ${spy.name}</b> · ${fmt(intel.living)} living · ${fmt(intel.dead)} undead${rows ? '<div class="spy-waves">' + rows + '</div>' : ''}</div>`;
}

// The same appointment gives a report on full-regiment days in the atlas.
export function atlasReport(c: Campaign, plan: ReturnType<typeof battlePlan>, day: number) {
  if (!plan.total) return '';
  const intel = intelligence(c, plan, day);
  return intel
    ? `<details class="spy-sheet"><summary>Spy report · ${plan.waveCounts.length} waves</summary>${dispatch(intel)}</details>`
    : '';
}
export function missionBrief(g: Session) {
  const { c, b, picks } = g,
    { map, plan, orders: o } = b,
    stage = scene(map);
  const { left, right, front, rear } = arena(map),
    w = right - left,
    h = rear - front;
  const intel = o?.ceremonial ? undefined : intelligence(c, plan);
  const district=country(map)?.district;
  const terrainNote=district?.study?.note;
  const tactic=district && !o?.march && plan.regiments.some(n=>n>0) && (district.tactic!=='barrage'||plan.guns.some(n=>n>0)) ? fieldIntelligence[district.tactic] : undefined;
  const line = g.partyLine ? proposedLine(c, g.partyLine, picks) : undefined;
  const companies = picks.map((i) => ({ i, post: line?.[i] ?? c.companies[i].order }));
  const marks = o?.marks.filter((m) => !m.goal && !m.waypost) ?? [];
  const ranges = marks.flatMap((m) => companies.map(({ post }) => dist2(m, post)));
  const range = ranges.length ? Math.round(Math.sqrt(Math.min(...ranges))) : undefined;
  const works = c.works
    .filter((d) => d.life > 0)
    .map(
      (d) =>
        `<polygon points="${corners(d)
          .map((p) => p.x + ',' + p.z)
          .join(' ')}"/>`,
    )
    .join('');
  const units = companies
    .map(
      ({ i, post: p }) =>
        `<g class="own-post" transform="translate(${p.x} ${p.z}) rotate(${-p.angle * 57.296})"><title>${ranks[i]} · ${safe(c.companies[i].name)}</title><rect x="-10" y="-5" width="20" height="10" fill="#214d8b" stroke="#fff0c2" stroke-width="1.2"/></g>`,
    )
    .join('');
  const goals = marks
    .map(
      (m, i) =>
        `<g transform="translate(${m.x} ${m.z})"><title>${safe(m.name)}</title><circle r="13" fill="#f8c34e" stroke="#45281b" stroke-width="2"/><text y="6" text-anchor="middle" fill="#251b17">${String.fromCharCode(65 + i)}</text></g>`,
    )
    .join('');
  const sector = intel?.waves[0].sector;
  const arrow = sector
    ? `<path transform="translate(${(plan.fronts[0] - 1) * w * 0.31} ${front + 5})" d="M-6 0h12v13h8L0 29l-14-16h8Z" fill="#a43120" stroke="#ffedc8" stroke-width="2"/>`
    : '';
  const camp = b.rivalCamp;
  const flags = camp
    ? `<g transform="translate(${camp.site.flag.x} ${camp.site.flag.z})"><title>Enemy baggage · Hold for 8 seconds</title><circle r="12" fill="#9b251f" stroke="#ffeaba" stroke-width="2"/><path d="M-4 7V-7H6L3-4L6 0H-4" stroke="#ffeaba" stroke-width="2" fill="#ffeaba"/></g>`
    : '';
  const frozen = b.pyres.frozenPosts
    .map((p) => `<circle cx="${p.x}" cy="${p.z}" r="16" fill="none" stroke="#82edff" stroke-width="3"><title>Frozen dead</title></circle>`)
    .join('');
  const terrain = `<label class="brief-terrain" title="Enlarge or reduce the field map"><input type="checkbox" aria-label="Enlarge field map"><span class="post-map"><canvas aria-hidden="true"></canvas><svg role="img" aria-label="Selected companies in blue, first objectives in gold" viewBox="${left} ${front} ${w} ${h}"><g fill="#8a573b" stroke="#4c2e1e">${works}</g>${units}${goals}${frozen}${arrow}${flags}</svg></span>
 </label>`;
  const sites = marks.map((m, i) => String.fromCharCode(65 + i) + ' · ' + safe(m.name)).join(' &nbsp; ');
  const troops = plan.regiments.reduce((a, b) => a + b, 0);
  const army = troops
    ? (stage.rival ? uniforms[stage.rival].name : 'Regulars') + (troops < plan.total ? ' &amp; undead' : '')
    : 'Undead';
  const guns = plan.guns.reduce((a, b) => a + b, 0);
  const kind = o?.script.engagement;
  const mission = kind ? engagements[kind][0] : b.party!.order.name;
  const orders = o?.script.path.map((p) => safe(p.name)).join(' → ') || safe(plan.report);
  const commander =
    intel?.routes && b.command
      ? `<div class="brief-command"><b>${safe(b.command.commander)}</b> · ${methods[b.command.method].description}</div>`
      : '';
  return `<section class="mission-brief">
 <div class="brief-head"><strong>${icon('flag')} ${safe(stage.name)}</strong><span>${stage.field?.type ?? stage.region} · ${w} × ${h} m · ${plan.weather}</span></div>
 <div class="brief-grid" style="--brief-ratio:${w / h}">${terrain}
 <div class="brief-text"><b>${mission}</b><div>${orders}</div>
 ${o?.previous ? '<div class="brief-tactic">'+safe(o.previous.text)+'</div>':''}
 ${terrainNote ? '<div class="brief-tactic">'+safe(terrainNote)+'</div>' : ''}
 ${tactic ? '<div class="brief-sites">'+safe(tactic)+'</div>' : ''}
 ${kind ? '<div class="brief-tactic">' + engagements[kind][1] + '</div>' : ''}
 ${carriedGuns(b)}
 ${plan.limitedReserves ? '<div class="brief-tactic">Two reserve waves follow the garrison. Their numbers are upper limits and shrink with your losses.</div>' : ''}
 ${sites ? '<div class="brief-sites">' + sites + (range !== undefined ? ' &nbsp; · &nbsp; Nearest post ' + range + ' m' : '') + '</div>' : ''}
 ${frozen ? '<div class="brief-tactic">Ice-blue rings mark frozen dead. Burn them from 12 m away. Coming within 9 m wakes them in 4 seconds.</div>' : ''}
 <div class="brief-support">${icon(b.hasCamp ? 'tent' : 'people')} <b>${supportNames[b.support]}</b> · ${supportNotes[b.support]}</div>
 ${o?.ceremonial ? '<div class="brief-enemy">' + icon('flag') + ' <b>Open city</b> · Hold fire</div>' : `<div class="brief-enemy">${icon(troops ? 'people' : 'skull')} <b>${army}${troops && !g.c.route?.custom ? ' · ' + enemyGrade(b.enemyLevel) : ''} · ${o?.march && !intel ? 'Scout for strength' : fmt(plan.total)}</b> · ${plan.waveCounts.length} waves${guns ? ' · ' + guns + ' guns' : ''}${plan.wings.length ? ' · ' + plan.wings.length + ' allied regiments' : ''}</div>
 ${intel ? dispatch(intel) : '<div class="spy-hint">' + icon('scout') + ' Appoint a spy in Review army → Attachés for a closer count.</div>'}${commander}`}
 </div></div></section>`;
}
