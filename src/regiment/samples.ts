import { country } from './geography';
import { clamp, Point } from './world';
import type { Cue } from './field-samples';
import { buildBank } from './sound-bank';
export { sampleRate, takes, samples, type Cue } from './field-samples';

export type Listener = Point & { yaw: number; width: number };
export function position(source: Point, listener: Listener) {
  const dx = source.x - listener.x,
    dz = source.z - listener.z;
  const span = Math.max(12, listener.width * 0.62);
  const pan = clamp((dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / span, -0.92, 0.92);
  const far = Math.hypot(dx, dz) / span;
  return { pan, gain: 1 / (1 + 0.98 * far * far), cutoff: Math.max(1500, 12800 / (1 + 2 * far)) };
}

export class FieldAudio {
  private ends: number[] = [];
  private serial = 0;
  private lastVolley = new Map<number, number>();
  private lastImpact = -1;
  private lastSteel = -1;
  private lastHoof = -1;
  private lastReport = -1;
  private roll = new Map<number, number>();
  private location = -1;
  private outdoor = 0.5;
  terrain(map: number) {
    if (map === this.location) return;
    this.location = map;
    this.pulses.clear();
    this.roll.clear();
    this.lastVolley.clear();
    const area = country(map);
    const stone =
      area?.features.filter((f) => ['fort', 'house', 'wall', 'ruin'].includes(f.kind)).length ?? 0;
    this.outdoor = clamp(stone / 20 + (area?.relief ?? 0.9) * 0.28, 0.12, 1);
  }
  hoof(source: Point, listener: Listener, momentum: number) {
    const now = this.ctx.currentTime;
    if (now - this.lastHoof < 0.104 - 0.05 * momentum) return;
    this.lastHoof = now;
    this.cue('clop', source, listener, 0.38 + 0.23 * momentum);
  }
  strike(source: Point, listener: Listener) {
    if (this.ctx.currentTime - this.lastSteel < 0.086) return;
    this.lastSteel = this.ctx.currentTime;
    this.cue('steel', source, listener, 0.22);
  }
  private lastCall = -1;
  private pulses = new Map<number, number[]>();
  constructor(
    private ctx: AudioContext,
    private output: AudioNode,
    private bank = buildBank(ctx, false),
  ) {}
  private cue(key: Cue, source: Point, listener: Listener, level: number, delay = 0) {
    const clips = this.bank[key];
    if (!clips?.length) return;
    const { ctx } = this;
    const time = ctx.currentTime;
    this.ends = this.ends.filter((t) => t > time);
    if (
      this.ends.length >= 48 ||
      (key === 'report' && this.ends.length >= 39) ||
      (key === 'snow' && this.ends.length >= 28)
    )
      return;
    const id = this.serial++;
    const where = position(source, listener);
    if (where.gain < 0.024) return;
    const gain = ctx.createGain();
    gain.gain.value = level * where.gain;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = key === 'echo' ? 2400 : where.cutoff;
    const pan = ctx.createStereoPanner();
    pan.pan.value = key === 'echo' ? -0.62 * where.pan : where.pan;
    const src = ctx.createBufferSource();
    src.buffer = clips[id % clips.length];
    src.playbackRate.value = 0.955 + (0.09 * ((id * 73) % 103)) / 103;
    src.connect(filter).connect(gain).connect(pan).connect(this.output);
    src.start(time + delay);
    this.ends.push(time + delay + src.buffer.duration / src.playbackRate.value);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
  }
  report(source: Point, listener: Listener, company: number, heavy = false) {
    const now = this.ctx.currentTime;
    const distance = Math.hypot(source.x - listener.x, source.z - listener.z);
    const arrival = Math.min(0.22, distance * 0.0026);
    const reflection = 0.33 - 0.21 * this.outdoor;
    if (heavy) {
      this.cue('heavy', source, listener, 1.2, arrival);
      this.cue('echo', source, listener, 0.59, arrival + reflection);
      return;
    }
    const hits = this.pulses.get(company) ?? [];
    this.pulses.set(company, hits);
    while (hits.length && hits[0] < now - 0.29) hits.shift();
    if (hits.length === 5) hits.shift();
    hits.push(now);
    // Share the voice budget across simultaneous companies. Avoid letting
    // the nearest platoon take all the slots before the other flank sounds.
    if (now - this.lastReport > 0.095) {
      this.roll.clear();
      this.lastReport = now;
    }
    const played = this.roll.get(company) ?? 0;
    if (played < (distance > listener.width ? 2 : 6)) {
      this.roll.set(company, played + 1);
      this.cue(
        'report',
        source,
        listener,
        0.93 / Math.sqrt(1 + 0.54 * played),
        arrival + 0.005 * ((this.serial * 3) % 7),
      );
    }
    if (hits.length === 1 && distance < listener.width)
      this.cue('echo', source, listener, 0.14 + 0.15 * this.outdoor, arrival + reflection);
    if (hits.length >= 5 && now - (this.lastVolley.get(company) ?? -5) > 0.82) {
      this.lastVolley.set(company, now);
      this.cue('volley', source, listener, 0.69, arrival + 0.024);
      this.cue('echo', source, listener, 0.4 + 0.32 * this.outdoor, arrival + reflection);
      return true;
    }
  }
  impact(source: Point, listener: Listener) {
    const now = this.ctx.currentTime;
    if (now - this.lastImpact < 0.19) return;
    this.lastImpact = now;
    this.cue('snow', source, listener, 0.19);
  }
  signal(source: Point, listener: Listener) {
    const now = this.ctx.currentTime;
    if (now - this.lastCall < 0.5) return;
    this.lastCall = now;
    this.cue('signal', source, listener, 0.44);
  }
}
