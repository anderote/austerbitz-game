import { atlasReport } from './briefing';
import { postingAt, quotaText } from './field-party';
import { showWorkshopRoute } from './workshop-route';
import { openSurvey } from './survey-view';
import { showGrand } from './grand-atlas';
import { russianChart, scrollChart } from './russian-chart';
import { rolls, degrees } from './column';
import { button } from './hud';
import { icon } from './insignia';
import {
  best,
  bits,
  canEnter,
  honours,
  honoursCount,
  marchLength,
  maxHonours,
  seals,
  stageAt,
  tiers,
  trials,
  type Trial,
} from './road';
import { el, type Session } from './state';
import { ordersBrief } from './orders-book';
import { letter } from './regimental-post';
import { russianStart } from './career';
import { levels, battlePlan } from './world';
import './atlas.css';
import './russian-chart.css';

const index = (n: number) => String(n).padStart(2, '0');

export function medals(mask: number) {
  return (
    '<ul class="distinctions">' +
    honours
      .map((s, i) => '<li class="' + (mask & (1 << i) ? 'earned' : '') + '">' + icon('award') + s + '</li>')
      .join('') +
    '</ul>'
  );
}
export function showAtlas(g: Session) {
  if (g.c.route?.custom) return showWorkshopRoute(g);
  if (g.c.route?.grand) return showGrand(g, medals);
  const { c, roadDay: day, roadDifficulty: tier, roadTrial: trial } = g;
  const stage = stageAt(day),
    current = c.night,
    locked = day > current,
    revisit = day < current;
  const possible = canEnter(c, day, tier, trial),
    mode = trial === 'standard' ? tier : 'guard';
  const score = seals(c, day, mode, trial),
    maximum = best(c, day);
  const plan = battlePlan({ ...c, difficulty: mode, route: { ...c.route!, replay: { day, trial } } });
  const foes = plan.total,
    ground = g.roadView === 'terrain';
  const opposition = stage.columns.every(([n, , humans]) => humans === n)
    ? 'Russians'
    : stage.columns.every(([, , humans]) => !humans)
      ? 'undead'
      : 'enemies';
  const previous = el('map-scroll');
  const scroll = previous?.scrollLeft;
  const focus = (document.activeElement as HTMLElement | null)?.dataset.action;
  const roll = rolls(c);
  const indexDay = day - 1;
  const column = c.history[day - 1]?.column;
  const recorded = column
    ? column.ready.toLocaleString() + ' fit · ' + column.ended.toLocaleString() + ' after'
    : day === current
      ? roll.ready.toLocaleString() + ' fit · ' + (roll.survivors - roll.ready) + ' in care'
      : '';
  const levelsPanel = tiers
    .map((k) => {
      const blocked = k === 'imperial' && maximum < 3;
      return button(
        'road-level:' + k,
        '',
        levels[k].name +
          (blocked ? icon('lock') : revisit ? '<small>' + bits(seals(c, day, k)) + '/4</small>' : ''),
        blocked ? 'Earn three honours on one difficulty here' : levels[k].desc,
        k === mode ? 'active' : '',
        blocked || trial !== 'standard' || locked,
      );
    })
    .join('');
  const tests = (Object.keys(trials) as Trial[])
    .map((k) =>
      button(
        'road-trial:' + k,
        '',
        k === 'standard' ? 'Replay' : trials[k].name + (seals(c, day, 'guard', k) ? ' ✓' : ''),
        trials[k].desc,
        k === trial ? 'active' : '',
        !canEnter(c, day, tier, k),
      ),
    )
    .join('');
  const conditions = locked
    ? 'Win at ' + stageAt(day - 1).name + ' to open this stage.'
    : trial !== 'standard'
      ? trials[trial].desc + (score ? ' Challenge complete.' : ' Win once for 30 crowns.')
      : revisit
        ? 'Replay with a copy of your regiment. Only new honours and their rewards carry back.'
        : 'Earn 6 crowns per honour. Three on one difficulty unlock Imperial here.';
  const legend =
    current > marchLength ? 'The march is complete' : 'Battle ' + index(current) + ' of ' + marchLength;
  const back = locked
    ? button('road-stage:' + current, 'flag', 'Return to ' + stageAt(current).name, '', 'primary')
    : button(
        'road-go',
        revisit ? 'reset' : 'flag',
        postingAt(c, day) ? 'Mission briefing' : (revisit ? 'Replay' : 'Deploy at') + ' ' + stage.name,
        quotaText(postingAt(c, day)),
        'primary',
        !possible,
      );
  el('shade').innerHTML =
    `<section class="road-book" role="dialog" aria-modal="true" aria-label="The Russian campaign">
    <div class="chart-head">${button('title', 'home', '', 'Main menu', 'square-btn atlas-home')}<div><small>1812 &nbsp; ◆ &nbsp; Austerbitz</small><h1>The Russian campaign</h1></div>
    <div class="march-status">${button('camp', 'tent', 'Camp', 'Manage the marching army', 'camp-link')}<span>${icon('people')}${g.b.fit} <i>fit</i></span><span>${icon('coin')}${c.stores}</span><span>${icon('award')}${honoursCount(c)} / ${maxHonours}</span></div>
    ${button('chart-size', '', '', g.chartFull ? 'Restore window' : 'Maximise map', 'square-btn chart-size')}${button('close', 'close', '', g.atlasFromCamp ? 'Return to camp • Esc' : 'Return to deployment • Esc', 'square-btn')}</div>
    <div class="chart-body">
      <div class="chart-west">
        <div class="chart-scroll ${ground ? 'field-survey' : 'russian-scroll'}" id="map-scroll">${ground ? '' : russianChart(c, day)}</div>
        <div class="chart-foot">
          ${button('road-stage:' + Math.min(marchLength, current), 'flag', '<span>' + legend + '</span><small>' + index(Math.min(current, marchLength)) + ' / ' + marchLength + '</small>', 'Jump to the current battle', 'road-here')}
          ${button(ground ? 'map-mode:chapter' : 'map-mode:terrain', ground ? 'scout' : 'fort', ground ? 'March map' : 'Field plan', ground ? 'Return to the strength map' : 'Inspect terrain, approaches and deployments', 'map-to-ground')}
          ${button('army-roll', 'book', 'Muster roll', 'Inspect and save the strength return', 'strength-open')}
          <div class="road-key"><span>Winter kit ${c.column?.winter ?? 0}/3</span></div>
          ${button('borodino', 'horse', 'Quick battle', 'Borodino · Practice with a veteran army', 'quick-road')}
          <div class="turn-page">${button('road-stage:' + (day - 1), 'back', '', 'Previous battle', '', day <= 1)}${button('road-stage:' + (day + 1), 'next', '', 'Next battle', '', day >= marchLength)}</div>
        </div>
      </div>
      <aside class="road-east" id="road-orders">
        <div class="letter-sheet">
          <small class="road-number"> ${index(day)} &nbsp; / &nbsp; ${marchLength} &nbsp; · &nbsp; ${stage.chapter}</small>
          <h2>${stage.name}</h2>
          <h3>${stage.title}</h3>
          <div class="chart-summary"><span>${recorded || (indexDay < 6 ? 'Advance' : 'Retreat')}</span><span>${degrees[indexDay]} °C</span></div>
          <div class="closed-column"><b>No reinforcements.</b> The army must reach the Berezina with the men who crossed into Russia. Heal the wounded and prepare for winter.</div>
          ${current === 1 && c.roster.length < 2150 ? '<p class="caption">Saved detachment · Start fresh for a full army of 2,150.</p>' + button('new', 'reset', 'New march') : ''}
          <p>${stage.text}</p><p><b>${ordersBrief(russianStart + day - 1, c)}</b></p>
          <div class="weather-line"><b>${icon(opposition === 'Russians' ? 'people' : 'skull')}${foes.toLocaleString()} ${opposition}</b><b>${stage.columns.length} waves</b><b>${trial === 'blackout' ? 'Freezing fog' : stage.weather}</b></div>
          ${!locked ? letter(russianStart + day - 1, true) + atlasReport(c, plan, day) : ''}
          <div class="chart-subtitle">Difficulty</div>
          <div class="level-switch">${levelsPanel}</div>
          ${revisit ? '<div class="chart-subtitle">Challenges</div><div class="level-switch">' + tests + '</div>' : ''}
          ${trial === 'standard' ? '<div class="chart-subtitle">Honours · ' + bits(score) + ' / 4</div>' + medals(score) : ''}
          <p class="conditions">${conditions}${revisit && maximum < 3 ? ' Earn two honours for Cut off, three for Long night and Imperial.' : ''}</p>
        </div>
        <div class="ride-out">${back}</div>
      </aside>
    </div></section>`;
  const container = el('map-scroll'),
    node = container.querySelector<HTMLButtonElement>('.looking')!;
  if (ground) openSurvey(container, g, plan);
  else scrollChart(container, previous?.classList.contains('russian-scroll') ? scroll : undefined);
  const restore = focus?.startsWith('map-mode:')
    ? el('shade').querySelector<HTMLButtonElement>('.map-to-ground')
    : focus?.startsWith('road-')
      ? Array.from(el('shade').querySelectorAll<HTMLButtonElement>('button')).find(
          (b) => b.dataset.action === focus && !b.disabled,
        )
      : null;
  (restore ?? node ?? container.querySelector('canvas'))?.focus({ preventScroll: true });
}
