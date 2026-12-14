import { el, safe, type Session } from './state';
import { button } from './hud';
import { eagle, icon } from './insignia';
import { uniforms } from './career';
import { best, canEnter, tiers, workshop } from './road';
import { charters, rolls } from './column';
import { levels } from './world';
import { seasons, tasks, waveSize } from './workshop-data';
import { mapSheet } from './workshop-map';
import './workshop.css';
export function showWorkshopRoute(g: Session) {
  const { c, roadDay: day, roadDifficulty: level } = g,
    a = workshop.album!,
    index = day - 1,
    f = a.fields[index];
  const back = day < c.night,
    locked = day > c.night;
  const before =
    document.activeElement instanceof HTMLElement ? document.activeElement.dataset.action : undefined;
  const start = locked
    ? button('road-stage:' + c.night, 'flag', 'Return to field ' + c.night, '', 'gold')
    : button(
        'road-go',
        back ? 'reset' : 'flag',
        (back ? 'Replay ' : 'Deploy at ') + safe(f.name),
        '',
        'gold',
        !canEnter(c, day, level, 'standard'),
      );
  const strength = rolls(c),
    policy = charters[f.law];
  const list = a.fields
    .map((v, i) =>
      button(
        'road-stage:' + (i + 1),
        i + 1 < c.night ? 'ok' : i + 1 === c.night ? 'flag' : 'lock',
        '<span>' + (i + 1) + ' · ' + safe(v.name) + '</span><i>' + waveSize(v).toLocaleString() + '</i>',
        '',
        i === index ? 'selected' : '',
      ),
    )
    .join('');
  const shade = el('shade');
  shade.innerHTML = `<section class="atelier custom-road" role="dialog" aria-modal="true" aria-label="Custom campaign">
 <header><span class="atelier-eagle">${eagle}</span><h1>${safe(a.name)}</h1><b>${icon('people')}${strength.ready} fit</b><b>${icon('coin')}${c.stores}</b>${button('editor', 'edit', 'Editor')}${button('camp', 'tent', 'Camp')}${button('close', 'close', '', 'Return to deployment')}</header>
 <div class="workshop-layout"><div class="workshop-chart">
 <div class="workshop-heading"><h2>${index + 1} · ${safe(f.name)}</h2><span>${f.w} × ${f.h} m &nbsp; ${seasons[f.season]} · ${f.weather}</span></div>
 <div class="workshop-canvas"><canvas class="survey" aria-label="Plan of ${safe(f.name)}"></canvas></div>
 <div class="workshop-legend"><span>${icon('flag')} ${safe(c.name)} · ${c.companies.length} companies</span><span>${icon('people')}${waveSize(f).toLocaleString()} attackers · ${f.waves.length} waves</span></div></div>
 <aside><div class="workshop-tab">Campaign · ${c.night}/${a.fields.length}</div>
 <nav class="workshop-missions">${list}</nav>
 <article class="workshop-sheet"><small>${uniforms[f.enemy].name} · ${f.allies * 2} allied regiments</small>
 <h2>${safe(f.name)}</h2><p>${safe(f.note)}</p>
 <h3>Headquarters</h3>
 ${f.orders.map((o, i) => '<p><b>' + (i + 1) + '</b> · ' + tasks[o.task] + ' · Wave ' + o.wave + '</p>').join('')}
 <h3>${policy.name}</h3><p>${policy.note}</p>
 ${back ? '<p>Replay with a copy of your current army. Only honours and rewards carry back.</p>' : locked ? '<p>Win the preceding battle to unlock this field.</p>' : ''}</article>
 <div class="workshop-tabs">${tiers.map((k) => button('road-level:' + k, '', levels[k].name, k === 'imperial' && best(c, day) < 3 ? 'Earn three honours here' : levels[k].desc, k === level ? 'selected' : '', !canEnter(c, day, k, 'standard'))).join('')}</div>
 <footer>${start}</footer>
 </aside></div></section>`;
  const canvas = shade.querySelector<HTMLCanvasElement>('.survey')!;
  mapSheet(canvas, a, index, { position: day === c.night ? c.companies.map((co) => co.order) : undefined });
  const row = shade.querySelector<HTMLButtonElement>('.workshop-missions .selected')!;
  row.scrollIntoView({ block: 'nearest' });
  const previous = Array.from(shade.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')).find(
    (b) => b.dataset.action === before,
  );
  (previous ?? row).focus({ preventScroll: true });
}
