import { FieldAudio } from '../samples';
import { icon } from '../insignia';
import { STEP, fireModes } from '../battle';
import { levels, type Difficulty } from '../world';
import { Paint } from './pigment';
import { Orchard } from './set';
import { Air } from './weather';
import { type Figure } from './figures';
import { settings as preferences } from '../state';
import { available, display, figures, companies, rivals, plate, layouts, studio, formation } from './parade';
import { type Orders, FieldExercise, distances, battalionOf, type Size } from './trial';
import { ExerciseView } from './muster';
import { Lens, type Page } from './camera';
import './orchard.css';

const pages = { orchard: 'Orchard', figures: 'Figures', formations: 'Formations', battle: 'Field exercise' };
const marks = { orchard: 'gate', figures: 'shako', formations: 'flag', battle: 'drum' };
const density = ['Economy', 'Classic', 'Fine'];
const lighting = ['Sun', 'Dusk', 'Overcast'];
const speeds = [0, 0.5, 1, 2];
const comma = (x: number) => x.toLocaleString('en-US');
const segment = (cmd: string, value: string | number, label: string, on: boolean, title = '') =>
  `<button type="button" data-${cmd}="${value}" aria-pressed="${on}" ${title ? 'title="' + title + '"' : ''}>${label}</button>`;
const select = (
  name: string,
  label: string,
  list: readonly (readonly [string | number, string])[],
  picked: string | number,
) =>
  `<label>${label}<select aria-label="${label}" data-option="${name}">${list.map(([id, title]) => `<option value="${id}"${id === picked ? ' selected' : ''}>${title}</option>`).join('')}</select></label>`;
const buttons = (cmd: string, list: readonly string[], value: number) =>
  list.map((s, i) => segment(cmd, i, s, i === value)).join('');
const button = (name: string, mark: string, label: string, copy = '') =>
  `<button type="button" data-do="${name}" aria-label="${label}" title="${label}">${icon(mark)}${copy}</button>`;
const pagePath = (page: Page) => (page === 'orchard' ? '#orchard' : '#orchard-' + page);
const studies: Record<string, [Figure, number]> = {
  '#orchard-equipment': ['fusilier', 4],
  '#orchard-battery': ['piece', 0],
  '#orchard-falls': ['fusilier', 5],
  '#orchard-melee': ['fusilier', 6],
};
function current(): Page {
  if (studies[location.hash]) return 'figures';
  return (Object.keys(pages) as Page[]).find((p) => location.hash === pagePath(p)) ?? 'orchard';
}
const bands = (name: string, list: readonly (readonly [string, string])[], picked: string) =>
  `<optgroup label="${name}">${list.map(([id, text]) => `<option value="${id}"${id === picked ? ' selected' : ''}>${text}</option>`).join('')}</optgroup>`;
const faceNames = (f: Figure) =>
  `<select aria-label="Figure" data-option="figure">${bands('French army', companies, f)}${bands('Opposition', rivals, f)}</select>`;

export function openOrchard() {
  const app = document.createElement('div');
  app.id = 'atelier';
  app.innerHTML = `<canvas id="world" aria-label="Rotatable 3D study of Austerbitz"></canvas>
    <nav class="o-pane"><a href="#title" title="Austerbitz" aria-label="Title screen">${icon('back')}</a>
    ${(Object.keys(pages) as Page[]).map((id) => `<a data-page="${id}" href="${pagePath(id)}">${icon(marks[id])}${pages[id]}</a>`).join('')}</nav>
    <div id="o-top" class="o-pane">
      ${button('sound', 'sound', 'Enable sound')}${button('settings', 'menu', 'Graphics and controls')}
      ${button('hide', 'camera', 'Hide interface · H')}
    </div>
    <div id="o-set" hidden></div>
    <div id="o-data" hidden></div><div id="o-status" hidden></div>
    <div id="o-labels"></div><div id="o-result" class="o-pane" hidden></div>
    <div id="o-bar"><div class="o-group" id="o-options"></div>
      <div id="o-lower" class="o-group">
        <div class="o-pane" id="o-speed"></div>
        <div id="o-tools" class="o-pane">${button('out', 'minus', 'Zoom out')}${button('home', 'pivot', 'Reset view · Middle click')}${button('in', 'plus', 'Zoom in')}</div>
      </div>
    </div>
    <div id="o-ruler"><b></b><div></div></div>
    <span id="o-help">Drag to pan · Middle drag to orbit · Wheel to zoom</span>`;
  const node = <T extends HTMLElement = HTMLElement>(id: string) => app.querySelector<T>('#' + id)!;
  const canvas = node<HTMLCanvasElement>('world');
  const art = new Paint(canvas),
    air = new Air(art),
    field = new Orchard(art, air);
  const prefs = preferences();
  air.gore = prefs.gore;
  art.resolve.cut.value = prefs.pixelArt ? 0 : 1;
  const hud = node('o-status'),
    performanceBox = node('o-data'),
    options = node('o-options');
  const state = {
    page: current(),
    figure: 'fusilier' as Figure,
    study: 0,
    layout: 0,
    wing: -1,
    size: 'regiment' as Size,
  };
  const visible = (x: number, y: number, z: number) => exercise!.figures.inside(x, y, z);
  const observer = air.note.bind(air);
  const lens = new Lens(
    art,
    () => state,
    () => app.classList.remove('clean'),
    () => {
      preset = 0;
      controls();
    },
  );
  let exercise: ExerciseView | undefined, game: FieldExercise | undefined;
  const seedTime = 0.614;
  let time = seedTime,
    tick = 0,
    speed = 2,
    lastSpeed = 2,
    light = 0,
    pixels = 1;
  let legacy = false,
    stats = false,
    preset = 0,
    dismissed = false;
  let difficulty: Difficulty = 'regular',
    waves = true,
    range = distances[0];
  let audio: AudioContext | undefined, ahead: FieldAudio | undefined;
  const isBattle = () => state.page === 'battle';
  function screen() {
    const max = [987, 1440, 2260][pixels];
    const factor = Math.min(
      1.06,
      innerWidth > 1024 ? [0.672, 0.803, 1.04][pixels] : 1,
      max / innerWidth,
      1320 / innerHeight,
    );
    art.economy = pixels === 0;
    art.size(Math.round(innerWidth * factor), Math.round(innerHeight * factor));
    lens.jump(preset, true);
  }
  function clock() {
    node('o-speed').innerHTML = buttons('speed', [icon('pause'), '½×', '1×', '2×'], speed);
    node('o-speed').querySelector('button')!.setAttribute('aria-label', 'Pause');
  }
  function setSpeed(index: number) {
    speed = index;
    if (speed) lastSpeed = speed;
    clock();
  }
  function settings() {
    node('o-set').innerHTML =
      `<div class="o-pane">${icon('camera')}View${button('close', 'close', 'Close settings')}</div>
      <div><b>Light</b><span>${buttons('light', lighting, light)}</span></div>
      <div><b>Pixels</b><span>${buttons('pixels', density, pixels)}</span></div>
      <div><b>Frame rate</b>${segment('stats', '1', stats ? 'Shown' : 'Hidden', stats)}</div>
      <p>Drag or WASD to pan. Hold the middle or right button to orbit. Tap the middle button to reset. Use Q and E to turn.</p>
      <p>Wheel or pinch to zoom. Space pauses. Comma slows time and period speeds it up. H hides the interface.</p>
      <p>Base range sets the line company’s starting value. Weather and other conditions change the first contact distance.</p>`;
    performanceBox.hidden = !stats;
  }
  function labels() {
    const el = node('o-labels');
    el.replaceChildren();
    if (state.page !== 'figures') return;
    const { labels, pitch } = plate(state.figure, state.study, air.gore);
    labels.forEach((text, i) => {
      const tag = document.createElement('span');
      tag.textContent = text;
      tag.style.maxWidth = Math.max(1, (100 * pitch) / lens.focus.w - 0.44) + 'vw';
      tag.style.left = 50 + (100 * (i - (labels.length - 1) * 0.5) * pitch) / lens.focus.w + '%';
      el.append(tag);
    });
  }
  function controls() {
    const { page, figure, layout, study, wing, size } = state;
    app.dataset.view = page;
    app
      .querySelectorAll<HTMLElement>('[data-page]')
      .forEach((n) => n.setAttribute('aria-current', n.dataset.page === page ? 'page' : 'false'));
    hud.hidden = !isBattle();
    node('o-ruler').hidden = page === 'figures';
    node('o-help').textContent =
      page === 'figures'
        ? 'Drag to turn · Wheel to zoom · H to hide'
        : 'Drag to pan · Middle drag to orbit · Wheel to zoom';
    node('o-help').hidden = isBattle();
    const camera = (list: string[]) => `<div class="o-pane">${buttons('camera', list, preset)}</div>`;
    if (page === 'orchard') {
      options.innerHTML =
        camera(['Farm', 'Ranks', 'Reverse']) +
        `<div class="o-pane">${buttons('style', ['New figures', 'Original line'], +legacy)}</div>`;
    } else if (page === 'figures') {
      options.innerHTML = `<div class="o-pane">${button('prev', 'back', 'Previous figure')}${faceNames(figure)}${button('next', 'right', 'Next figure')}</div>
      <div class="o-pane">${display.map((title, i) => (available(figure, i) ? segment('study', i, title, study === i) : '')).join('')}</div>`;
    } else if (page === 'formations') {
      options.innerHTML = `<div class="o-pane">${buttons('layout', layouts, layout)}</div>`;
    } else {
      const unit = size === 'company' ? ['Company'] : ['Regiment', 'I', 'II', 'III', 'IV'];
      const who = game!.squads.filter((s) => wing === -1 || battalionOf(s.id) === wing);
      const modes = Object.entries(fireModes)
        .map(([id, name]) =>
          segment(
            'order',
            id,
            name,
            who.every((s) => s.fireMode === id),
          ),
        )
        .join('');
      options.innerHTML = `<div class="o-group">
      <div class="o-pane">${buttons('wing', unit, wing + 1)}</div>
      <div class="o-pane">${['Advance', 'Halt', 'Return'].map((s, i) => segment('order', ['advance', 'halt', 'back'][i], s, false)).join('')}${modes}</div>
      ${camera(['Field', 'Line', 'Close'])}</div>
      <div class="o-pane o-reset">
       ${select(
         'size',
         'Strength',
         [
           ['company', 'Company · 120'],
           ['regiment', 'Regiment · 2,000'],
         ],
         size,
       )}
       ${select(
         'difficulty',
         'Difficulty',
         Object.entries(levels).map(([key, v]) => [key, v.name]),
         difficulty,
       )}
       ${select(
         'assault',
         'Attack',
         [
           [1, 'Four waves'],
           [0, 'One wave'],
         ],
         +waves,
       )}
       ${select(
         'range',
         'Base range',
         distances.map((r, i) => [r, r + ' m' + (i ? '' : ' · Current')]),
         range,
       )}
       ${button('again', 'pivot', 'Restart exercise', 'Restart')}</div>`;
    }
    labels();
  }
  function reset() {
    tick = 0;
    time = seedTime;
    dismissed = false;
    air.reset();
    node('o-result').hidden = true;
    if (isBattle()) {
      game = new FieldExercise(state.size, range, waves, difficulty);
      exercise ??= new ExerciseView(art, game.map);
      time = 0;
    }
    if (speed === 0) setSpeed(lastSpeed);
  }
  function chooseFigure(f: Figure, study = state.study) {
    state.figure = f;
    state.study = available(f, study) ? study : 0;
    field.flush();
    const link = Object.entries(studies).find(([, [kind, n]]) => f === kind && state.study === n);
    history.replaceState(null, '', link?.[0] ?? pagePath('figures'));
  }
  function enter() {
    state.page = current();
    const pick = studies[location.hash];
    if (pick) [state.figure, state.study] = pick;
    preset = 0;
    field.flush();
    exercise?.hide();
    if (isBattle()) {
      field.hide();
      if (!game) reset();
    } else {
      field.setting(state.page === 'figures');
      time = seedTime;
    }
    lens.jump(0, true);
    controls();
    hud.dataset.seen = '';
    node('o-result').hidden = true;
    node('o-set').hidden = true;
  }
  function status() {
    if (!isBattle()) return;
    const b = game!;
    hud.dataset.time = b.time.toFixed(2);
    hud.dataset.wave = String(b.wave);
    hud.dataset.fit = String(b.fit);
    hud.dataset.foes = String(b.mobs.length);
    hud.dataset.state = b.state;
    const phase = b.wave === 1 ? 'Front' : b.wave === 2 ? 'Left' : b.wave === 3 ? 'Right' : 'Centre';
    const report = b.report;
    const title = report ? (report.won ? 'Field held' : 'Line broken') : b.countdown ? 'Reforming' : phase;
    const key = b.time.toFixed(1) + '/' + b.wave + '/' + b.fit + '/' + b.mobs.length + '/' + title;
    if (hud.dataset.seen === key) return;
    const row = `<span>${icon('shako')}${comma(b.fit)} fit</span><span>${icon('skull')}${comma(b.mobs.length)} foes</span>
      <span>Wave ${b.wave} / ${b.plan.waveCounts.length} · ${title}</span>
      <span>${comma(b.kills)} / ${comma(b.plan.total)} down</span><span>${b.time.toFixed(1)}s</span>`;
    hud.dataset.seen = key;
    hud.innerHTML = row;
    if (report && !dismissed && node('o-result').hidden) {
      node('o-result').innerHTML =
        `<strong>${title}</strong><span>${comma(b.fit)} fit · ${comma(b.kills)} down · ${b.time.toFixed(1)}s</span>${button('again', 'pivot', 'Restart exercise', 'Again')}${button('dismiss', 'close', 'Dismiss report')}`;
      node('o-result').hidden = false;
    }
  }
  function turnPage() {
    if (!location.hash.startsWith('#orchard')) {
      location.reload();
      return;
    }
    enter();
  }
  app.addEventListener('change', (e) => {
    const pick = e.target as HTMLSelectElement;
    const value = pick.value;
    switch (pick.dataset.option) {
      case 'figure':
        chooseFigure(value as Figure);
        break;
      case 'size':
        state.wing = -1;
        state.size = value as Size;
        preset = 0;
        break;
      case 'difficulty':
        difficulty = value as Difficulty;
        break;
      case 'assault':
        waves = !!Number(value);
        break;
      case 'range':
        range = Number(value);
        break;
      default:
        return;
    }
    if (isBattle()) reset();
    lens.jump(preset, true);
    controls();
    status();
    canvas.focus();
  });
  app.addEventListener('click', (e) => {
    const b = (e.target as Element).closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.speed !== undefined) {
      setSpeed(+d.speed);
      return;
    }
    if (d.light !== undefined) {
      art.u.sky.value = light = +d.light;
      settings();
      return;
    }
    if (d.pixels !== undefined) {
      pixels = +d.pixels;
      screen();
      settings();
      return;
    }
    if (d.stats !== undefined) {
      stats = !stats;
      settings();
      return;
    }
    if (d.style !== undefined) legacy = !!Number(d.style);
    if (d.camera !== undefined) {
      preset = +d.camera;
      lens.jump(preset);
    }
    if (d.layout !== undefined) {
      state.layout = +d.layout;
      time = seedTime;
      lens.jump();
    }
    if (d.study !== undefined) {
      chooseFigure(state.figure, +d.study);
      lens.jump(0, true);
    }
    if (d.wing !== undefined) {
      state.wing = +d.wing - 1;
      preset = state.wing === -1 ? 0 : 1;
      lens.jump(preset);
    }
    if (d.order !== undefined && game?.state === 'fight') game.orderSection(state.wing, d.order as Orders);
    switch (d.do) {
      case 'next':
      case 'prev': {
        const current = figures.findIndex(([id]) => id === state.figure);
        chooseFigure(figures[(current + (d.do === 'next' ? 1 : -1) + figures.length) % figures.length][0]);
        lens.jump(0, true);
        break;
      }
      case 'in':
        lens.zoom(0.715);
        return;
      case 'out':
        lens.zoom(1.39);
        return;
      case 'home':
        preset = 0;
        lens.jump();
        break;
      case 'hide':
        app.classList.toggle('clean');
        return;
      case 'close':
      case 'settings':
        node('o-set').hidden = !node('o-set').hidden;
        return;
      case 'again':
        reset();
        break;
      case 'dismiss':
        dismissed = true;
        node('o-result').hidden = true;
        return;
      case 'sound': {
        if (!audio) {
          audio = new AudioContext();
          const volume = audio.createGain();
          volume.gain.value = 0.43;
          volume.connect(audio.destination);
          ahead = new FieldAudio(audio, volume);
        }
        if (air.audio) {
          air.audio = undefined;
          void audio.suspend();
        } else {
          air.audio = ahead;
          void audio.resume();
        }
        b.title = air.audio ? 'Mute sound' : 'Enable sound';
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', String(!!air.audio));
        return;
      }
    }
    controls();
  });
  let drawn = 0,
    lastFrame = performance.now(),
    lastCount = lastFrame,
    rate = 0,
    lastUpdate = -1e6;
  let rulerWidth = 0,
    previousPlate = 0;
  const bar = node('o-ruler');
  function draw(now: number) {
    const dt = Math.max(0, Math.min(0.126, (now - lastFrame) * 0.001));
    lastFrame = now;
    const step = dt * speeds[speed];
    const battle = isBattle();
    lens.tick(dt);
    air.begin(lens.focus.a);
    if (battle) {
      const b = game!;
      tick += step;
      while (tick >= STEP) {
        if (b.state === 'fight') b.advanceTick(observer);
        tick -= STEP;
      }
      time = b.time;
      exercise!.show(b, air.gore);
      air.live(b, visible);
    } else {
      time += step;
      if (state.page === 'figures') {
        studio(field, state.figure, state.study, time, lens.spin);
      } else if (state.page === 'formations') formation(field, state.layout, time);
      else field.scene(time, legacy);
      field.flush();
    }
    air.flush();
    art.draw(time);
    drawn++;
    if (now - lastCount >= 700) {
      rate = Math.round((drawn * 1000) / (now - lastCount));
      drawn = 0;
      lastCount = now;
    }
    if (now - lastUpdate > 102) {
      lastUpdate = now;
      status();
      if (stats) {
        const info = art.render.info.render;
        const first = battle && game?.first;
        const figures = battle ? exercise!.figures : null;
        performanceBox.dataset.figures = String(figures?.visible || 0);
        performanceBox.dataset.detail = figures?.detail ?? '';
        performanceBox.dataset.calls = String(info.calls);
        performanceBox.dataset.triangles = String(info.triangles);
        performanceBox.textContent = [
          rate ? rate + ' fps' : 'Measuring…',
          canvas.width + ' × ' + canvas.height,
          (figures ? figures.detail + ' · ' + comma(figures.visible) + ' drawn · ' : '') +
            comma(info.triangles) +
            ' triangles · ' +
            info.calls +
            ' draws',
          first ? 'First contact · ' + first.time.toFixed(1) + 's · ' + first.distance.toFixed(1) + ' m' : '',
        ]
          .filter(Boolean)
          .join('\n');
      }
      const w = lens.focus.w;
      if (state.page === 'figures') {
        if (w !== previousPlate) labels();
        previousPlate = w;
      } else if (w !== rulerWidth) {
        const n = [0.5, 1, 2, 5, 10, 20, 50, 100].filter((x) => (x * innerWidth) / w <= 133).pop() ?? 0.5;
        bar.querySelector('b')!.textContent = n + ' m';
        bar.style.width = Math.round((n * innerWidth) / w) + 'px';
        rulerWidth = w;
      }
    }
    requestAnimationFrame(draw);
  }
  canvas.tabIndex = -1;
  screen();
  clock();
  settings();
  enter();
  status();
  document.body.replaceChildren(app);
  window.addEventListener('resize', () => {
    screen();
    labels();
  });
  window.addEventListener('hashchange', turnPage);
  document.addEventListener('visibilitychange', () => {
    lastFrame = performance.now();
  });
  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.target instanceof HTMLSelectElement)
      return;
    if (e.key === 'Escape') {
      if (app.classList.contains('clean')) app.classList.remove('clean');
      else if (!node('o-set').hidden) node('o-set').hidden = true;
      else location.hash = 'title';
    } else if (e.code === 'KeyH') app.classList.toggle('clean');
    else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) setSpeed(speed === 0 ? lastSpeed : 0);
    } else if (e.code === 'KeyR' && isBattle()) {
      reset();
      controls();
    } else if (e.code === 'Home') {
      preset = 0;
      lens.jump();
      controls();
    } else if (!e.repeat && (e.key === ',' || e.key === '.')) {
      setSpeed(Math.max(0, Math.min(3, speed + (e.key === ',' ? -1 : 1))));
    }
  });
  draw(performance.now());
}
