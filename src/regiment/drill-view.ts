import { DrillPair, drillDuration, type ValmyDrill } from './drill';
import { lineSupport, routThreshold } from './battle';
import { Table } from './view';
import { eagle, icon } from './insignia';
import { FieldAudio } from './samples';
import { clamp, ground } from './world';
import styles from './drill.css?inline';

function field(title: string) {
  return `<article aria-label="${title}">
    <div class="caption"><strong>${title}</strong><span class="state">Steady</span></div>
    <div class="scene"><canvas aria-label="Valmy · ${title}"></canvas>
    <div class="call"></div></div>
    <section>
      <div class="stats">
        <span>${icon('people')} <b class="fit">120</b> fit</span>
        <span>${icon('aim')} Shots <b class="shots">0</b></span>
        <span>${icon('skull')} Kills <b class="kills">0</b></span>
      </div>
      <div class="resolve"><span>Morale <b class="morale"></b></span>
      <span class="meter"><i></i></span><span>Breaks at <b class="threshold"></b></span></div>
    </section>
  </article>`;
}

const template = () => `<style>${styles}</style>
<main>
  <header>${eagle}<div><small>Valmy · 1792</small><h1>Hold or charge?</h1></div>
    <p>Same recruits, same opposition.<br>120 against 120 on each field.</p>
    <nav><button id="audio" title="Toggle sound" aria-label="Sound" aria-pressed="false">${icon('mute')}</button>
    <a href="#grand">Campaign ${icon('right')}</a></nav>
  </header>
  <div class="fields">
    ${field('Hold the line')}
    ${field('Your orders')}
  </div>
  <footer>
    <div class="clock"><span></span><i></i></div>
    <div class="desk">
      <div class="transport">
        <button id="play" class="primary" title="Space to start or pause">Start drill</button>
        <button id="reset" title="Restart this drill · R" aria-label="Restart">${icon('reset')}</button>
        <div class="speeds" role="group" aria-label="Playback speed">
          <button data-rate="0.5" aria-pressed="true">½×</button><button data-rate="1">1×</button><button data-rate="2">2×</button>
        </div>
        <time>0.0 s</time>
      </div>
      <div class="orders">
        <select id="order" aria-label="Your company’s orders">
          <option value="Infinity">Full charge</option><option value=".5">Halt after 0.5 s</option>
          <option value="1">Halt after 1 s</option><option value="1.5">Halt after 1.5 s</option>
        </select>
        <button id="halt" title="Halt your company · Backspace">${icon('halt')} Halt</button>
        <button id="rally" title="Rally your company · G">${icon('horn')} Rally</button>
      </div>
    </div>
    <div class="guide"><span id="note" role="status"></span>
      <button id="recruits">${icon('people')} New recruits</button></div>
  </footer>
</main>`;

function set(n: HTMLElement, t: number | string) {
  if (n.textContent !== String(t)) n.textContent = String(t);
}

// Follow both ranks as they close or fall back. Project the bounds onto
// the camera axes so a wide screen can still show the retreat.
function frame(view: Table, b: ValmyDrill, dt: number) {
  const a = Math.cos(view.yaw),
    k = Math.sin(view.yaw);
  const h = Math.sin(view.pitch),
    v = Math.cos(view.pitch);
  let l = Infinity,
    r = -Infinity,
    u = Infinity,
    d = -Infinity;
  for (const group of [b.squads[0].men, b.mobs])
    for (const p of group) {
      const x = p.x * a - p.z * k,
        y = (p.x * k + p.z * a) * h - (ground(p.x, p.z, b.map) + 0.85) * v;
      l = Math.min(l, x);
      r = Math.max(r, x);
      u = Math.min(u, y);
      d = Math.max(d, y);
    }
  if (!Number.isFinite(l)) return;
  const aspect = view.w / view.h;
  const w = Math.max(r - l + 4.5, (d - u + 5) * aspect, 26);
  const x = (r + l) / 2,
    z = (d + u) / 2 / h;
  const ease = dt ? 1 - Math.exp(-dt * 7) : 1;
  view.focus(
    { x: view.x + (x * a + z * k - view.x) * ease, z: view.z + (z * a - x * k - view.z) * ease },
    view.zoom + (clamp(40 * aspect, 58, 102) / w - view.zoom) * ease,
  );
}
function show(panel: HTMLElement, b: ValmyDrill, first: number, halt?: number) {
  const s = b.squads[0];
  const value = (k: string, t: number | string) => set(panel.querySelector<HTMLElement>('.' + k)!, t);
  const morale = Math.round(clamp(s.morale, 0, 100)),
    limit = Math.round(routThreshold(s));
  value('fit', s.men.length);
  value('shots', s.shots);
  value('kills', b.kills);
  value('threshold', limit + '%');
  value('morale', morale + '%');
  panel.style.setProperty('--morale', morale + '%');
  panel.style.setProperty('--limit', limit + '%');
  panel.classList.toggle('broken', !!s.routing);
  panel.classList.toggle('low', morale - limit <= 18);
  value(
    'state',
    s.routing
      ? 'Routing'
      : s.marching
        ? s.fightingMarch
          ? 'Marching fire'
          : 'Moving'
        : s.forming
          ? 'Forming line'
          : s.firing
            ? 'Aiming'
            : 'Steady',
  );
  const bonus = Math.round(lineSupport(s) * 100);
  value(
    'call',
    first
      ? 'Broke at ' + first.toFixed(1) + ' s'
      : halt !== undefined
        ? 'Halted at ' + halt.toFixed(1) + ' s'
        : s.marching
          ? 'Exposed on the run'
          : bonus
            ? '−' + bonus + '% shock'
            : '',
  );
}

// One small audio bank and a stereo position for each field.
function fieldSound() {
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0.23;
  gain.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  const banks = [-0.55, 0.55].map((pan) => {
    const output = ctx.createStereoPanner();
    output.pan.value = pan;
    output.connect(gain);
    return new FieldAudio(ctx, output);
  });
  return {
    play(b: ValmyDrill, i: number, view: Table) {
      for (const e of b.effects) {
        if (e.silent) continue;
        if (e.kind === 'shot') banks[i].report(e, view, e.ci ?? -1);
        else if (e.kind === 'hit') banks[i].impact(e, view);
        else if (e.kind === 'rally') banks[i].signal(e, view);
      }
    },
    enable(on: boolean) {
      if (on) void ctx.resume();
      else void ctx.suspend();
    },
  };
}

export function openDrill() {
  document.title = 'Hold or charge? · Austerbitz';
  const host = document.createElement('div');
  host.id = 'drill';
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = template();
  const find = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const button = (s: string) => find<HTMLButtonElement>('#' + s);
  const back = history.state?.drillReturn;
  if (back === '#russia' || back === '#classic') find<HTMLAnchorElement>('a').href = back;
  const order = find<HTMLSelectElement>('#order');
  const panels = [...root.querySelectorAll<HTMLElement>('article')];
  let seed = 100,
    pair = new DrillPair(seed),
    running = false,
    rate = 0.5;
  let audio: ReturnType<typeof fieldSound> | undefined,
    sound = false;
  const views = panels.map((p, i) => {
    const v = new Table(p.querySelector('canvas')!, pair.fields[i]);
    v.yaw = 0.23;
    return v;
  });
  const orders = () => Number(order.value);
  const results = () => pair.breaks.map((t) => (t ? 'broke at ' + t.toFixed(1) + ' s' : 'held'));
  const draw = (dt = 0) => {
    pair.fields.forEach((b, i) => {
      const view = views[i];
      frame(view, b, dt);
      if (sound) audio?.play(b, i, view);
      view.draw(b, dt);
      b.effects.length = 0;
      show(panels[i], b, pair.breaks[i], i ? pair.haltedAt : undefined);
    });
    set(
      panels[1].querySelector('strong')!,
      pair.haltedAt !== undefined ? 'Charge and halt' : order.selectedOptions[0].text,
    );
    const right = pair.fields[1];
    const over = pair.complete;
    const now = pair.time;
    host.style.setProperty('--time', (now / drillDuration) * 100 + '%');
    set(find('time'), now.toFixed(1) + ' s');
    set(button('play'), over ? 'Play again' : running ? 'Pause' : now ? 'Resume' : 'Start drill');
    button('halt').disabled = !now || over || pair.haltedAt !== undefined || !!right.squads[0].routing;
    button('rally').disabled = !now || over || !!right.rally;
    const [leftResult, rightResult] = results();
    set(
      find('#note'),
      over
        ? 'The line ' + leftResult + '. Your company ' + rightResult + '.'
        : !now
          ? 'You command the second field. Try a full charge, then replay with an early halt.'
          : right.squads[0].routing
            ? right.rally
              ? 'Your company broke. The men are falling back to camp.'
              : 'Your company broke. Rally to call the men back early.'
            : pair.haltedAt !== undefined
              ? 'Halted at ' + pair.haltedAt.toFixed(1) + ' s. Each soldier has to settle before firing.'
              : pair.missedHalt
                ? 'Your company broke before the halt. Press Backspace to issue a fresh order.'
                : Number.isFinite(orders())
                  ? 'Your company will halt after ' + orders() + ' s.'
                  : 'Backspace halts your charge. The white marks show when each company will break.',
    );
  };
  let last = 0;
  const restart = () => {
    pair = new DrillPair(seed, orders());
    running = false;
    draw();
  };
  const play = () => {
    if (pair.complete) restart();
    running = !running;
    last = performance.now();
    draw();
  };
  button('play').onclick = play;
  button('reset').onclick = restart;
  button('recruits').onclick = () => {
    seed++;
    restart();
  };
  order.onchange = () => {
    order.blur();
    restart();
  };
  button('halt').onclick = () => {
    if (pair.halt()) draw();
  };
  button('rally').onclick = () => {
    if (pair.fields[1].soundRally()) draw();
  };
  button('audio').onclick = () => {
    audio ??= fieldSound();
    sound = !sound;
    audio.enable(sound);
    button('audio').setAttribute('aria-pressed', String(sound));
    button('audio').innerHTML = icon(sound ? 'sound' : 'mute');
  };
  const speeds = [...root.querySelectorAll<HTMLButtonElement>('[data-rate]')];
  for (const q of speeds)
    q.onclick = () => {
      rate = Number(q.dataset.rate);
      for (const el of speeds) el.setAttribute('aria-pressed', String(q === el));
    };
  addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || root.activeElement === order) return;
    const key = e.key.toLowerCase();
    const next =
      key === ' '
        ? 'play'
        : key === 'backspace'
          ? 'halt'
          : key === 'r'
            ? 'reset'
            : key === 'g'
              ? 'rally'
              : null;
    if (!next && ![',', '.', ';'].includes(key)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (next) button(next).click();
    else if (key === ';') play();
    else {
      const index = (running ? [0, .5, 1, 2].indexOf(rate) : 0) + (key === ',' ? -1 : 1);
      if (index === 0) play();
      else if (index > 0 && index <= speeds.length) {
        speeds[index - 1].click();
        if (!running) play();
      }
    }
  });
  const resize = () => {
    for (const v of views) {
      v.resize();
      v.pitch = clamp(0.9 - (0.23 * v.w) / v.h, 0.3, 0.61);
    }
    draw();
  };
  new ResizeObserver(resize).observe(find('.fields'));
  addEventListener('hashchange', () => location.reload());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running) play();
    audio?.enable(sound && !document.hidden);
  });
  function animate(t: number) {
    if (running) {
      const dt = clamp((t - last) / 1000, 0, 0.1) * rate;
      pair.advance(dt);
      if (pair.complete) running = false;
      draw(dt);
    }
    last = t;
    requestAnimationFrame(animate);
  }
  resize();
  document.getElementById('boot')?.remove();
  for (const id of [
    'world',
    'hud',
    'overlay',
    'restore',
    'shade',
    'station',
    'training',
    'quick-skills',
    'tip',
    'notice',
  ])
    document.getElementById(id)?.remove();
  requestAnimationFrame(animate);
}
