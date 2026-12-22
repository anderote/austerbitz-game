import type { MarchStage } from './road';
import type { District } from './district';

// Put the first decision above the companies. Leave the bottom quarter
// of the view clear for the roster. North remains in front of the column.
type Frame = [x: number, z: number, span: number, yaw: number, pitch: number];
const openings: Partial<Record<string, Frame>> = {
  Marsaxlokk: [40,-34,205,.33,.655],
  'Alexandria landing': [-28,-35,197,-.23,.598],
  Aboukir: [-4,-42,215,.22,.62],
  'Shubra Khit': [-38,-63,191,-.16,.64],
  Smolensk: [-5, -31, 188, 0.067, 0.515],
  Dorogobuzh: [-14, -35, 192, -0.305, 0.56],
  Vyazma: [-3, -29, 171, 0.21, 0.621],
  Borodino: [-6, -38, 219, -0.105, 0.57],
  Mozhaisk: [-5, -28, 162, 0.188, 0.637],
  Moscow: [2, -35, 184, 0.303, 0.655],
  Maloyaroslavets: [-14, -29, 151, -0.364, 0.618],
  Medyn: [3, -45, 180, -0.16, 0.511],
  Yelnya: [-12, -39, 187, 0.068, 0.561],
  Krasny: [-24, -34, 189, 0.224, 0.612],
  Orsha: [0, -24, 169, -0.167, 0.65],
  Berezina: [0, -20, 144, 0.274, 0.486],
  Austerlitz: [28, -55, 243, -0.188, 0.54],
  'Den Helder': [8, -53, 222, -0.183, 0.515],
  'Waal ice': [-4,-50,215,0.159,0.59],
  Nijmegen: [1,-41,172,-0.2,0.626],
  Lodi: [0, -30, 154, -0.264, 0.598],
  Zaragoza: [4, -31, 173, 0.274, 0.739],
  Waterloo: [-2, -36, 211, 0.162, 0.538],
  'Great St Bernard': [2, -38, 151, -0.24, 0.493],
  Eylau: [-9, -28, 151, -0.163, 0.578],
  Valletta: [-17, -25, 173, 0.197, 0.553],
  Capua: [-5, -24, 131, -0.316, 0.53],
  'The Pyramids': [3, -53, 302, -0.366, 0.47],
  'Mount Tabor': [0, -60, 257, -0.06, 0.557],
  'El Arish': [0, -41, 234, 0.18, 0.666],
  Acre:[-12,-108,217,.087,.667],
  'Alexandria evacuation':[-11,-54,191,-.18,.72],
  Valmy: [-2, -29, 161, 0.252, 0.516],
};
export function opening(stage: MarchStage, district: District, aspect: number) {
  const { formation, pass, urban, hand } = district;
  const narrow = pass || formation === 'column';
  const fan = formation === 'wings';
  const xLead = formation === 'left' ? -16 : formation === 'right' ? 16 : 0;
  const [x, z, span, yaw, pitch] = openings[stage.name] ?? [
    xLead,
    urban ? -28 : narrow ? -38 : fan ? -34 : -27,
    urban ? 159 : narrow ? 151 : fan ? 204 : 179,
    hand * (urban ? 0.26 : pass ? 0.145 : narrow ? 0.079 : fan ? 0.126 : 0.196),
    urban ? 0.72 : pass ? 0.636 : narrow ? 0.563 : fan ? 0.548 : 0.602,
  ];
  const scale =
    aspect < 0.8
      ? Math.max(0.46, aspect * 0.713)
      : aspect < 1.5
        ? 0.5 + aspect / 3
        : Math.min(1.55, aspect / 1.55);
  return {
    x: aspect < 0.8 ? x * 0.65 : x,
    z: aspect < 1 ? z + 4 : z,
    span: span * scale,
    yaw,
    pitch: aspect < 0.8 ? Math.max(0.655, pitch) : pitch,
  };
}
