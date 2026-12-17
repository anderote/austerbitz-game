import { smooth, v } from './bones';

// The attendants have independent foot plants but share the same animation clock.
// Sample two short strides each way, returning exactly to the ready stance.
function progress(t: number, porter: boolean) {
  return porter ? smooth(5, 21, t) - smooth(38, 54, t) : smooth(7, 23, t) - smooth(43, 59, t);
}
function path(t: number, porter: boolean) {
  const u = progress(t, porter);
  return {
    side: porter ? 1.206 - 0.223 * u : -1.164 + 0.415 * u,
    along: porter ? 1.312 - 0.321 * u : -0.797 - 1.04 * u,
    turn: porter ? -0.687 - 0.22 * u : 1.09 + 0.945 * u,
  };
}
// Seven barrels share the 63 intervals of the looping pose strip.
export function rotaryFrame(turn: { start: number; interval: number; index: number } | undefined, now: number) {
  if (!turn) return 0;
  return 9 * (turn.index + Math.max(0, Math.min(1, (now - turn.start) / turn.interval)));
}

export function servicePose(phase: number, porter: boolean, walking = false, rotary = false) {
  if (rotary) return {
    side: porter ? 1.04 : -1.04,
    along: porter ? .15 : .31,
    turn: walking ? 0 : porter ? -Math.PI / 2 : Math.PI / 2,
    frame: walking ? 0 : phase,
  };
  const frame = walking ? 0 : Math.max(0, Math.min(63, phase - (porter ? 2 : 0)));
  const pos = path(frame, porter);
  return { ...pos, turn: walking ? 0 : pos.turn, frame };
}

// Convert the stationary boot from stage coordinates back into the moving rig.
// Only evaluated while baking the animation texture.
export function boot(t: number, porter: boolean, side: number) {
  const first = porter ? 5 : 7,
    last = porter ? 21 : 23,
    back = porter ? 38 : 43,
    end = porter ? 54 : 59;
  const returning = t >= back;
  const a = returning ? back : first,
    b = returning ? end : last;
  const width = (b - a) / 4;
  const lead = side < 0 !== returning;
  const start = a + (lead ? 0 : 1) * width;
  const second = t >= start + 2 * width;
  const s = start + (second ? 2 * width : 0);
  const u = smooth(s, s + width, t);
  const lift = Math.sin(Math.PI * u);
  const anchor = (at: number) => {
    const p = path(at, porter);
    const x = side * (0.142 + 0.059 * progress(at, porter)),
      z = -side * (0.016 + 0.156 * progress(at, porter));
    return v(
      p.side + Math.cos(p.turn) * x - Math.sin(p.turn) * z,
      0,
      p.along + Math.sin(p.turn) * x + Math.cos(p.turn) * z,
    );
  };
  const from = second ? start + 1.5 * width : a;
  const to = second ? b : start + 1.5 * width;
  const w = anchor(from).lerp(anchor(to), u),
    p = path(t, porter);
  const x = w.x - p.side,
    z = w.z - p.along;
  return v(
    Math.cos(p.turn) * x + Math.sin(p.turn) * z,
    0.096 + 0.114 * lift,
    -Math.sin(p.turn) * x + Math.cos(p.turn) * z,
  );
}
