import { atlasReport } from './briefing';
import { marchDistance, marchTracks } from './atlas-relief';
import { letter } from './regimental-post';
import { marches } from './march-routes';
import { postingAt, quotaText } from './field-party';
import { hundredDays } from './hundred';
import { currentVolume, volumes } from './war-eras';
import { anchors, countryPins, paperTitleBox } from './country-pins';
import { signChapter, chapterPosts } from './destinations';
import { charters } from './column';
import { russianChart, scrollChart } from './russian-chart';
import { ordersBrief } from './orders-book';
import { postcard } from './postcard';
import { mountSurvey, openSurvey } from './survey-view';
import { atlasSurvey } from './survey';
import { chart } from './paper';
import { allFields, uniforms, paris, fieldSize } from './career';
import { campaignNumber, continental, itinerary, outcome, waterlooDay } from './itinerary';
import { bits, best, canEnter, honoursCount, seals, stageAt, tiers, trials, type Trial } from './road';
import { battlePlan, levels } from './world';
import { button } from './hud';
import { el, safe, type Session } from './state';
import { icon } from './insignia';
import { request, reward, instructions } from './objectives';
import './grand-atlas.css';

type Dot = [number, number];
let observer: ResizeObserver | undefined;
function draw(g: Session, host: HTMLElement) {
  const { chapters, dispatchAt, theatre } = itinerary(g.c);
  const day = g.roadDay,
    field = dispatchAt(day),
    chapter = theatre(field),
    world = g.roadView === 'world',
    pins = host.querySelector<HTMLElement>('.landings')!;
  const canvas = host.querySelector('canvas')!;
  if (!host.isConnected || !host.clientWidth || !host.clientHeight) return;
  if (g.roadView === 'chapter' && chapter.key === 'russia') {
    if (!host.querySelector('.minard')) {
      host.classList.add('russian-scroll');
      host.innerHTML = russianChart(g.c, day);
    }
    scrollChart(host);
    return;
  }
  const xs = chapter.fields.map((f) => f.x),
    ys = chapter.fields.map((f) => f.y);
  const x = (Math.min(...xs) + Math.max(...xs)) * 0.5,
    y = (Math.min(...ys) + Math.max(...ys)) * 0.5,
    dx = Math.max(0.22, (Math.max(...xs) - Math.min(...xs)) * 0.7),
    dy = Math.max(0.14, (Math.max(...ys) - Math.min(...ys)) * 0.7);
  const { p, project, w, h, annotate } = chart(
    canvas,
    world ? [-14, 27, 45, 60] : [x - dx, y - dy, x + dx, y + dy],
    world,
  );
  const point = (q: Dot, r: number, color: string) => {
    p.beginPath();
    p.arc(...q, r, 0, 6.29);
    p.fillStyle = color;
    p.fill();
    p.lineWidth = 1;
    p.strokeStyle = '#ffe1ad';
    p.stroke();
  };
  if (world) {
    const collection = g.wholeWar ? chapters : currentVolume(chapters, day).campaigns;
    for (const ch of collection) {
      const path = ch.fields.map((f) => project(f.x, f.y));
      marchTracks(p, project, ch, g.c.night, day, true);
      for (const [i, f] of ch.fields.entries())
        point(path[i], 2.6, f.id < g.c.night - 1 ? '#316935' : '#8e412d');
    }
    pins.innerHTML = countryPins(
      p,
      project,
      w,
      h,
      collection,
      paperTitleBox(canvas, host.querySelector('.paper-title')),
    )
      .map(({ ch, style, caption, face }) => {
        const today = ch.fields.find((f) => f.id + 1 === g.c.night);
        const n = (today ?? ch.fields[0]).id + 1;
        const state = today ? 'here' : n < g.c.night ? 'taken' : '';
        return `<button class="country-pin campaign-pin ${state} ${ch === chapter ? 'focus' : ''}" data-campaign="${ch.index + 1}" style="${style}" data-action="map-chapter:${n}" aria-label="${caption}" data-tip="${caption}">${face}</button>`;
      })
      .join('');
    return;
  }
  let pts: Dot[], hits: string[];
  if (chapter.key === 'belgium') {
    ({ pts, hits } = hundredDays(
      canvas,
      chapter.fields,
      field.index,
      waterlooDay(g.c) ? outcome(g.c) : 'loire',
    ));
  } else {
    const markers = chapter.fields.map((f) => project(f.x, f.y));
    pts = chapterPosts(markers, w, h);
    marchTracks(p, project, chapter, g.c.night, day);
    for (const [i, [u, v]] of pts.entries()) {
      const at = markers[i];
      p.beginPath();
      p.moveTo(...at);
      p.lineTo(u, v);
      p.lineWidth = 1.5;
      p.strokeStyle = '#472c22';
      p.stroke();
      point(at, 3.6, '#763727');
    }
    hits = signChapter(p, w, h, chapter.fields, pts, field.index, annotate);
  }
  pins.innerHTML = pts
    .map(([u, v], i) => {
      const field = chapter.fields[i],
        n = field.id + 1;
      return `<button class="campaign-pin number ${day === n ? 'focus' : ''} ${n === g.c.night ? 'here' : n < g.c.night ? 'taken' : ''}" style="top:${(v / h) * 100}%;left:${(u / w) * 100}%" data-action="road-stage:${n}" aria-label="${field.name}" data-tip="${field.name} · ${field.date}${day === n ? ' · Open field plan' : ''}">${n}${hits[i]}</button>`;
    })
    .join('');
}

export function showGrand(g: Session, medals: (mask: number) => string) {
  const { c, roadDay: day, roadDifficulty: difficulty, roadTrial: trial } = g;
  const { chapters, dispatchAt, theatre, grandLength, solo } = itinerary(c);
  const field = dispatchAt(day),
    chapter = theatre(field),
    current = c.night;
  const stage = stageAt(day, c),
    revisit = day < current,
    locked = day > current;
  const mode = trial === 'standard' ? difficulty : 'guard',
    score = seals(c, day, mode, trial);
  const plan = c.route?.armies && current === day && trial === 'standard'
    ? battlePlan({ ...c, difficulty: mode })
    : battlePlan({ ...c, difficulty: mode, route: { ...c.route!, replay: { day, trial } } });
  const allied = plan.wings.length + (plan.army?.positions.length ?? 0);
  const troops = plan.regiments.reduce((a, b) => a + b, 0);
  const hollow = plan.hollow.reduce((a, b) => a + b, 0);
  const guns = plan.guns.reduce((a, b) => a + b, 0);
  const opponent = !troops ? 'Undead' : troops === plan.total ? uniforms[stage.rival!].name : 'Mixed force';
  const waterloo = waterlooDay(c),
    fate = outcome(c),
    unsettled = waterloo && !fate && day === grandLength;
  const lost = day === waterloo && fate === 'loire';
  const pictured = unsettled && g.previewParis ? paris : allFields[field.mapId];
  const forks = unsettled
    ? '<div class="finale-plans">' +
      button(
        'preview-finale:paris',
        'crown',
        'Paris',
        'Victory at Waterloo',
        g.previewParis ? 'active' : '',
      ) +
      button(
        'preview-finale:loire',
        'flag',
        'Loire',
        'Withdrawal from Waterloo',
        !g.previewParis ? 'active' : '',
      ) +
      '</div>'
    : '';
  const heading = chapter.name,
    mission = request(day, c);
  const num = campaignNumber(c, chapter.index);
  const act = solo
    ? currentVolume(continental.chapters, continental.chapters[num - 1].fields[0].id + 1)
    : currentVolume(chapters, day);
  const collection = solo || g.wholeWar ? chapters : act.campaigns;
  const eraTabs = solo
    ? '<strong>' +
      act.roman +
      ' · ' +
      act.label +
      ' · ' +
      (chapter.key === 'belgium' ? 'Command as Napoleon' : chapter.army) +
      '</strong>'
    : volumes(chapters)
        .map((part) => {
          const chosen = !g.wholeWar && part.key === act.key;
          const total = part.last - part.first + 1,
            done = Math.max(0, Math.min(total, current - part.first));
          const progress = done + ' / ' + total + ' battles';
          return `<button type="button" data-action="war-era:${part.key}" aria-pressed="${chosen}" data-tip="Chapter ${part.roman} · ${part.label} · ${part.dates} · ${progress}">
   ${icon(part.sign)}<span><b><i>${part.roman} · </i>${part.label}</b><small>${part.dates}</small></span><em style="width:${(100 * done) / total}%"></em></button>`;
        })
        .join('') +
      `<button type="button" data-action="war-era:all" aria-pressed="${g.wholeWar}">${icon('scout')}<span>All campaigns</span></button>`;
  const switches = collection
    .map((ch) => {
      const first = ch.fields[0].id + 1,
        last = first + ch.fields.length - 1;
      const pick = current >= first && current <= last ? current : first;
      return button(
        'map-chapter:' + pick,
        '',
        String(campaignNumber(c, ch.index)) +
          (collection.length <= 9 ? '<small>' + anchors[ch.key][0] + '</small>' : ''),
        ch.name + ' · ' + ch.dates + ' · ' + first + '–' + last,
        (ch === chapter ? 'active ' : '') + (last < current ? 'taken' : pick === current ? 'now' : ''),
      );
    })
    .join('');
  const rows = chapter.fields
    .map((f) => {
      const n = f.id + 1,
        stars = best(c, n);
      return `<button type="button" data-action="road-stage:${n}" class="dispatch-row ${n === day ? 'active' : ''} ${n === current ? 'today' : ''}" aria-pressed="${n === day}"><small>${n}</small><span>${waterloo && !fate && n === grandLength ? 'Paris or the Loire' : f.name}</span><b>${n === waterloo && fate === 'loire' ? icon('grave') : n > current ? icon('lock') : n === current ? icon('flag') : '◆'.repeat(stars)}</b></button>`;
    })
    .join('');
  const viewButtons = (
    [
      ['world', 'scout', 'War map'],
      ['chapter', 'flag', 'Campaign'],
      ['terrain', 'fort', 'Ground'],
    ] as const
  )
    .map(([key, mark, title]) =>
      solo && key === 'world'
        ? button('chapters', 'scout', 'Chapters', 'Choose another campaign')
        : button('map-mode:' + key, mark, title, '', g.roadView === key ? 'active' : ''),
    )
    .join('');
  const trialsPanel = (Object.keys(trials) as Trial[])
    .map((k) =>
      button(
        'road-trial:' + k,
        '',
        k === 'standard' ? 'Replay' : trials[k].name + (seals(c, day, 'guard', k) ? ' ✓' : ''),
        trials[k].desc,
        k === trial ? 'active' : '',
        !canEnter(c, day, difficulty, k),
      ),
    )
    .join('');
  const modes = tiers
    .map((k) => {
      const blocked = k === 'imperial' && best(c, day) < 3;
      return button(
        'road-level:' + k,
        '',
        levels[k].name + (blocked ? icon('lock') : ''),
        blocked ? 'Win three honours here to unlock Imperial' : levels[k].desc,
        mode === k ? 'active' : '',
        blocked || trial !== 'standard' || locked,
      );
    })
    .join('');
  const go = locked
    ? button('road-stage:' + current, 'flag', 'Return to ' + dispatchAt(current).name, '', 'primary')
    : button(
        'road-go',
        revisit ? 'reset' : 'flag',
        lost
          ? 'Waterloo lost'
          : day === waterloo && !revisit
            ? 'Command as Napoleon'
            : postingAt(c, day)
              ? 'Mission briefing'
              : (revisit ? 'Replay ' : 'Deploy at ') + field.name,
        quotaText(postingAt(c, day)) + ' · Enter',
        'primary',
        !canEnter(c, day, difficulty, trial),
      );
  const distance =
    unsettled || (chapter.key === 'belgium' && field.index === 6)
      ? 0
      : marchDistance(chapter.key, field.index);
  const leg = distance
    ? '<div class="route-distance">' +
      icon(chapter.key === 'ionian' && field.index <= 3 ? 'flag' : 'wagon') +
      ' From ' +
      safe(chapter.fields[field.index - 1].name) +
      ' · ≈ ' +
      distance +
      ' km</div>'
    : '';
  const focus = (document.activeElement as HTMLElement)?.dataset.action;
  const before = el('grand-list')?.scrollTop;
  const holder = el('shade');
  holder.innerHTML = `<section class="grand-desk" role="dialog" aria-modal="true" aria-label="${solo ? chapter.name : 'Grand Campaign'}">
 <div class="desk-title">${button('title', 'home', '', 'Main menu', 'square-btn atlas-home')}<h1>${solo ? chapter.name : 'Grand Campaign'}</h1><small>${solo ? chapter.dates : '1792–1815'}</small><div class="desk-totals">${button('camp', 'tent', 'Camp', 'Manage the marching army', 'camp-link')}<b>${icon('people')}${g.b.issue.personnel.toLocaleString()}</b><b>${icon('coin')}${c.stores.toLocaleString()}</b><b>${icon('award')}${honoursCount(c)}</b></div>${button('chart-size', '', '', g.chartFull ? 'Restore window' : 'Maximise map', 'square-btn chart-size')}${button('close', 'close', '', g.atlasFromCamp ? 'Return to camp · Esc' : 'Return to deployment · Esc', 'square-btn')}</div>
 <div class="desk-row"><div class="desk-tabs">${viewButtons}${button('journal', 'book', 'Journal', 'Compare campaign strength and reports', 'map-journal')}</div>
 <div class="desk-switch">${button('road-stage:' + Math.min(current, grandLength), 'flag', 'Battle ' + Math.min(current, grandLength) + ' / ' + grandLength, 'Current battle', 'desk-current')}${button('road-stage:' + (day - 1), 'back', '', 'Previous battle', '', day === 1)}${button('road-stage:' + (day + 1), 'next', '', 'Next battle', '', day === grandLength)}</div></div>
 <div class="desk-body"><div class="chart-frame">
 <nav class="war-eras ${solo ? 'single' : ''}" aria-label="Chapters">${eraTabs}</nav>
 <div class="war-paper ${g.roadView}" id="grand-map"><canvas aria-label="${g.roadView === 'world' ? 'Europe and Egypt' : heading}"></canvas><div class="landings"></div>
 ${g.roadView === 'world' ? `<div class="paper-title"><i>${g.wholeWar ? '1792–1815' : 'Chapter ' + act.roman + ' · ' + act.dates}</i><strong>${g.wholeWar ? 'Théâtre de la guerre' : act.label}</strong><small>${collection.length} campaign${collection.length === 1 ? '' : 's'} · ${g.wholeWar ? grandLength : act.last - act.first + 1} fields</small></div>` : ''}</div>
 <div style="--half:${Math.ceil(chapters.length / 2)}" class="chapter-index ${g.wholeWar ? 'all' : ''} ${solo ? 'solo' : ''}"><span>Campaigns</span><div>${switches}</div></div>
 <div class="current-file">${!c.route?.itinerary ? button('new', 'book', 'New · 180 battles', 'This save follows the earlier 144-battle route. Choose a difficulty to start the expanded Grand Campaign.', 'guard-link') : ''}<span>${icon('flag')} ${safe(c.name)}</span>${c.guard ? button('guard-roll', 'crown', c.guard.returnDay ? 'Imperial Guard' : c.guard.away.length + ' on Guard service', 'Inspect the veterans of the Guard', 'guard-link') : ''}<span>${c.companies.length} companies · ${c.roster.filter((m) => m.fallen && m.struck !== 'desertion').length} fallen</span></div></div>
 <aside class="desk-sidebar"><div class="disk-header"><small>№ ${num} &nbsp;·&nbsp; ${chapter.dates}</small><h2>${heading}</h2></div>
 <div class="dispatch-list" id="grand-list">${rows}</div>
 <canvas id="dispatch-picture" aria-label="${pictured.name}"></canvas><div class="order-card"><div class="order-label">${icon('book')} ${unsettled ? 'Paris or the Loire' : field.name}<small>${pictured.date}</small></div>
 ${leg}<p>${unsettled ? 'Win Waterloo to restore the Empire in Paris. Accept defeat to take the road to the Loire.' : lost ? 'You chose to withdraw. The regiment carries its colours to the Loire.' : day === waterloo && !revisit ? 'You command as Napoleon. Defeat the British and Prussians to restore the Empire.' : fate === 'empire' && day === grandLength ? 'The Empire is restored. Escort the eagle into the Tuileries.' : locked ? 'Win at ' + dispatchAt(day - 1).name + ' to unlock this field.' : revisit ? 'Replay with a copy of your regiment. Only new honours and their rewards carry back.' : ordersBrief(field.mapId, c)}</p>
 ${
   unsettled
     ? forks +
       '<div class="march-info"><b>' +
       pictured.name +
       '</b><span>' +
       pictured.w +
       ' × ' +
       pictured.h +
       ' m</span></div>'
     : `${!plan.total ? '<div class="march-info"><b>' + icon('flag') + ' Open city</b><span>Entry under arms</span></div>' : marches[field.name] ? '<div class="march-info"><b>' + icon('scout') + ' Two garrisons</b><span>Scout for strength</span></div>' : `<div class="march-info"><b>${icon(troops ? 'people' : 'skull')}${plan.total.toLocaleString()} ${opponent}</b><span>${plan.waveCounts.length} waves${allied ? ' · ' + allied + ' allied regts' : ''}</span></div>`}
 <div class="march-info"><span>${field.type} · ${fieldSize(field).width} × ${fieldSize(field).depth} m</span><span>${plan.weather}</span></div>
 ${guns ? '<div class="march-info" data-tip="Opposing batteries withdraw after three volleys. Set Heavy priority with Shift + I to favour them."><b>' + icon('wheel') + guns + ' enemy guns</b><span>Heavy priority · ⇧ I</span></div>' : ''}
 ${hollow ? '<div class="march-info" data-tip="The red plumes advance in sections of twenty. Target officers to slow the dead and remove the Guard’s protection against small arms."><b>' + icon('skull') + hollow.toLocaleString() + ' Hollow Guard</b><span>Officers · ⇧ I</span></div>' : ''}
 ${charters[chapter.key] ? '<div class="closed-column"><b>' + charters[chapter.key].name + ' · </b>' + charters[chapter.key].note + '</div>' : ''}
 ${chapter.key === 'russia' && current > chapter.fields[0].id ? button('army-roll', 'book', 'Muster roll', 'See the Russian strength return', 'strength-open') : ''}
 ${!locked ? atlasReport(c, plan, day) : ''}
 ${!locked ? letter(field.mapId, true) : ''}
 <details><summary>Orders &amp; honours <b>${bits(score)}/4</b></summary><p>${ordersBrief(field.mapId, c)}</p>${marches[field.name] ? '<p>' + marches[field.name]!.advice + '</p>' : `<p>Optional · ${mission.name} · ${mission.text} ${instructions(mission)} ${reward(mission)}</p>`}${medals(score)}<p>Six crowns per new honour. Win two to open Cut off, three to open Long night and Imperial.</p></details>`
 }</div>
 <div class="desk-options">${revisit ? '<div>' + trialsPanel + '</div>' : ''}<div>${modes}</div>${go}</div>
 </aside></div></section>`;
  const list = el('grand-list'),
    active = list.querySelector<HTMLElement>('.active')!;
  list.scrollTop = before ?? 0;
  if (
    active.offsetTop < list.scrollTop ||
    active.offsetTop + active.offsetHeight > list.scrollTop + list.clientHeight
  )
    list.scrollTop = active.offsetTop - list.clientHeight / 2;
  postcard(el('dispatch-picture') as HTMLCanvasElement, pictured);
  const map = el('grand-map');
  observer?.disconnect();
  if (g.roadView === 'terrain' && unsettled)
    mountSurvey(map, { ...atlasSurvey(continental.grandLength, g.previewParis), day });
  else if (g.roadView === 'terrain') openSurvey(map, g, plan);
  else {
    observer = new ResizeObserver(() => draw(g, map));
    observer.observe(map);
    draw(g, map);
  }
  const restore = Array.from(holder.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.dataset.action === focus && !b.disabled,
  );
  (restore ?? active).focus({ preventScroll: true });
}
