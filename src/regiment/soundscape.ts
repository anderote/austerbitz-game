import type { Battle, Effect } from './battle';
import { campPosts, forges, hearths, smiths } from './camp-model';
import type { Foley } from './field-foley';
import { country, landmarks } from './geography';
import type { Venue } from './music';
import { position, type Listener } from './samples';
import type { Bank } from './sound-bank';
import { clamp, dist2, type Point } from './world';

type Layer = 'rain' | 'eaves' | 'wind' | 'hearth';
type Event = Exclude<Foley, Layer>;
type Loop = { source: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode; silent: number };

// This listens to the current field. It never advances a game clock, draws
// random numbers from the sim or keeps the previous battle alive.
export class Soundscape {
  private readonly layers = new Map<Layer, Loop>();
  private readonly due: Partial<Record<Event, number>> = {};
  private voices = 0;
  private next = -1;
  private map = -1;
  private serial = 0;
  private lastAction = -1;
  private quiet = 0;
  constructor(
    private ctx: AudioContext,
    private output: GainNode,
    private clips: Bank,
  ) {}

  private bed(key: Layer, level: number, pan = 0) {
    const now = this.ctx.currentTime;
    let part = this.layers.get(key);
    if (!part) {
      const data = this.clips[key]?.[0];
      if (!data || level < 0.001) return;
      const source = this.ctx.createBufferSource(),
        gain = this.ctx.createGain(),
        panner = this.ctx.createStereoPanner();
      source.buffer = data;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(panner).connect(this.output);
      source.start(now, now % data.duration);
      part = { source, gain, pan: panner, silent: now };
      this.layers.set(key, part);
    }
    if (level >= 0.001) part.silent = now;
    if (now - part.silent > 2) {
      part.source.stop();
      part.source.disconnect();
      part.gain.disconnect();
      part.pan.disconnect();
      this.layers.delete(key);
      return;
    }
    part.gain.gain.setTargetAtTime(level, now, 0.24);
    part.pan.pan.setTargetAtTime(pan, now, 0.18);
  }

  private ready(key: Event) {
    return this.voices < 9 && this.ctx.currentTime >= (this.due[key] ?? 0);
  }
  private cue(key: Event, source: Point, view: Listener, level: number, interval: number, delay = 0) {
    const data = this.clips[key]?.[0];
    if (!data || !this.ready(key)) return;
    const where = position(source, view);
    if (key !== 'distant' && key !== 'toll' && where.gain < 0.13) return;
    const sound = this.ctx.createBufferSource(),
      gain = this.ctx.createGain(),
      pan = this.ctx.createStereoPanner();
    const now = this.ctx.currentTime;
    sound.buffer = data;
    const n = ((++this.serial * 71) % 131) / 131;
    sound.playbackRate.value = key === 'toll' ? 1 : 0.91 + 0.16 * n;
    pan.pan.value = 0.85 * where.pan;
    gain.gain.value = level * (key === 'distant' || key === 'toll' ? 0.32 + 0.68 * where.gain : where.gain);
    sound.connect(gain).connect(pan).connect(this.output);
    this.voices++;
    this.due[key] = now + interval * (1 + n * 0.47);
    sound.onended = () => {
      this.voices--;
      sound.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    sound.start(now + delay);
  }

  shot(e: Effect, view: Listener, volley: boolean) {
    this.lastAction = this.ctx.currentTime;
    if (!e.size && !volley) return;
    if (dist2(e, view) > (view.width * 0.64) ** 2) {
      this.cue('distant', e, view, 0.51, 4.8, 0.26);
    } else if (!e.size && e.ci !== undefined) this.cue('fire', e, view, 0.19, 9, 0.12);
  }
  order(b: Battle, e: Effect, view: Listener) {
    if (e.kind === 'march' && e.ci !== undefined) {
      const s = b.squads[e.ci];
      if (s) this.cue('advance', s.at, view, 0.21, 5);
    }
    if (e.kind === 'breach' || e.kind === 'break') this.cue('crack', e, view, 0.5, 0.8);
    if (e.kind === 'rush' && this.ready('toll')) {
      let nearest: Point | undefined;
      for (const f of landmarks(b.map)) {
        if (f.design !== 'chapel' && f.finish !== 'belfry' && f.finish !== 'cathedral') continue;
        if (
          !b.ruins.has(f) &&
          !b.pyres.buildings.burning.has(f) &&
          (!nearest || dist2(view, f) < dist2(view, nearest))
        )
          nearest = f;
      }
      if (nearest) this.cue('toll', nearest, view, 0.52, 34);
    }
  }

  // Bed automation and neighbourhood searches run at most eight times a
  // second. Rain actually stops during breaks in the weather.
  update(b: Battle, venue: Venue, field: Listener, campView: Listener | undefined, enabled: boolean) {
    const now = this.ctx.currentTime;
    const camp = venue === 'Camp',
      fighting = b.state === 'fight';
    if (!fighting || this.map !== b.map) {
      this.quiet = 0;
      this.lastAction = now;
    }
    if (now < this.next) return this.quiet;
    this.next = now + 0.125;
    this.map = b.map;
    this.quiet = fighting ? clamp((now - this.lastAction - 9) / 9, 0, 1) : 0;
    if (!enabled || (!camp && !fighting && venue !== 'Deployment')) {
      for (const key of this.layers.keys()) this.bed(key, 0);
      return this.quiet;
    }

    const view = camp && campView ? campView : field;
    let roof = 0,
      fire = 0,
      firePan = 0,
      roofPan = 0;
    const listen = (x: number, z: number, r: number, heat: boolean) => {
      const distance = (x - view.x) ** 2 + (z - view.z) ** 2;
      const power = 1 / (1 + distance / (r * r));
      if (heat && power > fire) {
        fire = power;
        firePan = position({ x, z }, view).pan;
      } else if (!heat && power > roof) {
        roof = power;
        roofPan = position({ x, z }, view).pan;
      }
    };
    const rain = camp ? Number(b.plan.weather === 'Rain') : b.weather.rain;
    if (camp) {
      for (const [x, z] of hearths) listen(x, z, 5, true);
      if (rain) for (const [x, z] of Object.values(campPosts)) listen(x, z, 6, false);
      if (smiths(b) && this.ready('smith')) {
        const [x, z] = forges[0];
        this.cue('smith', { x, z }, view, 0.12, 5.1);
      }
      const [x, z] = campPosts.horses;
      this.cue('whinny', { x, z }, view, 0.12, 29);
    } else {
      if (rain > 0.01)
        for (const f of landmarks(b.map))
          if (f.kind === 'house' && !b.ruins.has(f)) listen(f.x, f.z, Math.max(f.w, f.d) + 3, false);
      for (const f of b.pyres.sites) if (f.phase === 'burning') listen(f.x, f.z, 6, true);
      for (const f of b.pyres.woods.flames) listen(f.x, f.z, 6, true);
      for (const f of b.pyres.buildings.burning.keys()) listen(f.x, f.z, 7, true);
      if (fighting && b.hospital && this.ready('stretcher')) {
        const pair = b.hospital.teams.find((t) => (t.loaded || t.lifting) && dist2(t, view) < 18 ** 2);
        if (pair) this.cue('stretcher', pair, view, 0.18, 17);
      }
      if (fighting && this.ready('moan')) {
        let count = 0;
        for (const z of b.hostiles.near(view, 22)) {
          if (z.troop || z.health <= 0 || dist2(z, view) > 22 ** 2) continue;
          if (++count >= 4) {
            this.cue('moan', z, view, 0.19, 8.5);
            break;
          }
        }
      }
      if (this.ready('whinny')) {
        for (const s of b.squads)
          if (s.men[0]?.gallop && s.marching && dist2(s.at, view) < 24 ** 2) {
            this.cue('whinny', s.at, view, 0.19, 14);
            break;
          }
      }
    }
    const gust = 0.69 + 0.16 * Math.sin(now * 0.74) + 0.15 * Math.cos(now * 0.38);
    const exposed = country(b.map)?.season === 'winter' ? 1.5 : 1;
    this.bed('wind', 0.112 * exposed * gust * (1 - 0.46 * roof), 0.26 * Math.sin(now * 0.42));
    this.bed('rain', rain * 0.155);
    this.bed('eaves', rain * 0.32 * roof, roofPan);
    this.bed('hearth', 0.35 * fire, firePan);
    return this.quiet;
  }
}
