import { practiceFields } from './engagements';
import { continental } from './itinerary';

// The book and the hash router share addresses. Keep the existing short
// addresses (including #battle-depot) when the full names are longer.
export function foldTitle(title: string) {
  return title
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export const practiceRoll = continental.fields.map((field) => {
  const known = practiceFields.find(([, name]) => name === field.name);
  const slug =
    known?.[0] ?? (field.name === 'Burgos' ? 'burgos-town' : foldTitle(field.name).replaceAll(' ', '-'));
  const mark = known?.[2] ?? (slug === 'berezina' ? 'cart' : field.type === 'City' ? 'fort' : 'flag');
  return { field, mark, slug, hash: '#battle-' + slug };
});
export const practicePage = new Map(practiceRoll.map((p) => [p.hash, p]));
