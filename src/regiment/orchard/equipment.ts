import type { Carve } from './carve';
import { Joint } from './joints';

// One shared silhouette per LOD. All kit changes are local to the figure, so
// differently dressed companies still share the same instanced draw call.
// The origin of the prop is the animated palm, its long axis is local +Y.
export function longarm(s: Carve, lod: 'near' | 'middle' | 'far' = 'near') {
  const layer = (slot: number) => {
    s.tag = Joint.Prop + 32 * slot;
  };
  const wood = 0x894429,
    metal = 0x3f4651,
    shine = 0xdce1e6,
    gold = 0xe5ad59;
  layer(22);
  if (lod === 'far') {
    s.box(0, 0.315, 0, 0.078, 1.49, 0.08, 0x502d1b);
    return;
  }
  if (lod === 'middle') {
    s.box(0, -0.249, 0.032, 0.074, 0.378, 0.111, wood);
    s.box(0, 0.423, 0.018, 0.067, 1.085, 0.054, wood);
    layer(23);
    s.box(0, 0.515, -0.032, 0.051, 1.112, 0.05, metal);
    s.box(0, 0.538, -0.061, 0.039, 1.021, 0.008, shine);
    layer(28);
    for (const y of [0.116, 0.853]) s.box(0, y, 0, 0.071, 0.056, 0.123, gold);
    layer(10);
    s.box(0.055, 1.211, -0.028, 0.036, 0.401, 0.035, shine);
    return;
  }
  // A carved amber profile and contrasting toe stay readable through a
  // turn at normal battle zoom. Slim highlights are geometric on both sides.
  s.profile(
    wood,
    [
      [-0.442, 0.039, 0.071, 0.063],
      [-0.279, 0.038, 0.063, 0.049],
      [-0.208, 0.034, 0.049, 0.026],
      [-0.133, 0.032, 0.033, 0.026],
      [-0.073, 0.029, 0.032, 0.008],
      [0.047, 0.036, 0.041, 0.003],
      [0.207, 0.032, 0.028, 0.013],
      [0.744, 0.029, 0.023, 0.012],
      [0.956, 0.024, 0.021, 0.011],
    ],
    6,
  );
  layer(26);
  s.profile(
    0x582d1a,
    [
      [-0.429, 0.021, 0.067, 0.073],
      [-0.219, 0.023, 0.049, 0.029],
      [-0.134, 0.019, 0.026, 0.025],
    ],
    5,
  );
  layer(23);
  s.rod([0, -0.094, -0.031], [0, 1.072, -0.031], 0.031, 0.022, metal, 8);
  s.rod([0, 1.048, -0.031], [0, 1.074, -0.031], 0.026, 0.026, 0x777f8a, 7);
  s.rod([0, 1.073, -0.031], [0, 1.076, -0.031], 0.017, 0.017, 0x191822, 7);
  for (const sign of [-1, 1]) {
    s.box(0.016 * sign, 0.512, -0.05, 0.014, 1.043, 0.011, 0xabb4c1);
    layer(26);
    s.box(0.025 * sign, 0.514, 0.019, 0.006, 0.691, 0.012, 0xe2924f);
    layer(23);
  }
  layer(28);
  s.profile(
    0xc29055,
    [
      [-0.453, 0.041, 0.074, 0.063],
      [-0.426, 0.041, 0.074, 0.063],
    ],
    6,
  );
  for (const y of [0.102, 0.423, 0.705, 0.94]) {
    s.profile(
      0xd3b385,
      [
        [y - 0.016, 0.038, 0.054, -0.01],
        [y + 0.016, 0.038, 0.054, -0.01],
      ],
      6,
      false,
    );
  }
  s.box(-0.038, -0.001, -0.009, 0.023, 0.189, 0.051, 0xbd8844);
  for (const y of [-0.063, 0.071]) s.box(-0.051, y, -0.008, 0.011, 0.017, 0.018, 0xffedb7);
  for (const end of [-0.097, 0.003]) s.box(0, end, 0.045, 0.017, 0.017, 0.057, gold);
  s.box(0, -0.048, 0.074, 0.017, 0.111, 0.016, gold);
  layer(29);
  s.rod([-0.042, -0.047, -0.02], [-0.039, -0.086, -0.102], 0.014, 0.011, metal, 5);
  s.box(-0.039, -0.065, -0.098, 0.037, 0.062, 0.035, 0xaba293, 0.32);
  // The two tone shoulder strap has an open arc and a bright buckle.
  layer(27);
  s.rod([0.013, -0.274, 0.099], [0.018, 0.208, 0.114], 0.012, 0.014, 0x87512f, 4, 1.5);
  s.rod([0.018, 0.208, 0.114], [0.011, 0.7, 0.027], 0.014, 0.012, 0x865236, 4, 1.5);
  layer(16);
  s.box(0.016, 0.047, 0.108, 0.046, 0.055, 0.035, gold);
  s.box(0, -0.35, 0.064, 0.08, 0.027, 0.136, gold);
  layer(17);
  s.box(0, 0.208, -0.068, 0.046, 0.107, 0.031, metal);
  layer(18);
  s.profile(
    0x919cac,
    [
      [0.004, 0.04, 0.065, -0.017],
      [0.159, 0.039, 0.06, -0.017],
    ],
    7,
  );
  s.rod([-0.03, 0.073, -0.016], [-0.104, 0.055, 0.009], 0.013, 0.016, metal, 5);
  s.box(-0.104, 0.055, 0.009, 0.039, 0.037, 0.037, shine);
  layer(19);
  s.box(0, 0.142, 0.053, 0.067, 0.14, 0.109, 0x393a44);
  s.box(0, 0.142, 0.107, 0.069, 0.146, 0.016, 0x848994);
  layer(10);
  s.rod([0, 1.023, -0.034], [0.063, 1.04, -0.029], 0.019, 0.024, metal, 5);
  s.rod([0.063, 1.038, -0.029], [0.063, 1.444, -0.029], 0.023, 0, shine, 5);
  s.tag = Joint.Accessory;
  s.rod([0, -0.42, 0], [0, 0.285, 0], 0.009, 0.012, 0xc4bebe, 5);
  s.box(0, 0.278, 0, 0.037, 0.046, 0.032, gold);
}

// Local effect sockets read by both the game and the gallery.
export const steelEnd = 1.075;
export const silhouetteScale = (grade: number) =>
  grade === 5 ? 0.81 : grade === 4 ? 0.881 : grade === 3 ? 0.956 : 1;
