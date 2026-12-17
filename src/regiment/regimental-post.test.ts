import { expect, it } from 'vitest';
import { allFields, paris, russianStart } from './career';
import { roadBook } from './road';
import { continental, legacy } from './itinerary';
import { letter, post } from './regimental-post';

it('files a historical overview at each historical stop and both endings, across calendars', () => {
  expect(Object.keys(post)).toHaveLength(allFields.length);
  const letters = new Set<string>();
  for (const field of allFields) {
    const row = post[field.id];
    expect(row.length, field.name).toBeGreaterThanOrEqual(3);
    expect(row.join(' ')).not.toMatch(/\b(we|our|ours|us|my|me)\b/i);
    expect(letter(field.id)).toContain('Historical context');
    expect(row.every((p) => !!p.trim())).toBe(true);
    for (const folded of [true, false]) {
      expect(letter(field.id, folded).match(/<p>/g)).toHaveLength(row.length - 1);
    }
    letters.add(row.slice(1).join(' '));
  }
  expect(letters.size).toBe(allFields.length);
  for (const book of [legacy, continental]) {
    for (const f of book.fields) expect(allFields[f.mapId].name).toBe(f.name);
    const milan = book.fields.find((f) => f.name === 'Milan gates')!;
    expect(letter(milan.mapId)).toContain('Milan');
  }
  roadBook.forEach((f, i) => expect(allFields[russianStart + i].name).toBe(f.name));
  expect(letter(paris.id)).toContain('Alternate ending');
  expect(letter(143)).not.toBe(letter(paris.id));
});
