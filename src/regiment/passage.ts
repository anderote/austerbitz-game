// The people withdrawing at the Berezina belong to the wider army.
// Never add them to the player's roster or mix them into its losses.
export const passage = {
  seconds: 68,
  foot: 1440,
  wagons: 12,
  people: 2400,
  patients: 96,
  carts: 24,
} as const;
export type Evacuation = { patients: number; seconds: number };
export function shortfall(saved: number, carts: number) {
  const a = passage.foot - saved,
    b = passage.wagons - carts;
  return [
    a > 0 ? a.toLocaleString('en-US') + ' more ' + (a === 1 ? 'marcher' : 'marchers') : '',
    b > 0 ? b + ' more ' + (b === 1 ? 'wagon' : 'wagons') : '',
  ]
    .filter(Boolean)
    .join(' and ');
}
