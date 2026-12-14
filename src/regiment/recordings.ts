import type { Preferences } from './state';

type Take = { title: string; seconds: number; author: string; gain: number };
type Library = { tracks: Take[]; sequence: number };
function readLibrary(): Library | undefined {
  if (
    typeof document === 'undefined' ||
    (location.protocol !== 'file:' && !['127.0.0.1', '[::1]', 'localhost'].includes(location.hostname))
  )
    return;
  try {
    const raw = document.getElementById('austerbitz-recordings')?.textContent;
    if (!raw) return;
    const lib = JSON.parse(raw) as Library;
    if (
      !Array.isArray(lib.tracks) ||
      lib.tracks.length > 200 ||
      !Number.isInteger(lib.sequence) ||
      lib.sequence < 1 ||
      lib.sequence > lib.tracks.length
    )
      return;
    if (
      lib.tracks.every(
        (t) =>
          typeof t.title === 'string' &&
          typeof t.author === 'string' &&
          t.seconds > 0 &&
          t.gain > 0 &&
          t.gain < 5,
      )
    )
      return lib;
  } catch {
    /* Use the portable score. */
  }
}
export const library = readLibrary();
export const useRecordings = (prefs: Preferences) => !!library && prefs.localPlaylist === true;
const positionKey = 'austerbitz.local-audio.1';
export const runningTime = (seconds: number) =>
  Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

// Stream one local take at a time. Never decode the entire album into Web Audio.
// The playhead follows the tab between the title, camp and campaign pages.
export class RecordPlayer {
  private audio = new Audio();
  private bus?: GainNode;
  private active = false;
  private volume = -1;
  private suspended = false;
  private waiting = false;
  private offset = 0;
  private serial = 0;
  failed = false;
  index = -1;
  constructor(
    private ctx: AudioContext,
    limiter: AudioNode,
    private prefs: Preferences,
    private lib: Library,
  ) {
    const a = this.audio;
    a.id = 'regiment-player';
    a.hidden = true;
    a.preload = 'none';
    document.body.appendChild(a);
    if (location.protocol !== 'file:') {
      const bus = (this.bus = ctx.createGain());
      bus.gain.value = 0;
      ctx.createMediaElementSource(a).connect(bus).connect(limiter);
    } else a.volume = 0;
    a.onended = () => {
      if (!this.active) return;
      this.select(
        (this.index + 1) % (this.index >= this.lib.sequence ? this.lib.tracks.length : this.lib.sequence),
      );
    };
    a.onerror = () => {
      if (a.error && a.src) this.failed = true;
    };
    a.ontimeupdate = () => this.remember();
    window.addEventListener('pagehide', () => {
      this.remember();
      a.pause();
    });
    window.addEventListener('pageshow', () => {
      if (this.active) this.start();
    });
    try {
      const v = JSON.parse(sessionStorage.getItem(positionKey) ?? 'null');
      if (
        v &&
        this.lib.tracks[v.id]?.title === v.name &&
        Number.isInteger(v.id) &&
        Number.isFinite(v.at) &&
        v.at >= 0 &&
        v.at < this.lib.tracks[v.id].seconds - 1
      ) {
        this.index = v.id;
        this.offset = v.at;
      }
    } catch {
      /* No session storage in private windows. */
    }
  }
  get title() {
    return this.lib.tracks[this.index]?.title;
  }
  get time() {
    return this.audio.currentTime;
  }
  get duration() {
    return this.lib.tracks[this.index]?.seconds ?? 0;
  }
  private remember() {
    if (!this.audio.src || this.failed || !this.audio.readyState) return;
    try {
      sessionStorage.setItem(
        positionKey,
        JSON.stringify({ id: this.index, name: this.title, at: this.time }),
      );
    } catch {
      /* Optional. */
    }
  }
  private start() {
    if (this.suspended || this.failed || !this.active || !this.audio.paused || this.waiting) return;
    this.waiting = true;
    const s = this.serial;
    void this.audio
      .play()
      .catch((error: Error) => {
        if (s !== this.serial) return;
        if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') this.failed = true;
      })
      .finally(() => {
        if (s === this.serial) this.waiting = false;
      });
  }
  select(index: number, at = 0) {
    const track = this.lib.tracks[index];
    if (!track) return;
    this.serial++;
    this.failed = this.waiting = false;
    this.index = index;
    this.audio.pause();
    this.audio.src =
      (location.pathname.endsWith('/regiment-preview/campaign.html') ? '../' : './') +
      'regiment-local/' +
      String(index + 1).padStart(3, '0') +
      '.m4a';
    this.audio.loop = !!this.prefs.repeat;
    this.audio.currentTime = Math.min(Math.max(0, at), track.seconds);
    this.volume = -1;
    this.start();
  }
  seek(fraction: number) {
    if (this.audio.readyState > 0)
      this.audio.currentTime = Math.max(0, Math.min(1, fraction)) * this.duration;
  }
  visible(show: boolean) {
    this.suspended = !show;
    if (!show) {
      this.remember();
      this.audio.pause();
    } else this.start();
  }
  update(paused: boolean, gesture = false) {
    const p = this.prefs;
    const enabled = useRecordings(p) && p.sound && p.music && !this.failed;
    if (enabled !== this.active) {
      this.active = enabled;
      if (!enabled) {
        this.remember();
        this.audio.pause();
      } else if (!this.audio.src) this.select(Math.max(0, this.index), this.offset);
      else this.start();
    } else if (gesture && enabled) this.start();
    if (!enabled) return false;
    if (this.audio.loop !== !!p.repeat) this.audio.loop = !!p.repeat;
    const next = (paused ? 0.34 : 0.59) * p.musicLevel * 0.01 * this.lib.tracks[this.index].gain;
    if (this.volume !== next) {
      this.volume = next;
      if (this.bus) this.bus.gain.setTargetAtTime(next, this.ctx.currentTime, 0.055);
      else this.audio.volume = Math.min(1, next);
    }
    return true;
  }
}
