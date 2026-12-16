// A read-only design study. Generate from real game functions, without a player save.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tsImport } from 'tsx/esm/api';
import { build } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../../dist/regiment-preview');
const game = (key) => tsImport('../../src/regiment/' + key + '.ts', import.meta.url);
const { branches, startingPoints } = await game('studies');
const { specialists, prices, links } = await game('attaches');
const { lettering } = await game('lettering');
const { pictogram } = await game('pictograms');
const { schools } = await game('traditions');
const { newExpedition } = await game('regiment');
const { allFields } = await game('career');
const { carePlan, carrying, convoyReturn, issuePlan, reservesAtCamp, improvements,campLimit,projectPower } = await game('baggage');
const { treatmentLeft } = await game('column');
const { reserveBonus } = await game('spoils');
const { continental } = await game('itinerary');
const icons = Object.fromEntries(
  'shako quill tree hill ice village mill wall ruin stone sand flag hammer tent people wagon horse fort gear lock medic star book coin cart award shield drum skull returned fallen horn scout chest dispatch'
    .split(' ')
    .map((k) => [k, pictogram(k)]),
);
const scenes = ['Valmy', 'Lodi', 'Rivoli', 'Waterloo', 'Borodino', 'Berezina'].map((s) =>
  allFields.find((f) => f.name.includes(s)),
);
assert(scenes.every(Boolean), 'Unknown postcard');
const bundle = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: resolve(here, '../../src/regiment/postcard.ts'), name: 'landscapes', formats: ['iife'] },
  },
});
const art = [bundle]
  .flat()
  .flatMap((b) => b.output)
  .find((f) => f.type === 'chunk').code;

// Counterfactuals hold the rest of the army fixed. Each bit switches exactly
// one input to the corresponding game calculation, irrespective of prerequisites.
const values = (bits, read) =>
  Array.from({ length: 2 ** bits }, (_, i) => read((k) => Number((i & (1 << k)) !== 0)));
const c = newExpedition(1792, 'regular', true, 'europe');
const b = c.baggage;
const care = values(6, (has) => {
  b.rank.beds = has(0);
  b.rank.bearers = has(1);
  b.rank.surgeons = has(2);
  b.research = { points: 0, learned: has(3) ? ['nursing'] : [] };
  c.tech.lodging = has(4);
  b.rank.recovery = has(5);
  const r = carePlan(c);
  return [r.beds, r.bearers, r.seconds, r.discharge];
});
const economy = values(6, (has) => {
  b.rank.wagons = has(0);
  b.rank.market = has(1);
  b.rank.kitchen = has(2);
  b.research = { points: 0, learned: has(3) ? ['ledger'] : [] };
  c.tech.markets = has(4);
  b.condition.wagons = 100 * (1 - has(5));
  const issued = issuePlan(c).issued;
  const gross = convoyReturn(c);
  return [carrying(c), issued, gross, Math.min(gross, carrying(c) - (b.supplies - issued))];
});
const march = newExpedition(1792, 'regular', true, 'europe');
const draft = values(4, (has) => {
  march.night = has(0) ? continental.fields.findIndex((f) => f.chapter === 'russia') + 1 : 1;
  march.baggage.rank.reserve = has(1);
  march.baggage.rank.beds = has(2);
  march.baggage.condition.billets = 100 * (1 - has(3));
  return [reservesAtCamp(march), treatmentLeft(march)];
});
assert.equal(draft[1][0], 0);
assert.equal(draft[3][1] - draft[1][1], 5);
const studyCost = branches.reduce((sum, b) => sum + b.nodes.reduce((a, t) => a + t.cost, 0), 0);
const data = {
  college:Array.from({length:campLimit+1},(_,i)=>projectPower('academy',i)),
  stops: continental.chapters.map((ch) => ch.fields[0].id + 1),
  icons,
  branches,
  specialists,
  prices,
  links,
  startingPoints,
  studyCost,
  scenes,
  care,
  economy,
  draft,
  traditions: schools.reduce((n, s) => n + s.nodes.length, 0),
  projects: Object.keys(improvements).length,
  training: Array.from({ length: 19 }, (_, i) => reserveBonus(i)),
  fields: continental.fields.length,
  chapters: continental.chapters.length,
};
console.log({
  postcards: scenes.map((s) => s.name),
  care: care[0],
  economy: economy[0],
  draft: draft.slice(0, 4),
  fields: data.fields,
  chapters: data.chapters,
  studyCost,
});
const read = (key) => readFile(resolve(here, key), 'utf8');
const css = await read('style.css'),
  pages = (await read('council.js')) + '\n' + (await read('pages.js'));
const html = (await read('index.html'))
  .replace('/* style */', () => lettering + css)
  .replace('/* data */', () => 'const game=' + JSON.stringify(data).replaceAll('<', '\\u003c') + ';')
  .replace('/* scenes */', () => art.replace(/<\/script/gi, '<\\/script'))
  .replace('/* pages */', () => pages);
await mkdir(out, { recursive: true });
await writeFile(resolve(out, 'research.html'), html);
