// Living regiments still pursue the French after Borodino. Fractions are
// applied to the historic wave budget, including companies diverted onto
// flank roads. The rest of the wave consists of the dead. No bonus bodies.
type Contact = {
  living?: number[];
  // Fraction of a normal wave sent to this part of the battlefield.
  strength?: number[];
  guns?: number[];
  mounted?: number[];
};
const forces: Record<string, Contact> = {
  // The relieving forces enter on short roads as soon as the suburbs and
  // gate fall. The third column still outnumbers a typical assault group.
  Smolensk: { strength: [0.54, 0.42, 0.51], guns: [2, 2, 0] },
  Dorogobuzh: { strength: [0.58, 0.72, 0.84], mounted: [1, 2] },
  Vyazma: { strength: [0.58, 0.78, 0.91], guns: [0, 2] },
  Borodino: { mounted: [2, 1], guns: [4, 2] },
  Mozhaisk: { strength: [0.58, 0.72, 0.75] },
  Moscow: { strength: [0.35, 0.52, 0.68] },
  Maloyaroslavets: { living: [0.72, 0.54, 0.36, 0.26], strength: [0.66, 0.74, 0.86], guns: [2, 2, 0, 2] },
  Medyn: { living: [0.78, 0.56, 0.23], strength: [0.48, 0.62, 0.72], mounted: [3, 2, 1] },
  Yelnya: { living: [0.4, 0.19], strength: [0.2, 0.38, 0.49] },
  Krasny: { living: [0.4, 0.43, 0.17, 0.12], strength: [0.55, 0.68, 0.76], mounted: [2, 1], guns: [2, 2] },
  Orsha: { living: [0.16, 0.12], strength: [0.45, 0.52, 0.64], mounted: [1, 1] },
  Berezina: { living: [0.21, 0.18, 0.12, 0.05], strength: [0.29, 0.33, 0.61, 0.76], guns: [2, 0, 2] },
};

export const expeditionForce = (name: string): Contact | undefined => forces[name];
export const mountedScreen = (name: string, wave: number) => forces[name]?.mounted?.[wave - 1] ?? 0;
