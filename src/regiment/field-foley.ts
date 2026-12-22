// Small, deterministic mono takes. Generated on demand, once per context.
// Looping beds have exact periods. Wind gusts are added at the mixing desk.
export const foleyRate = 24000;
export const lengths = {
  rain: 4.6,
  eaves: 5.3,
  wind: 5.8,
  hearth: 5.1,
  toll: 4.9,
  whinny: 1.83,
  advance: 0.98,
  fire: 0.62,
  stretcher: 1.46,
  moan: 2.56,
  smith: 1.14,
  distant: 3.42,
  crack: 1.3,
};
export type Foley = keyof typeof lengths;
const tau = 2 * Math.PI;
const { sin, cos, exp, min, max } = Math;
const ramp = (t: number) => min(1, max(0, t));
const gate = (t: number, duration: number, attack = 0.016, release = 0.09) =>
  ramp(t / attack) * ramp((duration - t) / release);

export function renderFoley(key: Foley) {
  const duration = lengths[key],
    rate = foleyRate,
    samples = Math.round(duration * rate);
  const a = new Float32Array(samples);
  let seed = (Math.imul(samples, 997) + 17) >>> 0;
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const add = (at: number, span: number, value: (t: number) => number) => {
    const start = Math.round(at * rate),
      count = Math.round(span * rate);
    for (let i = 0; i < count; i++) a[(i + start) % samples] += value(i / rate);
  };
  const ring = (at: number, hz: number, decay: number, level: number, span: number) => {
    add(at, span, (t) => sin(t * tau * hz) * exp(-t * decay) * gate(t, span, 0.002, 0.08) * level);
  };
  if (key === 'rain' || key === 'eaves' || key === 'hearth' || key === 'wind') {
    let low = 0,
      mid = 0,
      deep = 0,
      bass = 0;
    const windy = key === 'wind';
    for (let i = 0; i < samples; i++) {
      const x = noise();
      low += 0.084 * (x - low);
      mid += 0.39 * (x - mid);
      deep += 0.018 * (x - deep);
      bass += 0.026 * (deep - bass);
      a[i] =
        gate(i / rate, duration, 0.022, 0.02) *
        (windy
          ? (deep - bass) * 1.63 + 0.11 * (low - deep)
          : key === 'rain'
            ? 0.25 * (mid - low) + 0.075 * (x - mid) + 0.2 * low
            : key === 'eaves'
              ? 0.25 * low + 0.045 * (mid - low)
              : 0.36 * deep + 0.16 * low + 0.026 * x);
    }
    if (!windy) {
      const n = key === 'rain' ? 180 : key === 'hearth' ? 63 : 98;
      for (let j = 0; j < n; j++) {
        const at = 0.5 * (noise() + 1) * duration,
          size = (noise() + 1) * 0.5;
        const pitch =
          key === 'eaves' ? 280 + size * 500 : key === 'rain' ? 1050 + size * 2400 : 240 + size * 1500;
        const decay = key === 'eaves' ? 57 : 130 + size * 150;
        const volume = (key === 'rain' ? 0.048 : key === 'hearth' ? 0.45 : 0.25) * (0.2 + 0.8 * size * size);
        ring(at, pitch, decay, volume, 0.106);
        ring(at, pitch * 1.81, decay * 1.55, volume * 0.67, 0.106);
        add(at, 0.032, (t) => volume * noise() * exp(-185 * t) * gate(t, 0.032, 0.0004, 0.012));
      }
    }
  }
  if (key === 'toll' || key === 'smith') {
    const bell = key === 'toll';
    const f = bell ? 304 : 991;
    const parts = bell
      ? [
          [0.498, 0.66, 0.31],
          [1, 0.78, 0.55],
          [1.195, 1.09, 0.36],
          [1.504, 1.61, 0.21],
          [2.003, 1.81, 0.62],
          [2.68, 3.3, 0.18],
          [3.02, 5.7, 0.32],
          [4.09, 6.1, 0.16],
        ]
      : [
          [0.72, 9, 0.47],
          [1.01, 6, 0.36],
          [1.43, 4, 0.59],
          [1.97, 7, 0.5],
          [2.63, 8.6, 0.21],
          [3.84, 12, 0.17],
        ];
    for (const [ratio, q, gain] of parts) {
      ring(0, f * ratio, q, gain, duration);
      if (bell) ring(0.009, f * ratio * 1.004, q * 1.33, gain * 0.6, duration - 0.009);
    }
    add(0, 0.19, (t) => noise() * (bell ? 0.18 : 0.72) * exp(-t * 62) * ramp(t * 950));
  }
  if (key === 'distant' || key === 'crack') {
    const far = key === 'distant';
    const taps = far
      ? [0, 0.047, 0.092, 0.27, 0.388, 0.66, 1.29, 1.39, 1.47, 1.88, 2.04, 2.12]
      : [0, 0.09, 0.12, 0.33, 0.48];
    for (const [i, at] of taps.entries()) {
      const force = i === 0 ? 0.93 : i === 6 ? 0.54 : 0.12 + 0.09 * noise();
      const span = min(duration - at, far ? 1.52 : 0.64);
      let lo = 0,
        body = 0;
      add(at, span, (t) => {
        const n = noise();
        lo += (far ? 0.064 : 0.17) * (n - lo);
        body += 0.031 * (lo - body);
        return (
          gate(t, span, far ? 0.02 : 0.004, 0.23) *
          force *
          ((0.95 * body + 0.7 * lo) * exp(-t * (far ? 2.8 : 6.8)) + (n - lo) * 0.1 * exp(-t * 34))
        );
      });
    }
  }

  // A pulse train excites three damped formants. A small second section
  // answers the first. Breath, pitch and timing differ between voices.
  const call = (
    at: number,
    span: number,
    hz: number,
    end: number,
    formants: number[],
    weight: number,
    rough: number,
  ) => {
    const coefficients = formants.map((centre, i) => {
      const decay = exp((-Math.PI * (90 + 60 * i + 90 * rough)) / rate);
      return {
        a: 2 * decay * cos((tau * centre) / rate),
        b: decay * decay,
        prev: 0,
        old: 0,
        gain: (0.013 + 0.027 * i) / (1 + 0.39 * i),
      };
    });
    let phase = 0,
      breath = 0;
    const rateOfChange = 4.5 + 1.5 * noise();
    add(at, span, (t) => {
      const u = t / span;
      const velocity =
        (hz + (end - hz) * u) *
        (1 + 0.056 * sin(t * tau * rateOfChange) + 0.067 * sin(u * Math.PI) + rough * 0.055 * noise());
      phase += velocity / rate;
      breath += 0.27 * (noise() - breath);
      const excitation = (phase >= 1 ? 1 : 0) + rough * breath * 0.17;
      phase %= 1;
      let value = 0;
      for (const c of coefficients) {
        const v = excitation + c.a * c.prev - c.b * c.old;
        c.old = c.prev;
        c.prev = v;
        value += v * c.gain;
      }
      return value * weight * gate(t, span, min(0.09, span * 0.21), span * 0.44) * (1 + 0.13 * sin(t * 32));
    });
  };
  if (key === 'advance' || key === 'fire') {
    for (let i = 0; i < 4; i++) {
      const at = 0.043 * i + 0.009 * (1 + noise()),
        hz = 144 + 11 * i + 18 * noise(),
        weight = i ? 0.44 : 1;
      if (key === 'advance') {
        call(at, 0.16, hz * 0.86, hz, [510, 1320, 2020], weight, 0.38);
        call(at + 0.17, 0.18, hz, hz * 1.14, [754, 1360, 2450], weight, 0.42);
        add(at + 0.32, 0.09, (t) => noise() * 0.07 * weight * gate(t, 0.09));
        call(at + 0.38, 0.39, hz * 1.23, hz * 0.77, [685, 1120, 2370], weight, 0.48);
      } else {
        add(at, 0.118, (t) => noise() * 0.09 * weight * gate(t, 0.118));
        call(at + 0.108, 0.336, hz * 1.35, hz * 0.84, [495, 1510, 2180], weight, 0.59);
      }
    }
  }
  if (key === 'stretcher') {
    call(0.05, 0.71, 109, 94, [625, 1010, 2065], 0.76, 0.81);
    call(0.89, 0.42, 104, 76, [436, 840, 1890], 0.45, 0.95);
  }
  if (key === 'moan') {
    for (let j = 0; j < 5; j++)
      call(
        j * 0.19,
        1.48 + j * 0.016,
        64 + j * 14,
        53 + j * 7,
        [352 + j * 27, 720 + j * 82, 1610],
        0.47,
        0.83,
      );
  }
  if (key === 'whinny') {
    let phase = 0,
      growl = 0;
    for (let i = 0; i < samples; i++) {
      const t = i / rate;
      growl += 0.15 * (noise() - growl);
      const pitch =
        (286 + 334 * ramp(t / 0.24) - 340 * ramp((t - 0.33) / 1.15)) *
        (1 + 0.044 * sin(t * 26) + 0.052 * sin(t * 47));
      const shiver = 1 - ramp((t - 0.37) / 0.63) * (0.42 + 0.41 * sin(47 * t));
      phase += (tau * pitch) / rate;
      a[i] =
        gate(t, 1.46, 0.089, 0.68) *
          shiver *
          (0.38 * sin(phase) +
            0.19 * sin(2 * phase) +
            0.16 * sin(3 * phase) +
            0.04 * sin(5 * phase) +
            0.29 * growl) +
        gate(t - 0.72, 1.11, 0.48, 0.4) * growl * 0.39 * (0.63 + 0.35 * sin(43 * t));
    }
  }
  let peak = 0;
  for (const v of a) peak = max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < a.length; i++) a[i] *= 0.82 / peak;
  return a;
}
