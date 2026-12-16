import { expect, it } from 'vitest';
import { allFields, paris, russianStart } from './career';
import { roadBook } from './road';
import { continental, legacy } from './itinerary';
import { letter, post } from './regimental-post';

it('files two original paragraphs at each historical stop and both endings, across calendars', () => {
  expect(Object.keys(post)).toHaveLength(allFields.length);
  const letters = new Set<string>();
  for (const field of allFields) {
    const row = post[field.id];
    expect(row).toHaveLength(3);
    expect(row.every((p) => !!p.trim())).toBe(true);
    expect(letter(field.id).match(/<p>/g)).toHaveLength(2);
    letters.add(row[2]);
  }
  expect(letters.size).toBe(allFields.length);
  for (const book of [legacy, continental]) {
    for (const f of book.fields) expect(allFields[f.mapId].name).toBe(f.name);
    const milan = book.fields.find((f) => f.name === 'Milan gates')!;
    expect(letter(milan.mapId)).toContain('Milan');
  }
  roadBook.forEach((f, i) => expect(allFields[russianStart + i].name).toBe(f.name));
  expect(letter(paris.id)).toContain('In this telling');
  expect(letter(143)).not.toBe(letter(paris.id));
});
