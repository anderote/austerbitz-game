import { reportSample } from './reports-audio';

// Web Audio adaptation of the owner's EmpireBattle.BattleAudio.GenerateSamples.
// The bank is generated locally. There is no runtime sample download.
export const sampleRate = 32000;
export const takes = {
  report: { count: 8, duration: 0.76, seed: 1101 },
  volley: { count: 3, duration: 1.4, seed: 6349 },
  echo: { count: 3, duration: 2.5, seed: 7193 },
  heavy: { count: 3, duration: 1.68, seed: 8492 },
  clop: { count: 4, duration: 0.32, seed: 1842 },
  steel: { count: 3, duration: 0.27, seed: 2718 },
  snow: { count: 2, duration: 0.26, seed: 3791 },
  signal: { count: 2, duration: 0.83, seed: 7241 },
};
export type Cue = keyof typeof takes;
export function samples(cue: Cue, variant: number) {
  const { seed, duration } = takes[cue];
  let state = (seed + 997 * variant + 0x9e3779b9) >>> 0;
  const pcm = new Float32Array(Math.ceil(duration * sampleRate));
  if (cue !== 'snow' && cue !== 'signal') return reportSample(cue, state, pcm, sampleRate);
  const { sin, exp, PI, min } = Math;
  let low = 0;
  for (let i = 0; i < pcm.length; i++) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const noise = (state & 0xffffff) / 8388607.5 - 1;
    low = 0.72 * low + 0.28 * noise;
    let v = 0;
    const t = i / sampleRate;
    switch (cue) {
      case 'snow': {
        // Soft debris instead of a pitched drumbeat under sustained fire.
        const grit = min(1, t / 0.018) * exp(-t * 18) * min(1, (pcm.length - i - 1) / 320);
        v = (low * 0.19 + noise * 0.025) * grit;
        break;
      }
      case 'signal': {
        const h = t - (t < 0.1 ? 0 : t < 0.22 ? 0.1 : t < 0.32 ? 0.22 : t < 0.48 ? 0.32 : 0.48);
        v =
          (t >= 0.48 ? 1 : 0.65) *
          min(1, h * 1800) *
          (noise * 0.43 * exp(-h * 32) +
            sin(PI * 370 * h) * 0.3 * exp(-h * 22) +
            sin(PI * 660 * h) * 0.12 * exp(-h * 28));
        break;
      }
    }
    pcm[i] = Math.min(1, Math.max(-1, v * 0.82));
  }
  return pcm;
}
