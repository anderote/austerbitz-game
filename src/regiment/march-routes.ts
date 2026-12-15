// Only these dispatches have a second, initially unconfirmed, front.
// Both candidate hamlets are on the map even when one is unoccupied.
export type MarchPoint = { name: string; x: number; z: number };
export type MarchRoute = {
  approach: number;
  // Side roads run from the near bank towards the two possible fronts.
  tracks: [[number, number][], [number, number][]];
  junction: MarchPoint;
  first: MarchPoint;
  lookout: MarchPoint;
  alternatives: [MarchPoint, MarchPoint];
  woods: [number, number, number, number][];
  walls: [number, number, number][];
  advice: string;
};
const post = (name: string, x: number, z: number) => ({ name, x, z });
export const marches: Partial<Record<string, MarchRoute>> = {
  Emmendingen: {
    approach: 32,
    tracks: [
      [
        [-18, -12],
        [-43, -40],
        [-44, -64],
        [-65, -99],
        [-70, -134],
      ],
      [
        [16, -12],
        [54, -37],
        [81, -64],
        [84, -85],
        [48, -120],
        [45, -166],
      ],
    ],
    junction: post('Forest fork', 45, -120),
    first: post('Woodcutters’ green', -70, -134),
    lookout: post('Forester’s rise', -3, -63),
    alternatives: [post('Abbey meadow', 84, -85), post('Upper mill', 45, -166)],
    woods: [
      [-62, -64, 12, 24],
      [-36, -87, 11, 20],
      [6, -121, 14, 27],
      [34, -82, 10, 15],
      [114, -151, 19, 16],
      [-119, -74, 14, 25],
    ],
    walls: [
      [-84, -100, 13],
      [57, -54, 13],
    ],
    advice: 'The west track skirts the forest. The direct path through the trees is slow.',
  },
  'Second Zürich': {
    approach: -14,
    tracks: [
      [
        [-35, -32],
        [-69, -57],
        [-92, -79],
        [-63, -110],
        [-53, -137],
      ],
      [
        [28, -32],
        [66, -49],
        [102, -64],
        [99, -79],
        [80, -106],
      ],
    ],
    junction: post('Vineyard fork', -34, -91),
    first: post('Ferry meadow', 80, -106),
    lookout: post('Signal hill', -6, -49),
    alternatives: [post('Toll house', -92, -79), post('Vineyard lane', -53, -137)],
    woods: [
      [48, -73, 10, 16],
      [-51, -65, 9, 11],
      [4, -99, 16, 10],
    ],
    walls: [
      [82, -64, 16],
      [117, -64, 10],
      [-84, -111, 12],
    ],
    advice: 'Cross by the east bridge for the meadow or the middle bridge for the lookout.',
  },
  Auerstedt: {
    approach: -43,
    tracks: [
      [
        [-16, -12],
        [-47, -35],
        [-84, -54],
        [-95, -83],
        [-77, -119],
        [-60, -154],
      ],
      [
        [18, -12],
        [69, -43],
        [107, -66],
        [113, -128],
      ],
    ],
    junction: post('Western fork', -44, -103),
    first: post('Hassenhausen', 113, -128),
    lookout: post('Church hill', 5, -64),
    alternatives: [post('Western farms', -95, -83), post('The north road', -60, -154)],
    woods: [
      [42, -81, 11, 22],
      [-16, -104, 11, 13],
      [166, -50, 16, 14],
      [-131, -135, 14, 19],
    ],
    walls: [
      [80, -66, 19],
      [127, -66, 13],
      [-59, -54, 17],
      [-23, -135, 12],
    ],
    advice: 'The farm wall opens east of the wood. Send scouts up the centre to find the reserve.',
  },
  Talavera: {
    approach: 51,
    tracks: [
      [
        [-18, -12],
        [-48, -62],
        [-56, -89],
        [-68, -111],
        [-109, -143],
      ],
      [
        [18, -12],
        [86, -52],
        [104, -78],
        [76, -129],
        [76, -167],
      ],
    ],
    junction: post('Pasture gate', 39, -106),
    first: post('Olive court', -109, -143),
    lookout: post('Shepherd’s knoll', -15, -71),
    alternatives: [post('Chapel square', 104, -78), post('High pasture', 76, -167)],
    woods: [
      [-85, -78, 25, 11],
      [64, -75, 10, 15],
      [6, -154, 23, 15],
      [-150, -97, 12, 17],
    ],
    walls: [
      [-42, -111, 19],
      [-90, -111, 15],
      [52, -129, 17],
      [106, -129, 24],
    ],
    advice: 'Go around the olive grove or use the gap between the two pasture walls.',
  },
};
