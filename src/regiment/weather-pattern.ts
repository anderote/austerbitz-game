import type { Weather } from './world';

function ease(t: number) {
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}

// Use the simulation clock only. Seeking or rejoining a co-op battle samples
// precisely the same sky without consuming any of the combat random stream.
export class WeatherPattern {
  private lastTime = -1;
  private forecast?: Weather;
  private readonly cycle: number;
  private readonly shift: number;
  private readonly noise: number;
  rain = 0;
  precipitation = 1;
  mist = 0.12;
  wet = 0.23;
  visibilityLoss = 0;
  label = '';
  constructor(
    seed: number,
    readonly field = '',
  ) {
    let v = Math.imul(seed ^ 0x648b13ad, 0x45d9f3b);
    v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    this.cycle = 74 + ((v >>> 16) % 32);
    this.shift = (v >>> 0) % 15;
    this.noise = (v & 65535) * 0.001;
  }

  at(t: number, forecast: Weather) {
    if (t === this.lastTime && forecast === this.forecast) return this;
    this.lastTime = t;
    this.forecast = forecast;
    this.rain = 0;
    this.precipitation = 1;
    this.visibilityLoss = 0;
    this.mist = 0.12;
    this.wet = 0.23;
    this.label = forecast;
    const waterloo = this.field === 'Waterloo' && forecast === 'Morning mist';
    const ligny = this.field === 'Ligny' && forecast === 'Clear skies';
    if (forecast === 'Rain' || (ligny && t > 95)) {
      const time = ligny ? t - 95 : t + this.shift;
      const block = Math.floor(time / this.cycle);
      const within = time - block * this.cycle;
      const rest = 19 + 6 * Math.sin(0.87 * block + this.noise);
      const end = this.cycle - rest;
      // Keep both sides of a block boundary at full intensity. The two
      // shoulders give a real pause, even in the shortest possible cycle.
      const lull = ease((within - end + 17) / 7) * (1 - ease((within - this.cycle + 10) / 7));
      const storm = ligny ? ease(time / 12) : 1;
      const intensity =
        t < 20 && !ligny ? 1 : 1 - 0.29 * ease((t - 20) / 8) * (0.5 + 0.5 * Math.sin(this.noise + 0.17 * t));
      this.rain = this.precipitation = storm * intensity * (1 - lull);
      this.wet = ligny
        ? 0.23 + 0.77 * ease(time / 40)
        : 1 - 0.12 * ease((within - end + 5) / 17) * (1 - ease((within - this.cycle + 10) / 10));
      this.mist = 0.12 + 0.72 * this.rain;
      this.label = this.rain === 0 ? 'Rain easing' : this.rain < 0.48 ? 'Drizzle' : 'Rain';
    } else if (forecast === 'Morning mist' || forecast === 'Freezing fog') {
      const lift = 1 - ease((t - 28) / (this.field === 'Austerlitz' ? 77 : 119));
      this.mist = 0.12 + 0.63 * lift;
      this.visibilityLoss = 0.1 * lift;
      this.precipitation = lift;
      this.wet = waterloo ? 1 - 0.28 * ease(t / 390) : 0.56 - 0.25 * ease(t / 240);
      if (waterloo) this.label = 'Wet ground';
      else if (lift < 0.08) this.label = 'Clear skies';
    } else if (forecast === 'Whiteout' || forecast === 'Snowfall') {
      const gusts = 0.5 + 0.5 * Math.cos(t * 0.068 + this.shift);
      // At Eylau the centre loses sight of its supports just as the
      // infantry advance. Later squalls still follow the day's weather.
      const gale = this.field === 'Eylau' && t < 116
        ? gusts * .25 + .75 * ease((t-27)/22) * (1-ease((t-81)/35)) + gusts*.75*ease((t-98)/18)
        : gusts;
      this.precipitation = forecast === 'Whiteout' ? 0.26 + 0.74 * gale : 0.46 + 0.54 * gale;
      this.mist = forecast === 'Whiteout' ? 0.32 + 0.68 * this.precipitation : 0.22 * this.precipitation;
      this.visibilityLoss = forecast === 'Whiteout' ? 0.17 * this.precipitation : 0;
      if (forecast === 'Whiteout' && this.precipitation < 0.5) this.label = 'Snowfall';
    }
    return this;
  }
}
