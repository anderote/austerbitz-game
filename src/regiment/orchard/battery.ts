import { smooth } from './bones';
import { flash, period } from './poses';
// Same staged pose strip in the field, behind the menu and on the turntable.
// Frame zero is the instant of the report. The last frame returns to rest.
export const reportPhase = (tick: number) => (((tick - flash) % period) + period) % period;
export function servicePose(phase: number, porter: boolean, walking = false) {
  const f = walking ? 0 : phase;
  const step = porter ? smooth(6, 17, f) - smooth(36, 58, f) : smooth(7, 21, f) - smooth(45, 57, f);
  const startle = smooth(0, 3, f) - smooth(4, 8, f);
  const shift = smooth(21, 28, f) - smooth(29, 39, f);
  return {
    side: porter ? 1.206 - 0.465 * step + 0.074 * startle : -1.164 + 0.514 * step - 0.071 * startle,
    along: porter ? 1.241 - 0.405 * step - 0.245 * shift : -0.797 - 1.022 * step - 0.147 * shift,
    turn: walking ? 0 : porter ? -0.687 - 0.36 * step : 1.09 + 0.952 * step,
    frame: porter ? Math.max(0, f - 3) : f,
  };
}
