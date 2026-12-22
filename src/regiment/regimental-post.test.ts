import { expect, it } from 'vitest';
import { allFields, paris, russianStart } from './career';
import { roadBook } from './road';
import { continental, legacy } from './itinerary';
import { letter, post, readings } from './regimental-post';

it('files a historical overview at each historical stop and both endings, across calendars', () => {
  expect(Object.keys(post)).toHaveLength(allFields.length);
  expect(Object.keys(readings)).toEqual(Object.keys(post));
  const letters = new Set<string>();
  for (const field of allFields) {
    const row = post[field.id];
    expect(row, field.name).toHaveLength(5);
    expect(row.slice(1).join(' ').split(/\s+/).length, field.name).toBeGreaterThanOrEqual(100);
    const sources = readings[field.id];
    expect(sources.length, field.name).toBeGreaterThan(0);
    for (const [label, url] of sources) {
      expect(label.trim()).toBeTruthy();
      expect(new URL(url).protocol).toBe('https:');
    }
    for (const column of [0, 1]) expect(new Set(sources.map((s) => s[column])).size).toBe(sources.length);
    expect(row.join(' ')).not.toMatch(/(?<!\p{L})(we|our|ours|us|my|me)(?!\p{L})/iu);
    expect(letter(field.id)).toContain('Historical context');
    expect(row.every((p) => !!p.trim())).toBe(true);
    for (const folded of [true, false]) {
      const html = letter(field.id, folded);
      expect(html.match(/<p>/g)).toHaveLength(row.length - 1);
      expect(html).toContain(field.id === paris.id ? 'Alternate ending' : 'What followed');
      expect(html.includes('post-expand')).toBe(!folded);
      expect(html.match(/rel="noopener noreferrer"/g)).toHaveLength(sources.length);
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
