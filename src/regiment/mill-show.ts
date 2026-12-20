import { rates, timeKey } from './command-keys';
import { STEP } from './battle';
import type { Sound } from './sound';
import type { Session } from './state';
import type { Table } from './view';
import { MillCommand, millTitle } from './red-mill';
import { MillCamera, angles } from './mill-camera';
import { icon } from './insignia';
import './mill-show.css';

const button = (id: string, mark: string, text: string, title = text) =>
  `<button type="button" data-show="${id}" title="${title}" aria-label="${title}">${mark ? icon(mark) : ''}${text ? `<span>${text}</span>` : ''}</button>`;
const times = ['Pause', '½×', '1×', '2×'];

const symbols = ['camera', 'shako', 'wheel', 'horse', 'skull', 'scout'];
const select = (n: number) => button('camera' + n, symbols[n], angles[n]);
const help = 'Drag to orbit · Scroll to zoom · H hides the controls';
export class MillShow {
  private el = document.createElement('section');
  private camera = new MillCamera(matchMedia('(prefers-reduced-motion: reduce)').matches);
  private leader = new MillCommand();
  private manual = false;
  private drag?: { id: number; x: number; y: number };
  private stage = '';
  private state = '';
  private conducting = true;
  private lastTime = 0;
  private listening = false;
  constructor(
    private g: Session,
    private v: Table,
    sound: Sound,
    private render: () => void,
  ) {
    const el = this.el;
    el.id = 'mill-show';
    el.innerHTML = `<header class="brass-rim"><a href="#title" title="Title screen" aria-label="Title screen">${icon('back')}</a>
      <div><b>${millTitle}</b><small id="mill-place"></small></div>
      <div class="mill-numbers"><strong id="mill-wave"></strong><small id="mill-time"></small></div>
      </header>
      <aside class="brass-rim">${button('audio', 'mute', 'Sound', 'Toggle battle sounds and music')}${button('replay', 'pivot', '', 'Restart demonstration')}${button('clean', 'eye', '', 'Hide controls · H')}</aside>
      <footer>
      <div class="brass-rim clock-row">${rates.map((_, i) => button('speed' + i, i ? '' : 'pause', i ? times[i] : '', times[i] + (i ? ' · Comma / period' : ' · Semicolon'))).join('')}</div>
      <nav class="brass-rim" aria-label="Battle cameras">${angles.map((_, i) => select(i)).join('')}</nav>
      <div class="brass-rim mill-take">${button('lead', 'flag', 'Take command', 'Take command · Enter')}</div>
      </footer>
      <p>${help}</p>`;
    document.body.appendChild(el);
    document.body.classList.add('filming');
    g.prefs.sound = false;
    g.hint = false;
    g.cinematic = true;
    el.addEventListener('click', (e) => {
      const key = (e.target as Element).closest<HTMLElement>('[data-show]')?.dataset.show;
      if (!key) return;
      if (key.startsWith('speed')) this.speed(+key.slice(-1));
      else if (key.startsWith('camera')) this.look(+key.slice(-1));
      else if (key === 'audio') {
        this.listening = g.prefs.sound = !g.prefs.sound;
        if (g.prefs.sound) sound.wake();
        sound.mute();
      } else if (key === 'lead') this.handoff();
      else if (key === 'replay') location.reload();
      else if (key === 'clean') this.clean();
    });
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.metaKey || e.altKey || e.ctrlKey || g.panel || !g.fighting) return;
        if (!this.active) {
          if (e.code === 'KeyV' && !g.watch && !g.tool && !g.tactical) {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.watch();
          }
          return;
        }
        if (
          e.key === 'Tab' ||
          e.code === 'Space' ||
          (e.target instanceof HTMLButtonElement && e.key === 'Enter')
        )
          return;
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (e.code === 'KeyH') this.clean();
        else if (e.code === 'KeyV' || e.key === 'Enter') this.handoff();
        else if (e.key === 'Escape') {
          if (el.classList.contains('clean')) this.clean();
          else if (this.manual) this.look(0);
          else this.handoff();
        } else if (e.key === ',' || e.key === '.' || e.key === ';' || e.key === 'Pause') {
          const change = timeKey(e, g.paused ? 0 : g.prefs.speed);
          if (change) this.speed(change === 'pause' ? 0 : rates.indexOf(Number(change.slice(6))));
        }
        else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft')
          this.look((this.camera.mode + (e.code === 'ArrowRight' ? 1 : angles.length - 1)) % angles.length);
        else return;
        e.preventDefault();
      },
      true,
    );
    const canvas = v.canvas;
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.active) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      },
      true,
    );
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (!this.active) return;
        e.stopImmediatePropagation();
        if (this.drag?.id !== e.pointerId) return;
        this.manual = true;
        v.orbit((this.drag.x - e.clientX) * 0.006, (e.clientY - this.drag.y) * 0.005);
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
      },
      true,
    );
    for (const key of ['pointercancel', 'pointerup', 'dblclick'])
      canvas.addEventListener(
        key,
        (e) => {
          if (!this.active) return;
          e.stopImmediatePropagation();
          this.drag = undefined;
          if (e.type === 'dblclick') this.look(0);
        },
        true,
      );
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (this.active && e.deltaY) this.manual = true;
      },
      { capture: true, passive: true },
    );
    el.addEventListener('pointerdown', (e) => {
      if ((e.target as Element).closest('button')) e.preventDefault();
    });
    this.render();
  }
  get active() {
    return this.conducting && this.g.fighting;
  }
  private speed(i: number) {
    if (!i) this.g.paused = !this.g.paused;
    else {
      this.g.paused = false;
      this.g.prefs.speed = rates[i];
    }
  }
  private clean() {
    this.el.classList.toggle('clean');
  }
  private look(i: number) {
    this.manual = false;
    this.camera.select(i);
  }
  watch() {
    if (!this.g.fighting || this.g.panel) return;
    this.leader.resume(this.g.b);
    this.lastTime = this.g.b.time;
    this.g.cinematic = this.conducting = true;
    this.g.hoverMan = this.g.watch = undefined;
    this.g.tactical = false;
    this.g.tool = null;
    this.g.hint = false;
    this.g.preview = [];
    this.el.hidden = false;
    this.el.classList.remove('clean');
    document.body.classList.add('filming');
    this.look(0);
    this.render();
  }
  private stop() {
    this.el.hidden = true;
    this.drag = undefined;
    document.body.classList.remove('filming');
    this.g.cinematic = this.conducting = false;
  }
  private handoff() {
    this.stop();
    const v = this.v;
    v.yaw = 0.21;
    v.pitch = 0.686;
    v.focus({ x: 0, z: -2 }, v.w < 720 ? 0.51 : 0.615);
    this.g.toast('You have command · V to watch');
    this.render();
  }
  orders() {
    if (this.active && !this.g.paused) this.leader.update(this.g.b);
  }
  update() {
    const b = this.g.b;
    if (!this.conducting) return;
    if (!this.g.fighting) {
      this.stop();
      return;
    }
    const t = b.time + b.fraction * STEP;
    const name = this.manual ? 'Free camera' : this.camera.aim(this.v, b, t - this.lastTime);
    this.lastTime = t;
    const stamp = Math.floor(t);
    const label = [name, b.wave, stamp].join();
    if (this.stage !== label) {
      this.stage = label;
      this.el.querySelector('#mill-place')!.textContent = name;
      this.el.querySelector('#mill-wave')!.textContent = 'Wave ' + b.wave + '/' + b.plan.waveCounts.length;
      this.el.querySelector('#mill-time')!.textContent =
        Math.floor(stamp / 60) + ':' + String(stamp % 60).padStart(2, '0');
    }
    const speed = this.g.paused ? 0 : rates.indexOf(this.g.prefs.speed);
    const mode = this.manual ? -1 : this.camera.mode;
    const state = [mode, speed, this.listening].join();
    if (this.state !== state) {
      this.state = state;
      for (const node of this.el.querySelectorAll<HTMLButtonElement>('[data-show]')) {
        const id = node.dataset.show!;
        const on = id === 'camera' + mode || id === 'speed' + speed || (id === 'audio' && this.listening);
        if (id === 'audio') node.innerHTML = icon(this.listening ? 'sound' : 'mute') + '<span>Sound</span>';
        if (id === 'speed0') {
          node.title = (speed === 0 ? 'Resume' : 'Pause') + ' · Semicolon';
          node.setAttribute('aria-label', node.title);
          node.innerHTML = icon(speed === 0 ? 'play' : 'pause');
        }
        if (!['clean', 'lead', 'replay'].includes(id)) node.setAttribute('aria-pressed', String(on));
      }
    }
    this.el.querySelector('p')!.hidden = t > 5;
  }
}
