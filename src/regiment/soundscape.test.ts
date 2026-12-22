import { expect, it } from 'vitest';
import { foleyRate, lengths, renderFoley, type Foley } from './field-foley';
import { soundTakes } from './sound-takes';

it('renders original field sounds with finite samples and headroom', () => {
  for (const key of Object.keys(lengths) as Foley[]) {
    const data = renderFoley(key);
    expect(data.length).toEqual(Math.round(foleyRate * lengths[key]));
    let peak = 0;
    for (const v of data) peak = Math.max(peak, Math.abs(v));
    expect(peak, key).toBeCloseTo(0.82, 3);
  }
});
it('orders the bank so guns are available before any extra takes', () => {
  const parts = [...soundTakes(true)];
  expect(parts[0].key).toBe('report');
  expect(parts.findIndex((v) => v.index > 0)).toBe(8 + Object.keys(lengths).length);
  expect(parts.filter((v) => v.rate === 32000)).toHaveLength(28);
  expect(parts.filter((v) => v.rate === foleyRate)).toHaveLength(13);
  expect(new Set(parts.map((v) => v.key + v.index)).size).toEqual(parts.length);
});
