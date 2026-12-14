// Original, deterministic game sounds. One bank of short noise bursts,
// pitched resonances and diffuse tails. A volley adds reflections rather
// than playing dozens of identical copies at the same instant.
export type ReportKind = 'report' | 'volley' | 'echo' | 'heavy' | 'clop' | 'steel';

function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return s / 2147483648;
  };
}
export function reportSample(kind: ReportKind, seed: number, pcm: Float32Array, rate: number) {
  const noise = random(seed);
  const tau = Math.PI * 2;
  const depth = kind === 'heavy',
    far = kind === 'echo';
  const scale = (depth ? 0.59 : far ? 0.8 : 1) + noise() * 0.084;
  const two = kind === 'clop' || kind === 'steel';
  const n = kind === 'volley' ? 16 : far ? 12 : depth ? 6 : two ? 2 : 4;
  let next = 0;
  for (let j = 0; j < n; j++) {
    if (j)
      next += two
        ? 0.028 + noise() * 0.008
        : kind === 'volley'
          ? 0.023 + noise() * 0.018
          : far
            ? 0.053 + noise() * 0.03
            : j === 1
              ? 0.007 + 0.003 * noise()
              : j === 2
                ? 0.037 + 0.017 * noise()
                : 0.086 + noise() * 0.044;
    const begin = Math.floor(next * rate);
    const pitch = scale * (1 + 0.106 * noise());
    const gain =
      kind === 'volley'
        ? (0.58 + 0.28 * noise()) / (1 + j * 0.048)
        : far
          ? 0.49 / (1 + j * 0.1)
          : Math.pow(0.47 + (depth ? 0.075 : 0), j) * (j === 1 ? 0.84 : 1);
    let dark = 0,
      mid = 0,
      grain = 0,
      prev = 0;
    const end = Math.min(
      pcm.length,
      begin + Math.floor(rate * (two ? 0.21 : far ? 1.53 : depth ? 1.4 : 0.54)),
    );
    for (let k = begin; k < end; k++) {
      const t = (k - begin) / rate,
        u = t * pitch;
      const a = noise();
      dark += 0.023 * (a - dark);
      mid += 0.105 * (a - mid);
      grain += 0.49 * (a - grain);
      const body = dark * 3.16 + (mid - dark) * 0.73;
      const snap = a - prev * 0.53;
      prev = a;
      const low = Math.sin(tau * 99 * u + 1.7 * (1 - Math.exp(-85 * u)));
      const shape = Math.min(1, t * (far ? 52 : 2300));
      let y: number;
      if (two) {
        const high = kind === 'steel';
        y = high
          ? (0.54 * Math.sin(tau * 1487 * u) +
              0.24 * Math.sin(tau * 2173 * u) +
              0.18 * Math.sin(tau * 3652 * u)) *
              Math.exp(-32 * t) +
            a * Math.exp(-129 * t)
          : (0.41 * Math.sin(tau * 236 * u) + 0.57 * low + mid) * Math.exp(-52 * t) +
            a * 0.66 * Math.exp(-230 * t);
      } else if (far) {
        y =
          (mid * 0.34 + dark * 5.5 + low * 0.09) *
          Math.exp(-3.53 * t) *
          (0.78 + 0.22 * Math.sin(tau * 13 * u));
      } else {
        const dry = (snap * 0.72 + (grain - mid) * 0.92) * Math.exp(-152 * u);
        const wood =
          (0.24 * low + 0.12 * Math.sin(tau * 183 * u) + 1.3 * mid + 0.22 * grain) * Math.exp(-38 * u);
        const air = (body + 0.19 * grain + 0.087 * low) * Math.exp(-(depth ? 6 : 10.7) * u);
        y = (depth ? 0.58 : 1) * dry + wood + air * (depth ? 1.38 : 0.87);
      }
      pcm[k] += y * shape * gain;
    }
  }
  // Same headroom across takes and clean ends without abrupt DC steps.
  let dc = 0;
  for (let i = 0; i < pcm.length; i++) {
    dc += 0.0033 * (pcm[i] - dc);
    pcm[i] = 0.87 * Math.tanh((pcm[i] - dc) * (depth ? 1.06 : 1.36)) * Math.min(1, (pcm.length - i) / 600);
  }
  return pcm;
}
