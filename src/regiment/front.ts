import {lanCamp} from './lan-camp';
import { engagements, practiceFields } from './engagements';
import { continental } from './itinerary';
import { historicalOrders } from './orders-book';
import { Table } from './view';
import { RedMill, MillCommand } from './red-mill';
import { MillCamera } from './mill-camera';
import { Battle } from './battle';
import { CampView } from './bivouac-view';
import { newGrand } from './regiment';
import { settings, load, grandName, marchName, saveName, el, safe } from './state';
import { maps, fieldIndex } from './world';
import { icon } from './insignia';
import { parade, scenes } from './parade';
import { fieldWindows } from './windows';
import { Sound } from './sound';
import { programmeFor } from './music';
import './title.css';
import { selectChapter } from './chapter-select';

const pennon = `<svg aria-hidden="true" viewBox="0 0 36 35" shape-rendering="crispEdges">
<path fill="#101727" d="M1 4h9V3h8v2h6v1h7V3h-1V1h5v3h-1v31h-5V24h-7v-1h-5v-1h-7v1H5v2H1z"/>
<path fill="#fce79a" d="M31 2h3v1h-1v31h-2V4h-1V3h1zM2 6h8V5h7v1h6v2h7v15h-7v-1h-5v-1h-8v1H5v1H2z"/>
<path fill="#d4442c" d="M3 7h6V6h3v14H8v1H3z"/><path fill="#962b24" d="M3 18h4v2H3zM9 6h3v14H9z"/>
<path fill="#fffbe6" d="M12 6h5v1h4v13h-3v-1h-6z"/><path fill="#d6be9e" d="M16 7h3v13h-3z"/>
<path fill="#1c4c92" d="M21 7h2v2h6v13h-5v-1h-3z"/><path fill="#4382da" d="M22 9h3v12h-3z"/><path fill="#c18232" d="M32 5h1v29h-1z"/>
</svg>`;

function saved(key: string, fresh: string) {
  const c = load(key);
  if (!c) return fresh;
  const day = c.status === 'camp' ? 'Day ' + c.night : 'Report ' + c.night;
  if (key === grandName && !c.route?.itinerary) return safe(day + ' · Original 144-battle route');
  return safe(
    day +
      ' · ' +
      maps[fieldIndex(c)].name +
      ' · ' +
      c.roster.filter((m) => !m.fallen).length.toLocaleString() +
      ' men',
  );
}
export function openTitle(portal = false) {
  const showCoop = import.meta.env.VITE_SOLO_ONLY !== 'true';
  const path = portal ? './regiment.html' : '';
  const link = (hash: string, mark: string, name: string, info: string, id = '') =>
    `<a ${id ? 'id="' + id + '"' : ''} href="${hash.startsWith('#') ? path : ''}${hash}">${icon(mark)}<span>${name}<small>${info}</small></span><b>›</b></a>`;
  const screens: Record<string, { title: string; sign: string; links: () => string }> = {
    campaigns: {
      title: 'Campaigns',
      sign: 'flag',
      links: () =>
        [
          link('#grand', 'shako', 'Grand Campaign', saved(grandName, '1792–1815 · Four chapters'), 'play'),
          lanCamp ? '' : link('#tutorial', 'book', 'Tutorial', 'Field school · Learn by playing'),
          link('#russia', 'wagon', 'Russia · 1812', saved(marchName, '12 battles · No replacements')),
          showCoop ? link('#two-regiments', 'people', 'Two Regiments', 'LAN co-op · Two commanders') : '',
          link('#classic', 'fort', 'Seven Nights', saved(saveName, 'Survive the siege')),
          lanCamp ? '' : link('#editor', 'quill', 'Campaign editor', 'Design custom battles and maps'),
        ].join(''),
    },
    chapters: { title: 'Chapters', sign: 'book', links: () => '' },
    battles: {
      title: 'Battles',
      sign: 'drum',
      links: () =>
        [
          link('#tutorial', 'book', 'Tutorial', 'Infantry, artillery, the dead and camp'),
          ...practiceFields.map(([slug, name, mark]) => {
            if (slug === 'waterloo') return link('#waterloo', mark, name, 'Command as Napoleon · Imperial Guard');
            const field = continental.fields.find((f) => f.name === name)!;
            const type = historicalOrders[field.mapId].engagement!;
            return link('#battle-' + slug, mark, name, engagements[type][0]);
          }),
          link('#red-mill', 'camera', 'The Red Mill', 'Watch a battle or take command'),
          link('#borodino', 'flag', 'Borodino', 'The flèches and the Great Redoubt', 'siege'),
          link('#berezina', 'cart', 'Berezina', 'Build two bridges · Save the column'),
          link('#siege', 'fort', 'Quick siege', 'Pont des Cendres'),
          link('#orchard', 'camera', 'The orchard', '3D figures, formations and field exercise'),
          link('#drill', 'drum', 'Hold or charge?', 'Nine seconds on the drill field'),
        ].join(''),
    },
  };
  if(lanCamp) delete screens.battles;
  if (portal)
    screens.games = {
      title: 'More games',
      sign: 'book',
      links: () =>
        [
          link('./defense.html', 'skull', 'Dead March', 'Horde defence'),
          link('./line-battles.html', 'people', 'Line Battles', 'Command the line'),
          link('./skirmish.html', 'shield', 'Skirmish Defense', 'Hold your ground'),
        ].join(''),
    };
  const key = (id: string, mark: string, label: string, copy = '') =>
    `<button type="button" id="${id}" title="${label}" aria-label="${label}">${icon(mark)}${copy}</button>`;
  document.body.classList.add('at-title');
  document.body.innerHTML = `<canvas id="parade" aria-hidden="true"></canvas><main id="front">
   <div id="mast"><div class="gilt">${pennon}<h1>Austerbitz</h1>${pennon}</div><div class="ribbon-subtitle">Napoleonic Infantry Tycoon</div></div>
   <section class="start-window" id="start-window" aria-label="Main menu">
    <header class="title-bar">${icon('shako')}<strong>Austerbitz</strong>${key('minimise', 'close', 'Hide menu · Esc')}</header>
    <nav aria-label="Game modes">${Object.entries(screens)
      .map(([id, s]) => `<button type="button" data-screen="${id}">${icon(s.sign)}${s.title}</button>`)
      .join('')}</nav>
    <div id="front-links"></div>
    <div id="front-note"></div>
   </section>
   <div id="reel">
     <span id="front-track" role="status"></span>
     ${key('show-menu', 'menu', 'Show main menu · Esc', 'Menu')}
     ${key('previous-score', 'back', 'Previous track')}
     ${key('turn-score', 'horn', 'Play music')}
     ${key('next-score', 'next', 'Next track')}
     ${key('motion', 'pause', 'Pause animation')}
     <button id="change-view" type="button" title="Next scene">${icon('camera')}<span></span><b>›</b></button>
   </div>
 </main>`;
  fieldWindows();
  let closeBook: (() => void) | undefined;
  const show = (id: string) => {
    closeBook?.();
    closeBook = undefined;
    const parts = id === 'chapters';
    el('front').classList.toggle('selecting', parts);
    el('start-window').classList.toggle('chapter-choice', parts);
    el('start-window').querySelector('strong')!.textContent = parts ? 'Choose a chapter' : 'Austerbitz';
    for (const tab of document.querySelectorAll<HTMLButtonElement>('#front [data-screen]'))
      tab.setAttribute('aria-pressed', String(tab.dataset.screen === id));
    el('front-links').innerHTML = screens[id].links();
    el('front-links').scrollTop = 0;
    if (parts) {
      closeBook = selectChapter(el('front-links'), path);
      el('front-note').innerHTML =
        '<a href="' +
        path +
        '#grand">' +
        icon('shako') +
        ' Grand Campaign · Play all four chapters in sequence ›</a>';
      return;
    }
    el('front-note').textContent =
      id === 'campaigns'
        ? 'Each campaign saves separately.'
        : id === 'battles'
          ? 'Practice leaves your army untouched.'
          : 'Austerbitz · Other games';
  };
  for (const tab of document.querySelectorAll<HTMLButtonElement>('#front [data-screen]'))
    tab.onclick = () => show(tab.dataset.screen!);
  show(
    location.hash === '#battles'
      ? 'battles'
      : location.hash.startsWith('#chapters')
        ? 'chapters'
        : 'campaigns',
  );
  const front = el('front'),
    card = el('start-window');
  const fold = (off: boolean) => {
    front.classList.toggle('watching', off);
    card.hidden = off;
    (off ? el('show-menu') : (el('play') ?? card.querySelector('button')!)).focus({ preventScroll: true });
  };
  el('minimise').onclick = () => fold(true);
  el('show-menu').onclick = () => fold(false);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
      e.preventDefault();
      fold(!card.hidden);
    }
  });
  if (showCoop) {
    const coop = document.createElement('dialog');
    coop.style.cssText = 'background:#142430;color:#ffedc5;border:1px solid #d5ae69;padding:26px;max-width:min(440px,90vw);font:18px system-ui';
    coop.innerHTML = `<h2>Two Regiments</h2><p>Host on a trusted local network. Run <code>npm run lan</code> in the game folder or open <b>Host co-op.command</b>.</p><p>Open the first private link on the host and share the second with your partner. Each commander has a separate camp.</p><form><label>Private regiment link<input type="url" required style="display:block;width:100%;margin:12px 0;padding:8px" placeholder="http://host:1812/#…"></label><button>Join</button> <button type="button">Back</button></form>`;
    document.body.append(coop);
    coop.querySelector('button[type=button]')!.addEventListener('click', () => coop.close());
    const address = coop.querySelector('input')!;
    address.oninput = () => address.setCustomValidity('');
    coop.querySelector('form')!.onsubmit = e => {
      e.preventDefault();
      const dest = new URL(address.value);
      if (/^https?:$/.test(dest.protocol) && /^#[a-f0-9]{32}$/.test(dest.hash) && dest.pathname === '/' && !dest.search && !dest.username && !dest.password)
        location.assign(dest.href);
      else {
        address.setCustomValidity('Paste the complete private link from the host terminal.');
        address.reportValidity();
      }
    };
    document.addEventListener('click', e => {
      if ((e.target as Element).closest('a[href$="#two-regiments"]')) {
        e.preventDefault();
        coop.showModal();
      }
    });
  }
  if (!portal) window.addEventListener('hashchange', () => location.reload());
  // Deliberate opt-in on the title. In-game sound preferences stay untouched.
  const prefs = { ...settings(), sound: true, music: false, effects: false };
  const music = new Sound(prefs);
  const track = el('front-track');
  const label = (id: string, name: string, active?: boolean) => {
    const button = el(id);
    button.title = name;
    button.setAttribute('aria-label', name);
    if (active !== undefined) button.setAttribute('aria-pressed', String(active));
  };
  for (const [id, delta] of [
    ['previous-score', -1],
    ['next-score', 1],
  ] as const) {
    el(id).onclick = () => {
      music.stepMusic(delta);
    };
  }
  el('turn-score').onclick = () => {
    prefs.music = !prefs.music;
    music.wake();
    music.mute();
    label('turn-score', prefs.music ? 'Stop music' : 'Play music', prefs.music);
  };
  document.addEventListener('visibilitychange', () => music.visibility());
  try {
    // A demonstration company only. Do not instantiate a Session or autosave.
    const c = newGrand(1792);
    Object.assign(c.baggage!.rank, {
      reserve: 2,
      ward: 2,
      beds: 2,
      wagons: 4,
      surgeons: 1,
      billets: 3,
      kitchen: 1,
      forge: 1,
    });
    const b = new Battle(c);
    const canvas = el('parade') as HTMLCanvasElement;
    // A self-contained, disposable battle. No session, saved regiment,
    // editor draft or campaign clock is advanced behind the main menu.
    let theatre = new RedMill(),
      commander = new MillCommand();
    theatre.begin();
    const table = new Table(canvas, theatre);
    table.gore = prefs.gore;
    table.quality = Math.min(1.18, prefs.quality);
    const camera = new MillCamera();
    const village = new CampView(table.render, () => {});
    village.pixelArt = table.pixelArt = prefs.pixelArt;
    table.teamInk = prefs.teamInk;
    const reel = [
      { name: 'The colours', camera: 1 },
      { name: 'Field battery', camera: 2 },
      { name: 'The Red Mill', camera: 0 },
      { name: 'Cavalry', camera: 3 },
      { name: 'The advance', camera: 4 },
      { name: 'Fire by ranks', camera: 1 },
    ];
    let t = 0,
      cut = 0,
      index = 0,
      last = 0,
      redraw = true;
    let moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    function resize() {
      table.resize();
      redraw = true;
    }
    addEventListener('resize', resize);
    resize();
    function scene(n: number) {
      index = n % (scenes.length + reel.length);
      cut = t;
      redraw = true;
      const shot = reel[index];
      if (shot) camera.select(shot.camera);
      el('change-view').querySelector('span')!.textContent = shot?.name ?? scenes[index - reel.length].name;
    }
    function speed(on: boolean) {
      moving = on;
      label('motion', moving ? 'Pause animation' : 'Play animation');
      el('motion').innerHTML = icon(moving ? 'pause' : 'play');
    }
    el('motion').onclick = () => speed(!moving);
    el('change-view').onclick = () => scene(index + 1);
    scene(0);
    speed(moving);
    const score = programmeFor('Title');
    const draw = (now: number) => {
      requestAnimationFrame(draw);
      if (document.hidden) {
        last = 0;
        return;
      }
      const elapsed = now - last;
      if (!redraw && elapsed < 32) return;
      music.score(score, false);
      const title = music.currentTrack ?? '';
      if (track.textContent !== title) {
        track.textContent = title;
        if (title) label('turn-score', 'Stop music · ' + title, true);
      }
      if (moving || redraw) {
        const dt = last && moving ? Math.max(0, Math.min(0.092, elapsed / 1000)) : 0;
        t += dt;
        if (t - cut > (index === 0 ? 6.5 : index === 2 ? 10 : 7.4)) scene(index + 1);
        const tall = innerWidth < 720 && innerHeight >= innerWidth;
        const up = front.classList.contains('watching') ? 0.5 : tall ? 0.305 : 0.57;
        const middle =
          front.classList.contains('watching') || tall ? 0.5 : Math.max(0.235, 0.5 - 205 / innerWidth);
        const centre = front.classList.contains('selecting') && !card.hidden ? 0.22 : middle;
        if (index < reel.length) {
          if (theatre.state === 'over') {
            theatre = new RedMill();
            theatre.begin();
            commander = new MillCommand();
            camera.select(reel[index].camera);
          }
          commander.update(theatre);
          theatre.step(dt);
          if (index === 0) {
            const r = t - cut;
            table.compose(
              theatre.squads[1].at,
              17.6 + r * 0.58,
              2.2 + 0.04 * r,
              0.36 + 0.008 * r,
              1,
              centre,
              up,
            );
          } else if (index === 2) {
            const r = t - cut;
            table.compose(
              { x: -46, z: -13 },
              49 + r * 0.7,
              0.38 - 0.041 * r,
              0.57 + 0.013 * r,
              2.3,
              centre,
              up,
            );
          } else camera.aim(table, theatre, dt, centre, up);
          table.draw(theatre, dt);
          theatre.effects.length = 0;
        } else parade(village, b, t, index - reel.length, centre, 1, up);
        redraw = false;
      }
      last = now;
    };
    new MutationObserver(() => (redraw = true)).observe(card, { attributeFilter: ['hidden', 'class'] });
    draw(performance.now());
  } catch (error) {
    console.warn('Parade ground unavailable', error);
    el('change-view').hidden = el('motion').hidden = true;
  }
}
