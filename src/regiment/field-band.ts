import { clamp } from './world';
import type { Battle, Man } from './battle';
import { position } from './samples';

type Listener = Parameters<typeof position>[1];
type Player = { p: Man; pan: number; level: number };
const rate = 24000;
const marchBeat = 60 / 112;
const drumPattern = [1, 0, 0.58, 0, 0.72, 0.23, 0.52, 0, 0.91, 0, 0.5, 0.36, 0.77, 0, 0.5, 0.28];
// A short two-bar call and a quieter reply. Leave space between phrases
// for the longer music and for changes of company under the camera.
const calls = [
  0, 4, 7, 7, 9, 7, 4, 2, 0, -1, 2, 4, 2, -1, -1, -1, 7, 4, 2, 0, 2, 4, 7, 9, 7, -1, 4, 2, 0, -1, -1, -1,
];
export function listenToCompany(person: Man, v: Listener) {
  if (person.hp <= 0 || person.hit > 0 || (person.combat && person.shot > 0)) return 0;
  const close = clamp((65 - v.width) / 39, 0, 1);
  const range = Math.hypot(person.x - v.x, person.z - v.z);
  const near = clamp(1 - range / Math.max(13, 11 + v.width * 0.32), 0, 1);
  return close * close * (3 - 2 * close) * near * near * (3 - 2 * near);
}

// Pre-bake a small bank of original side-drum strokes and breathy fife notes.
// A single buffer per pitch/hand is reused by every marching company.
export function fieldNote(fife: boolean, key: number) {
  const length = fife ? 0.258 : 0.305;
  const values = new Float32Array(Math.ceil(length * rate));
  let seed = (421 + key * 1213) >>> 0,
    low = 0;
  const pi = Math.PI * 2;
  const pitch = fife ? 1046.5 * 2 ** (key / 12) : 174 + key * 6;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    low += 0.46 * (noise - low);
    const t = i / rate;
    if (fife) {
      const phase = pi * pitch * t + 0.57 * Math.exp(-t * 94) + 0.38 * Math.sin(32 * t);
      const attack = Math.min(1, t * 51),
        release = Math.min(1, (length - t) * 16);
      const breath = low * (0.19 * Math.exp(-26 * t) + 0.045);
      const voice = 0.51 * Math.sin(phase) + 0.143 * Math.sin(2 * phase) + 0.042 * Math.sin(3 * phase);
      values[i] = attack * release * (voice + breath) * (0.94 + 0.06 * Math.sin(29 * t));
    } else {
      const phase = pi * pitch * t;
      const skin =
        0.48 * Math.sin(phase - 1.74 * Math.exp(-53 * t)) +
        0.24 * Math.sin(1.51 * phase + 0.45) +
        0.13 * Math.sin(2.29 * phase);
      const wire = (noise - 0.73 * low) * (0.51 + 0.28 * Math.sin(phase / 3.1));
      values[i] =
        Math.min(1, 1200 * t) *
        Math.min(1, 120 * (length - t)) *
        (skin * Math.exp(-22 * t) + wire * Math.exp(-18 * t) + low * 0.44 * Math.exp(-81 * t)) *
        0.72;
    }
  }
  return values;
}
export class FieldBand {
  private buffers = new Map<number, AudioBuffer>();
  private battle?: Battle;
  private candidates: Man[] = [];
  private scanned = -1;
  private start = -1;
  private next = 0;
  private last = -1;
  private level: GainNode;
  private audible = false;
  constructor(
    private ctx: AudioContext,
    output: AudioNode,
  ) {
    this.level = ctx.createGain();
    this.level.gain.value = 0;
    this.level.connect(output);
  }
  private note(person: Player, time: number, volume: number, key: number, isFife = false) {
    const ctx = this.ctx,
      id = isFife ? 10 + key : key;
    let buffer = this.buffers.get(id);
    if (!buffer) {
      const pcm = fieldNote(isFife, key);
      buffer = ctx.createBuffer(1, pcm.length, rate);
      buffer.copyToChannel(pcm, 0);
      this.buffers.set(id, buffer);
    }
    const take = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    pan.pan.value = person.pan;
    gain.gain.value = volume * person.level;
    take.buffer = buffer;
    take.playbackRate.value = 1 + ((person.p.man.id % 7) - 3) * (isFife ? 0.0009 : 0.006);
    take.connect(gain).connect(pan).connect(this.level);
    take.onended = () => {
      take.disconnect();
      gain.disconnect();
      pan.disconnect();
    };
    take.start(time);
  }
  private setAudible(on: boolean) {
    if (this.audible !== on) {
      this.level.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, on ? 0.035 : 0.043);
      this.audible = on;
    }
    if (!on) this.start = -1;
  }
  update(b: Battle, v: Listener, enabled: boolean) {
    const now = this.ctx.currentTime;
    if (!enabled || v.width >= 65 || b.state !== 'fight') {
      this.battle = undefined;
      this.candidates.length = 0;
      this.setAudible(false);
      return 0;
    }
    if (this.battle !== b || now - this.scanned > 0.38) {
      this.candidates = [];
      this.battle = b;
      this.scanned = now;
      for (const s of b.squads)
        for (const p of s.men)
          if (p.man.role === 'drummer' || p.man.role === 'fifer') this.candidates.push(p);
      for (const w of b.wings)
        if (w.assignment !== 'Withdraw')
          for (const p of w.men)
            if (p.man.role === 'drummer' || p.man.role === 'fifer') this.candidates.push(p);
    }
    // Each real musician can sound only once, even when their support
    // radius overlaps three other companies. The selected card has no say.
    let drum: Player | undefined, second: Player | undefined, fife: Player | undefined;
    for (const p of this.candidates) {
      if (p.man.company >= 0 && b.squads[p.man.company]?.routing) continue;
      const level = listenToCompany(p, v);
      if (level < 0.028) continue;
      const player = { p, level, pan: position(p, v).pan };
      if (p.man.role === 'fifer') {
        if (!fife || level > fife.level) fife = player;
      } else if (!drum || level > drum.level) {
        second = drum;
        drum = player;
      } else if (!second || level > second.level) second = player;
    }
    const loudest = Math.max(drum?.level ?? 0, fife?.level ?? 0);
    this.setAudible(loudest > 0);
    if (!loudest) return 0;
    const step = marchBeat * 0.25;
    if (this.start < 0 || now - this.last > 0.26) {
      this.start = now + 0.022;
      this.next = 0;
    }
    this.last = now;
    while (this.start + this.next * step < now + 0.071) {
      const i = this.next++,
        t = Math.max(now + 0.002, this.start + i * step);
      const power = drumPattern[i % 16];
      if (drum && power) {
        const vol = power * (drum.p.moving ? 0.58 : 0.42);
        this.note(drum, t, vol, i % 3);
        if ((i % 32 === 0 || i % 32 === 12) && power > 0.6)
          this.note(drum, t + 0.031, vol * 0.42, (i + 2) % 3);
        if (second && i % 4 === 0) this.note(second, t + 0.017, vol * 0.44, (i + 1) % 3);
      }
      if (fife && i % 2 === 0) {
        const key = calls[Math.floor(i / 2) % calls.length];
        if (key >= 0) this.note(fife, t, 0.088, key, true);
      }
    }
    return loudest;
  }
}
