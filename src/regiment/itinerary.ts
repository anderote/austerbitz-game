import { allChapters, chapters, grandLength, outbreak, paris } from './career';
import type { Campaign } from './regiment';

// A serial number in the muster book is separate from the stable map ID.
// Inserting a posting must never reassign an old victory to another field.
const europe =
  'north holland italy rhine malta egypt ireland ionian alps danube naples prussia poland portugal spain dalmatia austria lines castile russia saxony pyrenees france belgium'.split(
    ' ',
  );
type Chapter = (typeof chapters)[number];
function plan(source: Chapter[], solo = false) {
  let day = 0;
  const list = source.map((ch, i) => ({
    ...ch,
    index: i,
    next: [source[i + 1]?.key ?? 'end'],
    fields: ch.fields.map((f) => ({ ...f, id: day++, mapId: f.id })),
  }));
  const fields = list.flatMap((ch) => ch.fields);
  const first = fields.find((f) => f.chapter === 'russia');
  const rising = fields.find((f) => f.name === 'Borodino');
  const late = solo && fields[0].mapId >= outbreak && fields[0].mapId < grandLength;
  return {
    chapters: list,
    fields,
    grandLength: fields.length,
    solo,
    late,
    firstRussian: first ? first.id + 1 : Infinity,
    outbreak: rising ? rising.id + 1 : Infinity,
    dispatchAt: (n: number) => fields[(n - 1) % fields.length],
    theatre: (f: { chapter: string }) => list.find((ch) => ch.key === f.chapter)!,
  };
}
export const legacy = plan(chapters);
const route = europe.map((k) => allChapters.find((c) => c.key === k)!);
export const continental = plan(route);
const belgium = route[route.length - 1];
const restored = { ...belgium, fields: [...belgium.fields.slice(0, -1), paris] };
const imperial = plan([...route.slice(0, -1), restored]);
const returnToParis = plan([restored], true);
const postings = new Map(
  allChapters.filter((ch) => ch.key !== 'russia').map((ch) => [ch.key, plan([ch], true)]),
);
export function countryRoute(hash: string) {
  const key = hash.startsWith('#country-') ? hash.slice(9) : '';
  return postings.has(key) ? key : undefined;
}
export const isCountry = (key: unknown): key is string => typeof key === 'string' && postings.has(key);
// Only the signed campaign return determines the road out of Waterloo.
// A replay, practice battle or medal score can never change this ending.
export function waterlooDay(c: Campaign) {
  const key = c.route?.itinerary;
  return key === 'belgium' ? belgium.fields.length - 1 : key === 'europe' ? continental.grandLength - 1 : 0;
}
export function outcome(c: Campaign) {
  const day = waterlooDay(c);
  if (!day || day > c.night) return;
  const record = c.history?.[day - 1];
  if (record?.won) return 'empire';
  if (record?.won === false && day < c.night) return 'loire';
}
export function itinerary(c: Campaign) {
  const name = c.route?.itinerary;
  if (outcome(c) === 'empire') return name === 'europe' ? imperial : returnToParis;
  return name === 'europe' ? continental : name ? (postings.get(name) ?? legacy) : legacy;
}
export function campaignNumber(c: Campaign, index: number) {
  const book = itinerary(c);
  return book.solo ? continental.chapters.findIndex((ch) => ch.key === book.chapters[0].key) + 1 : index + 1;
}
