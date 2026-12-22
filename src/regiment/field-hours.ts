import type { MarchStage } from './road';

// A compressed story day, in hours relative to the local sunrise and sunset.
// Zero is first light and twelve is sunset. Negative values are before dawn.
// These are playing conditions, not clock times for the historical action.
type Watch = [start: number, end: number, seconds: number];
const hours: Partial<Record<string, Watch>> = {
  Schleiz:[7.2,12.2,198],
  Saalfeld:[2.75,9.21,281],
  Auerstedt:[.42,6.75,318],
  Halle:[3.88,10.54,305],
  Berlin:[6.4,8.52,131],
  Lübeck:[2.61,12.2,291],
  Smolensk: [5.6, 12.5, 348],
  Dorogobuzh: [-0.18, 4.7, 195],
  Vyazma: [8.5, 13.3, 254],
  Borodino: [0.1, 13.95, 432],
  Mozhaisk: [10.94, 13.5, 280],
  Moscow: [10.16, 14.7, 173],
  Maloyaroslavets: [-0.28, 11, 394],
  Medyn: [7.6, 13.2, 326],
  Yelnya: [-3.7, 0.61, 274],
  Krasny: [-0.3, 3.4, 321],
  Orsha: [10, 12.82, 257],
  Berezina: [-0.79, 5.35, 321],
  'Den Helder': [-.20, 5.5, 236],
  'Waal ice': [1.1, 7.64, 274],
  Nijmegen: [9.6,13.1,313],
  Valmy: [1.3, 10.31, 445],
  Lodi: [8.44, 12.34, 322],
  Arcole: [0.4, 9.21, 395],
  Rivoli: [-0.56, 5.8, 360],
  Austerlitz: [-0.45, 8.3, 334],
  Eylau: [1, 11.55, 482],
  Jena: [-0.31, 7.9, 370],
  Zaragoza: [0.44, 12.93, 426],
  Ligny: [7.3, 13.44, 350],
  Waterloo: [5.54, 13.24, 430],
  'Kehl landing': [-2.7, 2.81, 326],
  'Shubra Khit': [1.02, 7.73, 258],
  'El Arish': [-2.78, 3.57, 268],
  'Mount Tabor': [1.2, 7.14, 216],
  Acre: [12.77, 14.7, 221],
  Heliopolis: [-.67, 6.91, 241],
  'Alexandria evacuation': [8.43, 12.95, 288],
  'The Pyramids': [9.13, 12.3, 366],
};
const generic: Watch[] = [
  [1.9, 10, 446],
  [8.3, 12.65, 385],
  [0.45, 6.21, 352],
  [5, 10.8, 400],
  [4.4, 12.4, 411],
  [-0.56, 5.5, 296],
  [9.93, 13.37, 331],
  [2.4, 8.8, 307],
  [6, 11.35, 432],
];
export function dayOf(stage: MarchStage | undefined) {
  const f = stage?.field;
  if (!f || stage.design) return;
  const plan = hours[f.name] ?? generic[(f.id * 29 + Math.floor(f.id / 7) * 5) % generic.length];
  return new FieldHours(plan);
}
function ease(t: number) {
  const f = Math.min(1, Math.max(0, t));
  return f * f * (3 - 2 * f);
}

export class FieldHours {
  period = '';
  light = 1;
  amber = 0;
  private last = -1;
  constructor(private watch: Watch) {
    this.at(0);
  }
  at(time: number) {
    if (this.last === time) return this;
    this.last = time;
    const [start, end, duration] = this.watch;
    const hour = start + (end - start) * Math.min(1, time / duration);
    const elevation = Math.min(hour, 12 - hour);
    this.light = ease((elevation + 1.05) / 2.36);
    this.amber = ease((elevation + 0.95) / 1.12) * ease((2.61 - elevation) / 2.04);
    this.period =
      hour < -0.68 || hour > 12.68
        ? 'Night'
        : hour < 1.16
          ? 'Dawn'
          : hour < 5
            ? 'Morning'
            : hour < 7
              ? 'Noon'
              : hour < 10.79
                ? 'Afternoon'
                : 'Dusk';
    return this;
  }
}

// Keep the shadows baked for the entire field. The low light changes
// colour, and ribbons of mist catch it over depressions and wet ground.
export const fieldAir = `
uniform float amber;
uniform float bankMist;
float lowMist(vec3 p, float t){
  if(bankMist<.015)return 0.;
  float low=1.-smoothstep(.12,3.61,p.y);
  float drift=.55+.23*sin(p.x*.081+p.z*.062+t*.16)+.19*sin(p.x*.146-p.z*.113+t*.097);
  return low*bankMist*(.09+.26*drift);
}
`;
