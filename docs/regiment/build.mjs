// Run with node docs/regiment/build.mjs. No network or running game required.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { build } from 'vite';
import { tsImport } from 'tsx/esm/api';
const game = (module) => tsImport('../../src/regiment/' + module + '.ts', import.meta.url);
const { engagements } = await game('engagements');
const { practiceRoll } = await game('practice-roll');
const { historicalOrders, canLeaveOnOrders } = await game('orders-book');
const { describeOrder } = await game('field-orders');
const { grandBook } = await game('road');
const { charters, winterAt } = await game('column');
const { request, reward, instructions } = await game('objectives');
const { newMarch } = await game('regiment');
const { localOffices, services } = await game('commissions');
const { campaignPrint } = await game('russian-print');
const { continental, itinerary } = await game('itinerary');
// Assignment availability depends on the actual size of a campaign army.
const grand = { ...newMarch(1792, 'regular', true, 'europe'), night: continental.grandLength };
// The alternate finale is a different terrain and set of orders for day
// 180. Keep the regular itinerary number on either version of the plan.
const victory = { ...grand, history: { [grand.night - 2]: { won: true } } };
const paris = structuredClone(itinerary(victory).fields.at(-1));
assert(paris.name.includes('Tuileries'));
const here = dirname(fileURLToPath(import.meta.url)),
  read = (f) => readFileSync(join(here, f), 'utf8');
const chapters = structuredClone(continental.chapters);
const fields = chapters.flatMap((c) => c.fields),
  layouts = new Set();
for (const [i, chapter] of chapters.entries()) {
  assert.equal(chapter.index, i);
  assert.deepEqual(chapter.next, [chapters[i + 1]?.key ?? 'end']);
  assert(/^[a-z]+$/.test(chapter.key));
  const { name, note, draft } = charters[chapter.key];
  chapter.law = { name, note, draft, offices: localOffices[chapter.key].map((k) => services[k]) };
  delete chapter.carry;
  delete chapter.opening;
  const alternatives = chapter.key === 'belgium' ? [...chapter.fields, paris] : chapter.fields;
  for (const f of alternatives) {
    const index = f.index;
    const route = f === paris ? victory : grand;
    assert.equal(f.chapter, chapter.key);
    assert(f === paris ? index === 6 : f === chapter.fields[index]);
    if (f !== paris) assert.equal(fields[f.id], f);
    assert(f.x >= -15 && f.x < 47 && f.y > 26 && f.y < 61 && f.w >= 160 && f.h >= 180);
    assert(f.name && f.date);
    const orders = historicalOrders[f.mapId];
    const dispatch = request(f.id + 1, route);
    assert(orders.path.length > 0 && dispatch.name && dispatch.text);
    if (orders.engagement) f.engagement = engagements[orders.engagement];
    f.extraction = canLeaveOnOrders(orders);
    if (f !== paris) {
      assert.equal(practiceRoll[f.id].field.name, f.name);
      f.practice = practiceRoll[f.id].slug;
    }
    f.orders = orders.path.map((order) => ({
      name: order.name,
      text: describeOrder(order),
      seconds: ['escort', 'cross'].includes(order.action) ? 0 : order.seconds,
      each: ['take', 'pull', 'supply'].includes(order.action),
      wave: order.wave,
    }));
    f.posts = orders.posts?.map(([, name]) => name);
    f.outpost = {
      name: dispatch.name,
      text: [dispatch.text, instructions(dispatch)].filter(Boolean).join(' '),
      kind: dispatch.kind,
      reward: reward(dispatch),
    };
    f.weather = grandBook[f.mapId].weather;
    f.temperature = winterAt(route, f.id + 1);
    delete f.mission;
    delete f.reward;
    assert(f.layout.length === 5 && f.layout.every((s) => /^[AHTX#.^im~+=cgsup-]{7}$/.test(s)));
    const pattern = f.layout.join('/');
    assert(!layouts.has(pattern));
    layouts.add(pattern);
  }
}
assert.equal(chapters.length, 24);
assert.equal(fields.length, 180);
// A complete simulated campaign, reduced to counts for each filed return.
// No save file, personal data or prior game installation is required.
const sample = JSON.parse(read('muster.json'));
const { traceHalts } = await game('march-history');
const playback = traceHalts(sample);
const history = sample.map(({ ready, survivors, battle: { ended, living, won }, next }, i) => {
  assert(won && ready <= survivors && ended <= living && living <= survivors);
  assert.equal(!!next, i + 1 < sample.length);
  if (next) {
    assert.equal(living - next.died - next.left, next.survivors);
    assert.equal(next.survivors, sample[i + 1].survivors);
    assert(next.ready <= next.survivors);
  }
  return { won, column: { ready, survivors, ended, living, next } };
});
for (const r of playback) assert.equal(r.living + r.fallen + r.deadOnRoad + r.missing, sample[0].survivors);
assert.equal(history.length, chapters.find((c) => c.key === 'russia').fields.length);
const plate = campaignPrint(
  {
    night: history.length + 1,
    route: { scores: {} },
    name: '9e Régiment de ligne',
    roster: [],
    history,
  },
  undefined,
  false,
);
const { lettering } = await game('lettering');
const { pictogram } = await game('pictograms');
// Bundle the game's actual field renderer together with this single local file.
const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: join(here, 'guide.js'), name: 'fieldPlans', formats: ['iife'] } },
});
const files = [result].flat().flatMap((bundle) => bundle.output);
const guide = files.find((f) => f.type === 'chunk').code;
const styles = files.find((f) => f.fileName.endsWith('.css')).source;
const html = read('page.html')
  .replace('/* type */', lettering)
  .replace(/<!-- icon-([a-z]+) -->/g, (_, mark) => {
    const art = pictogram(mark);
    assert(art, mark);
    return art;
  })
  .replace('<!-- engraving -->', () => plate)
  .replace('/* styles */', () => styles + '\n' + read('page.css'))
  .replace('<!-- emblem -->', () => read('../../public/regiment.svg'))
  .replace(
    '/* chart data */',
    () =>
      `const paris=${JSON.stringify(paris).replaceAll('<', '\\u003c')},playback=${JSON.stringify(playback).replaceAll('<', '\\u003c')},chapters=${JSON.stringify(chapters).replaceAll('<', '\\u003c')};`,
  )
  .replace('/* logic */', () =>
    [
      guide.replace(/<\/script/gi, '<\\/script'),
      'const {chart,tactical,marchTracks,signChapter,chapterPosts}=fieldPlans;',
      read('map.js'),
      read('page.js'),
    ].join('\n'),
  );
const out = resolve(here, '../../dist/regiment-preview');
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'atlas.html'), html);
console.log(
  chapters.length + ' campaigns / ' + fields.length + ' battles / 2 finales → ' + join(out, 'atlas.html'),
);
