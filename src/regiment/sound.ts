import { FieldBand } from './field-band';
import { library, RecordPlayer, useRecordings } from './recordings';
import { Music, pieces, programmeFor, type Programme } from './music';
import { FieldAudio } from './samples';
import { buildBank } from './sound-bank';
import { Soundscape } from './soundscape';
import type { Listener } from './samples';
import type { Table } from './view';
import type { Effect, Battle } from './battle';
import type { Preferences } from './state';

// The field and the offline orchestra share a limiter, with separate gain controls.
export class Sound {
  private ctx?: AudioContext;
  private output?: GainNode;
  private noise?: AudioBuffer;
  private orchestra?: Music;
  private band?: FieldBand;
  private scoreBus?: GainNode;
  private presence = 0;
  records?: RecordPlayer;
  private paused = false;
  private battle?: FieldAudio;
  private surroundings?: Soundscape;
  private lastDrum = -1;
  private lastBurst = -1;
  private lastBreak = -1;
  private lastRush = -1;
  constructor(private prefs: Preferences) {}
  wake() {
    if (!this.prefs.sound) return;
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext());
        this.output = ctx.createGain();
        this.output.gain.value = this.prefs.effects ? 0.38 : 0;
        const limiter = ctx.createDynamicsCompressor();
        this.output.connect(limiter);
        limiter.connect(ctx.destination);
        const scoreBus = (this.scoreBus = ctx.createGain());
        scoreBus.connect(limiter);
        this.band = new FieldBand(ctx, this.output);
        this.orchestra = new Music(ctx, scoreBus, this.prefs);
        const bank = buildBank(ctx, true);
        this.battle = new FieldAudio(ctx, this.output, bank);
        this.surroundings = new Soundscape(ctx, this.output, bank);
        if (library) {
          try {
            this.records = new RecordPlayer(ctx, scoreBus, this.prefs, library);
          } catch {
            /* The self-contained score remains available. */
          }
        }
        const noise = (this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2.5), ctx.sampleRate));
        const a = noise.getChannelData(0);
        for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.records?.update(this.paused, true);
    } catch {
      /* Silent play is available if the host does not expose Web Audio. */
    }
  }
  visibility() {
    if (!this.ctx) return;
    // The score and field effects share an audio clock. Silence only the
    // effects bus in the background, leaving both playlists on that clock.
    if (!document.hidden && this.prefs.sound && this.ctx.state === 'suspended') void this.ctx.resume();
    this.mute();
    if (!document.hidden) this.records?.update(this.paused, true);
  }
  mute() {
    this.score(this.opening, this.paused);
    if (this.output && this.ctx)
      this.output.gain.setTargetAtTime(
        this.prefs.sound && this.prefs.effects && !document.hidden ? 0.38 : 0,
        this.ctx.currentTime,
        0.028,
      );
  }
  private voice(
    hz: number | undefined,
    volume: number,
    duration: number,
    delay = 0,
    attack = 0.006,
    timbre: OscillatorType = 'sine',
    endHz = hz,
    cutoff = 650,
  ) {
    if (!this.ctx || !this.output || !this.prefs.sound || !this.prefs.effects || document.hidden) return;
    const ctx = this.ctx,
      start = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    if (hz) {
      const osc = ctx.createOscillator();
      osc.type = timbre;
      osc.frequency.setValueAtTime(hz, start);
      if (endHz && endHz !== hz) osc.frequency.exponentialRampToValueAtTime(endHz, start + duration * 0.55);
      osc.connect(gain);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(start);
      osc.stop(start + duration + 0.01);
    } else {
      const src = ctx.createBufferSource();
      src.buffer = this.noise!;
      const eq = ctx.createBiquadFilter();
      eq.type = 'lowpass';
      eq.frequency.value = cutoff;
      src.connect(eq);
      eq.connect(gain);
      src.onended = () => {
        src.disconnect();
        eq.disconnect();
        gain.disconnect();
      };
      src.start(start);
      src.stop(start + duration + 0.01);
    }
    gain.connect(this.output);
  }
  private drum(t = 0, weight = 1) {
    this.voice(155, 0.32 * weight, 0.38, t, 0.003, 'sine', 52);
    this.voice(undefined, 0.24 * weight, 0.19, t, 0.003, 'sine', 0, 1800);
  }
  select() {
    this.voice(395, 0.04, 0.16, 0, 0.001, 'triangle', 180);
    this.voice(undefined, 0.15, 0.09);
  }
  bell() {
    for (const f of [271, 540, 807, 1112, 1358, 1590]) {
      this.voice(f, 27 / f, 3.3, 0, 0.008);
      this.voice(f * 0.996, 20 / f, 2.6, 0, 0.017);
    }
  }
  end(win: boolean) {
    for (const [i, n] of (win ? [196, 247, 294, 392] : [147, 138.59, 110, 73.42]).entries())
      this.voice(n, 0.16, 2.4, i * 0.31, 0.15, 'triangle');
  }
  private opening = programmeFor('Title');
  stepMusic(delta: number) {
    this.prefs.music = this.prefs.sound = true;
    if (!this.prefs.musicLevel) this.prefs.musicLevel = 65;
    this.wake();
    this.mute();
    if (library && useRecordings(this.prefs) && this.records && !this.records.failed) {
      const n = this.records.index >= library.sequence ? library.tracks.length : library.sequence;
      this.records.select((this.records.index + delta + n) % n);
    } else this.orchestra?.step(delta, this.opening);
  }
  get currentTrack() {
    if (!this.prefs.sound || !this.prefs.music) return;
    if (useRecordings(this.prefs) && this.records?.title && !this.records.failed) return this.records.title;
    if (!this.orchestra?.failed) return pieces[this.orchestra?.index ?? -1]?.title;
  }
  get nowPlaying() {
    if (!this.prefs.sound) return 'Audio muted';
    if (!this.prefs.music) return 'Music off';
    return this.currentTrack ?? (this.orchestra?.failed ? 'Playback unavailable' : 'Ready');
  }
  score(opening: Programme, paused: boolean) {
    this.opening = opening;
    this.paused = paused;
    this.orchestra?.update(opening, paused, this.records?.update(paused) ?? false);
  }
  landscape(b: Battle, view: Table, camp?: Listener) {
    const ctx = this.ctx;
    if (!ctx) return;
    const enabled = this.prefs.sound && this.prefs.effects && !this.paused && !document.hidden;
    const quiet = this.surroundings?.update(b, this.opening.where, view, camp, enabled) ?? 0;
    const presence = (this.band?.update(b, view, enabled) ?? 0) + quiet;
    if (this.scoreBus && (Math.abs(this.presence - presence) > 0.015 || (!presence && this.presence))) {
      this.scoreBus.gain.setTargetAtTime(1 - presence * 0.27, ctx.currentTime, 0.18);
      this.presence = presence;
    }
  }
  play(events: Effect[], b: Battle, paused: boolean, view: Table) {
    if (!this.ctx || !this.prefs.sound || !this.prefs.effects || document.hidden) return;
    const t = this.ctx.currentTime;
    this.battle?.terrain(b.map);
    if (!paused && b.state === 'fight' && view.width < 85) {
      let closest = Infinity,
        horse;
      for (const q of b.squads) {
        if (!q.marching || !q.men[0]?.gallop) continue;
        for (const p of q.men)
          if (p.moving && p.hp > 0) {
            const d = (p.x - view.x) ** 2 + (p.z - view.z) ** 2;
            if (d < closest) {
              closest = d;
              horse = p;
            }
          }
      }
      if (horse && closest < 900) this.battle?.hoof(horse, view, horse.gallop ?? 0);
    }
    for (const e of events) {
      if (e.silent) continue;
      if (e.kind === 'shot') {
        const volley = this.battle?.report(e, view, e.ci ?? -1, !!e.size);
        this.surroundings?.shot(e, view, !!volley);
        continue;
      }
      if (e.kind === 'clash') this.battle?.strike(e, view);
      if (e.kind === 'miss' || e.kind === 'hit') this.battle?.impact(e, view);
      if (e.kind === 'rally') this.battle?.signal(e, view);
      if (e.kind === 'rally' && e.ci === 0)
        for (const [i, n] of [294, 392, 493, 587].entries())
          this.voice(n, 0.12, 0.69, i * 0.12, 0.06, 'triangle');
      if (e.kind === 'rush' && t - this.lastRush > 1) {
        this.lastRush = t;
        this.surroundings?.order(b, e, view);
        this.drum(0.36);
        this.drum(0.63);
      }
      if (e.kind === 'burst' && t - this.lastBurst > 0.075) {
        this.lastBurst = t;
        this.drum(0, 0.67);
        this.voice(undefined, 0.68, 0.47, 0, 0.012, 'sine', 0, 230);
      }
      if ((e.kind === 'breach' || e.kind === 'break') && t - this.lastBreak > 0.1) {
        this.lastBreak = t;
        this.surroundings?.order(b, e, view);
        this.voice(undefined, 0.38, 0.49, 0, 0.01, 'sine', 0, 950);
      }
      if (e.kind === 'march') {
        this.surroundings?.order(b, e, view);
        if (t - this.lastDrum > 0.12) {
          this.lastDrum = t;
          this.drum(0, 0.24);
        }
      }
    }
  }
}
