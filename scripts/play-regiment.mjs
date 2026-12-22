// Exercise the packaged game through real controls in a temporary browser profile.
// No local server, production site, or existing player saves are used.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { tsImport } from 'tsx/esm/api';
const { practiceRoll } = await tsImport('../src/regiment/practice-roll.ts', import.meta.url);

const native = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const executablePath = process.env.CHROME_PATH || (existsSync(native) ? native : undefined);
const browser = await chromium.launch({
  executablePath,
  args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : [],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('request', (request) => {
    if (/^https?:/.test(request.url())) errors.push('External request ' + request.url());
  });
  p.setDefaultTimeout(6000);
  const key = (key) => p.keyboard.press(key);
  const action = (name) => p.locator('[data-action="' + name + '"]:visible').last();
  const click = async (name) => {
    if (
      ['hospital', 'equipment', 'scout', 'traditions', 'staff', 'muster'].includes(name) &&
      !(await action(name).count())
    )
      await action('camp').click();
    await action(name).click();
  };
  const drag = async (x, y, u, v, button = 'left') => {
    await p.mouse.move(x, y);
    await p.mouse.down({ button });
    await p.mouse.move(u, v, { steps: 9 });
    await p.mouse.up({ button });
  };
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('austerblitz.regiment.1.campaign')));
  const snap = async (label) => {
    if (process.env.REGIMENT_SHOTS)
      await p.screenshot({ path: process.env.REGIMENT_SHOTS + '/' + label + '.png' });
  };
  const boot = async () => {
    await p.waitForSelector('#boot', { state: 'detached', timeout: 20000 });
    await p.waitForSelector('#cards .unit', { state: 'attached' });
    await p.waitForSelector('#cards .unit:visible, #shade > section:visible');
    await p.evaluate(() => document.fonts.ready.then(() => true));
    assert.deepEqual(errors, []);
  };
  const close = () => key('Escape');

  await p.context().setOffline(true);

  await p.goto(new URL('../dist/Austerbitz.html', import.meta.url).href);
  await p.waitForSelector('#front #play');
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  // Headless Chrome may keep all tabs visible. Exercise the same Page
  // Visibility event with a real playing track and a live Web Audio clock.
  await p.evaluate(() => {
    const make = AudioContext.prototype.createDynamicsCompressor;
    AudioContext.prototype.createDynamicsCompressor = function () {
      const output = make.call(this);
      const meter = this.createAnalyser();
      output.connect(meter);
      window.measureScore = () => {
        const samples = new Float32Array(meter.fftSize);
        meter.getFloatTimeDomainData(samples);
        return { time: this.currentTime, peak: Math.max(...samples), state: this.state };
      };
      return output;
    };
  });
  await p.locator('#turn-score').click();
  await p.waitForFunction(() => window.measureScore?.().peak > 0.001);
  const beforeHide = await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    return window.measureScore().time;
  });
  await p.waitForFunction((t) => {
    const m = window.measureScore();
    return m.state === 'running' && m.time > t + 0.55 && m.peak > 0.001;
  }, beforeHide);
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.locator('#turn-score').click();
  await p.waitForFunction(() => window.measureScore().peak < 0.00001);
  console.log('Score clock and audio output continued while hidden. Manual music stop passed.');
  const start = await p.locator('#start-window').boundingBox();
  assert.ok(start.x > 720);
  await drag(start.x + 80, start.y + 15, start.x - 152, start.y + 35);
  assert.ok((await p.locator('#start-window').boundingBox()).x < start.x - 200);
  await p.locator('#front .title-bar strong').dblclick();
  assert.ok(Math.abs((await p.locator('#start-window').boundingBox()).x - start.x) < 2);
  await p.locator('#motion').click();
  await p.locator('#change-view').click();
  await p.locator('[data-screen="battles"]').click();
  const expectedBattles = practiceRoll.map(p=>p.slug);
  assert.equal(new Set(expectedBattles).size, 180);
  const extra=['#endless','#tutorial','#red-mill','#siege','#orchard','#drill'];
  assert.deepEqual(await p.locator('#front-note a').evaluateAll(links=>links.map(a=>a.hash)),extra);
  const launchField = p.locator('#enter-field');
  assert.equal(await launchField.getAttribute('href'),'#battle-the-pyramids');
  const size = p.locator('#exercise-force');
  const totals = p.locator('.practice-launch > div');
  await p.locator('.practice-plan canvas').waitFor();
  assert.match(await totals.innerText(), /3,470 vs 4,221/);
  await size.selectOption('-regiment');
  assert.equal(await launchField.getAttribute('href'),'#battle-the-pyramids-regiment');
  assert.match(await totals.innerText(), /783 vs 675/);
  const selectTheatre = p.locator('.practice-filter select');
  await selectTheatre.selectOption('field');
  assert.equal(await p.locator('[data-plan]').count(), 76);
  await selectTheatre.selectOption('army');
  assert.equal(await p.locator('[data-plan]').count(), 21);
  await p.locator('[data-plan="wagram"]').click();
  assert.equal(await launchField.getAttribute('href'),'#battle-wagram-army');
  assert.match(await totals.innerText(), /3,120 reserve/);
  await size.selectOption('-imperial');
  assert.equal(await launchField.getAttribute('href'),'#battle-wagram-imperial');
  await p.locator('[data-section="russia"]').click();
  assert.equal(await p.locator('[data-plan]').count(),12);
  await p.locator('[data-plan="yelnya"]').click();
  await p.locator('[data-sheet="1"]').click();
  assert.match(await p.locator('.practice-reading').innerText(), /Slip past the sentries/);
  await p.locator('[data-sheet="2"]').click();
  assert.ok(await p.locator('.practice-reading .post-sources a').count());
  await p.locator('[data-sheet="0"]').click();
  await p.locator('.practice-plan [data-print="sites"]').click();
  assert.ok(await p.locator('.practice-plan figure i').isVisible());
  await p.locator('[data-section="all"]').click();
  assert.deepEqual(await p.locator('[data-plan]').evaluateAll(rows=>rows.map(b=>b.dataset.plan)),expectedBattles);
  await p.setViewportSize({width:390,height:844});
  assert.ok(await p.locator('.practice-list button').evaluateAll(rows=>rows.every(btn=>btn.clientHeight >= 35 && btn.scrollHeight <= btn.clientHeight + 1)));
  await p.setViewportSize({width:1440,height:900});
  const search=p.locator('.practice-filter input');
  await search.fill('lutzen');
  assert.equal(await launchField.getAttribute('href'),'#battle-lutzen');
  await search.fill('unknown-place');
  assert.ok(await launchField.isHidden());
  await search.fill('Marengo');
  await p.locator('[data-plan="marengo"]').click();
  await p.locator('#enter-field[href="#battle-marengo"]').click();
  await boot();
  assert.match(await p.locator('.mission-strip').innerText(), /Timed relief/);
  const firstArrival = action('relief-order:0');
  const before = await firstArrival.innerText();
  await firstArrival.click();
  assert.notEqual(await firstArrival.innerText(), before);
  await click('begin');
  await p.locator('#relief-0').waitFor();
  // Let both arrivals happen without a selection change or other HUD redraw.
  // Updating the countdown used to freeze the field at the first arrival.
  const beforeRelief = await p.locator('#cards .unit').count();
  const kept = await p.locator('#cards .chosen').getAttribute('data-action');
  await key('.');
  await click('headquarters');
  for (const n of [1, 2]) {
    await p.waitForFunction(
      (count) => document.querySelectorAll('#cards .unit').length === count,
      beforeRelief + n,
      { timeout: 60000 },
    );
    assert.deepEqual(errors, []);
    assert.equal(await p.locator('#cards .chosen').getAttribute('data-action'), kept);
    assert.equal(await p.locator('.arrival-plan [id^="relief-"]').count(), 2 - n);
  }
  await click('headquarters');
  await key(',');
  console.log('Timed relief passed. Both waves joined with orders open and selection intact.');
  await close();
  await click('leave-siege');
  await p.waitForSelector('#front-links a[href="#battle-marengo"]');
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  assert.equal(await search.inputValue(),'Marengo');
  await p.locator('[data-section="picks"]').click();
  await p.locator('[data-plan="waterloo"]').click();
  await p.locator('#enter-field[href="#battle-waterloo"]').waitFor();
  await close();
  await p.locator('#show-menu').click();
  await p.locator('[data-screen="campaigns"]').click();
  await snap('title');
  await p.locator('#front-links a[href="#classic"]').click();
  await boot();
  const first = await save();
  assert.equal(first.roster.length, 240);
  assert.equal(first.stores, 82);
  assert.equal(await p.locator('.unit').count(), 6);
  const screen = PNG.sync.read(await p.screenshot({ clip: { x: 230, y: 190, width: 980, height: 450 } }));
  const colors = new Set();
  for (let i = 0; i < screen.data.length; i += 16) colors.add(screen.data.readUInt32BE(i));
  assert.ok(colors.size > 500, 'Expected a rendered, colourful battlefield');
  await snap('deployment');
  await p.mouse.dblclick(605, 454);
  await p.waitForSelector('#watch .following');
  assert.match(await p.locator('#watch').textContent(), /0 XP/);
  await snap('close-up');
  await key('Escape');
  assert.equal(await p.locator('.following').count(), 0);
  await p.addInitScript(() => {
    const audio = { peaks: 0, events: [], maxOutput: 0 };
    window.fieldAudio = audio;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.sampleRate === 32000) audio.events.push(Number(this.buffer.duration.toFixed(2)));
      return start.apply(this, args);
    };
    const compressor = AudioContext.prototype.createDynamicsCompressor;
    AudioContext.prototype.createDynamicsCompressor = function () {
      const compressorNode = compressor.call(this),
        analyser = this.createAnalyser();
      compressorNode.connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      setInterval(() => {
        analyser.getFloatTimeDomainData(data);
        const peak = data.reduce((n, x) => Math.max(n, Math.abs(x)), 0);
        if (peak > 0.003) audio.peaks++;
        audio.maxOutput = Math.max(audio.maxOutput, peak);
      }, 80);
      return compressorNode;
    };
  });
  await p.mouse.click(715, 274);
  assert.equal(await p.locator('#cards .chosen').count(), 0);
  assert.deepEqual((await save()).companies, first.companies, 'A left click must never move the line');
  await drag(146, 171, 1311, 662);
  assert.equal(await p.locator('#cards .chosen').count(), 6);
  await key('F1');
  await key('Shift+F3');
  await key('Control+8');
  await key('F4');
  await key('8');
  assert.deepEqual(await p.locator('#cards .chosen').evaluateAll((xs) => xs.map((x) => x.dataset.action)), [
    'select:0',
    'select:2',
  ]);
  await key('F2');
  await click('fire');
  assert.equal((await save()).companies[1].fireMode, 'volley');
  await key('i');
  assert.equal((await save()).companies[1].fireMode, 'hold');
  await key('i');
  assert.equal((await save()).companies[1].fireMode, 'free');
  await key('Shift+Tab');
  await p.waitForSelector('#hud.tactical');
  // Project points into the tactical camera's 1440 x 900 viewport.
  const cameraScale = 900 / 124;
  const u = (x) => 720 + x * cameraScale;
  const v = (z) => 450 + (z + 19) * cameraScale * Math.sin(1.43);
  const fort = first.works[0];
  assert.equal(fort.kind, 'redoubt');
  await p.mouse.click(u(fort.x), v(fort.z), { button: 'right' });
  assert.equal((await save()).companies[1].order.station, true);
  assert.equal((await save()).companies[1].order.files, 9);
  assert.equal((await save()).companies[1].order.x, fort.x);
  await key('o');
  await click('build');
  assert.equal(await p.locator('#tools [data-action="work:barricade"]').count(), 0);
  await click('defences');
  const post = (x, z) => p.mouse.click(u(x), v(z), { button: 'right' });
  await click('work:barricade');
  await post(-14, -7);
  assert.equal((await save()).stores, 82);
  await post(7.65, -6.75);
  const walls = (await save()).works.filter((w) => w.built);
  assert.equal(walls.length, 3);
  assert.equal((await save()).stores, 58);
  await post(-14, -7); // Reversing over the line fails without losing the corner.
  assert.equal((await save()).stores, 58);
  await post(7.65, -1);
  assert.equal((await save()).stores, 50);
  await snap('works');
  await p.mouse.click(u(13), v(-1));
  await p.waitForSelector('#tools .works', { state: 'hidden' });
  assert.equal((await save()).stores, 50);
  await click('defences');
  await click('work:remove');
  for (const w of (await save()).works.filter((w) => w.built)) await p.mouse.click(u(w.x), v(w.z));
  assert.equal((await save()).stores, 82);
  await click('work:rampart');
  await post(-3.2, -7.7);
  await post(2.8, -5.7);
  assert.equal((await save()).works.at(-1).kind, 'rampart');
  assert.ok((await save()).works.at(-1).angle > 0.2);
  await click('work:remove');
  await p.mouse.click(u(-0.2), v(-6.7));
  await p.mouse.click(u(-11), v(-8), { button: 'right' });
  assert.equal((await save()).works.filter((w) => w.built).length, 0);
  await click('build');
  await click('work:gate');
  await p.mouse.click(u(0), v(-6));
  await click('defences');
  await click('work:barricade');
  await drag(u(3.6), v(-6), u(10.8), v(-6), 'right');
  await click('work:barricade');
  await drag(u(-3.6), v(-6), u(-10.8), v(-6), 'right');
  assert.deepEqual(
    (await save()).works.filter((w) => w.built).map((w) => w.kind),
    ['gate', 'barricade', 'barricade'],
  );
  await snap('gatehouse');
  await click('work:remove');
  for (const x of [0, 7.2, -7.2]) await p.mouse.click(u(x), v(-6));
  assert.equal((await save()).stores, 82);
  await click('defences');
  await key('Shift+Tab');
  await key('Home');
  await key('Shift+i');
  assert.equal((await save()).companies[1].priority, 'fast');
  await click('command');
  await click('priority:leaders');
  assert.equal((await save()).companies[1].priority, 'leaders');
  await click('priority:nearest');
  assert.match(await p.locator('#paper').innerText(), /Imperial eagle/);
  await click('support');
  await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('16m'));
  await snap('support');
  await key('u');
  await key('n');
  assert.equal(
    await p.locator('.staff-table:visible .staff-company [data-action^="staff-post:fifer:"]').count(),
    (await save()).companies.length,
  );
  await click('staff-mode:detail');
  assert.equal(await p.locator('.staff-post [data-action^="post:sergeant:"]').count(), 0);
  const job = p.locator('.staff-post [data-action^="post:fifer:"]');
  await job.click();
  assert.equal((await save()).roster.filter((m) => m.company === 1 && m.role === 'fifer').length, 1);
  assert.equal((await save()).stores, 74);
  await close();
  await click('hospital');
  await click('expand');
  await close();
  await click('equipment');
  await click('gear-mode:pattern');
  await click('gear-order:1.armour');
  await click('gear-order:1.muskets');
  assert.equal(await action('gear-order:1.boots').isDisabled(), true);
  await close();
  await click('scout');
  await click('expedition:1');
  await close();
  const equipped = await save();
  assert.equal(equipped.stores, 4);
  assert.equal(equipped.hospital, 1);
  assert.equal(equipped.roster.length, 250);
  assert.equal(equipped.companies[1].gear.muskets, 1);
  assert.equal(equipped.companies[1].gear.armour, 1);
  assert.ok(equipped.roster.every((m) => !m.xp));
  await p.reload();
  await boot();
  assert.deepEqual(await save(), equipped);

  await key('F3');
  await key('x');
  assert.equal((await save()).companies[2].order.files, 7);
  await key('l');
  await p.mouse.move(528, 282);
  await p.mouse.down({ button: 'right' });
  await p.mouse.move(846, 333, { steps: 7 });
  await p.mouse.up({ button: 'right' });
  assert.notDeepEqual((await save()).companies[2].order, equipped.companies[2].order);
  await key('o');
  await key('Control+a');
  assert.equal(await p.locator('#cards .chosen').count(), 6);
  await key('F1');
  await click('campaign');
  await click('dispatch');
  assert.ok((await save()).companies[0].order.z < 0);
  await click('begin');
  await p.keyboard.down('Space');
  await p.waitForTimeout(170);
  assert.equal(await p.locator('#event.paused').count(), 0);
  await snap('held-field-review');
  await p.keyboard.up('Space');
  await key(';');
  await p.waitForSelector('#event.paused');
  await key('v');
  assert.match(await action('fire').textContent(), /Volley/);
  await key('j');
  assert.match(await action('fire').textContent(), /Hold fire/);
  await key('j');
  assert.match(await action('fire').textContent(), /At will/);
  await key('F2');
  const expectPace = (label) =>
    p.waitForFunction((text) => document.querySelector('#orders .pace-order')?.textContent === text, label, {
      timeout: 4000,
    });
  await expectPace('Walk');
  await p.mouse.dblclick(706, 366, { button: 'right', delay: 25 });
  await expectPace('Run');
  await p.mouse.click(755, 390, { button: 'right' });
  await expectPace('Walk');
  await key('r');
  await expectPace('Run');
  await p.mouse.click(706, 366, { button: 'right' });
  await expectPace('Run');
  await click('pace');
  await expectPace('Walk');
  await p.keyboard.down('Shift');
  await p.mouse.click(900, 388, { button: 'right' });
  await p.keyboard.up('Shift');
  await key('Backspace');
  await key('F1');
  await click('command');
  assert.match(await p.locator('.binding small').innerText(), /paused/i);
  await p.locator('.returns summary').first().click();
  const follow = p.locator('.roll-live button').nth(4);
  const name = await follow.textContent();
  await follow.click();
  assert.equal(await p.locator('#watch b').textContent(), name);
  await click('unwatch');
  assert.ok(await p.locator('#event.paused').count());
  await click('speed:2');
  await p.waitForFunction(
    () => document.querySelector('#signal')?.textContent?.startsWith('Complete · Recall'),
    null,
    { timeout: 30000 },
  );
  await click('mission');
  await key('g');
  await key('Control+a');
  await key('f');
  await p.waitForSelector('#orders [data-action="melee"][aria-pressed="true"]');
  await key('f');
  await p.waitForSelector('#orders [data-action="melee"][aria-pressed="false"]');
  await key('Shift+g');
  await p.waitForSelector('#rally:disabled');
  await snap('battle');
  await p.waitForSelector('#victory:not([hidden])', { timeout: 120000 });
  assert.match(await p.locator('#victory-clock').innerText(), /^(29|30)s$/);
  await snap('victory');
  await p.locator('#victory [data-action="end-field"]').click();
  await p.waitForSelector('.folio.report');
  const audio = await p.evaluate(() => window.fieldAudio);
  assert.ok(
    audio.peaks > 1 && audio.maxOutput > 0 && audio.maxOutput < 1.01,
    'Audio should reach the mixer without clipping',
  );
  for (const take of [0.76, 1.4, 2.5, 0.83])
    assert.ok(audio.events.includes(take), 'Expected a field cue lasting ' + take);
  const report = await save();
  assert.equal(report.status, 'dawn');
  const returns = report.history[0];
  assert.equal(returns.detachment, 0);
  assert.equal(returns.companies.length, 6);
  assert.ok(returns.companies.every((co) => co.shots >= co.hits));
  assert.equal(
    returns.companies.reduce((n, co) => n + co.shots, 0),
    report.roster.reduce((n, m) => n + m.shots, 0),
  );
  assert.equal(
    returns.companies.reduce((n, co) => n + co.hits, 0),
    report.roster.reduce((n, m) => n + m.hits, 0),
  );
  console.log(
    'Field audio samples',
    [...new Set(audio.events)],
    'mix peak',
    audio.maxOutput,
    'shots',
    returns.companies.reduce((n, c) => n + c.shots, 0),
  );

  assert.equal(
    returns.companies.reduce((sum, r) => sum + r.xp, 0),
    report.roster.reduce((sum, m) => sum + m.xp, 0),
  );
  assert.ok(returns.kills >= 215);
  await p.locator('details.returns summary').click();
  const grid = p.locator('.return-grid');
  await grid.waitFor();
  assert.equal(await grid.locator('tbody tr').count(), returns.companies.length);
  assert.ok(returns.companies.every((co) => co.discipline));
  const incidents = returns.companies.reduce(
    (n, { discipline: d }) => n + d.marching + d.holding + d.forming + d.routed,
    0,
  );
  assert.equal(incidents, returns.hurt.length + returns.lost.length + (returns.supply?.returned ?? 0));
  const ordering = () => grid.locator('tbody th b').allTextContents();
  const dockOrder = await ordering();
  const morale = p.getByRole('radio', { name: 'Morale', exact: true });
  await morale.check();
  const columns = ['marching', 'forming', 'holding', 'routed', 'breaks'];
  assert.deepEqual(
    await grid
      .locator('tfoot td:visible')
      .evaluateAll((cells) => cells.map((node) => Number(node.textContent.replaceAll(',', '')))),
    columns.map((key) => returns.companies.reduce((n, co) => n + co.discipline[key], 0)),
  );
  assert.ok(
    await grid.evaluate(
      (table) =>
        table.tFoot.getBoundingClientRect().bottom <=
        document.getElementById('paper').getBoundingClientRect().bottom + 1,
    ),
  );
  await snap('morale');
  await p.getByRole('radio', { name: 'Fire', exact: true }).check();
  const byShots = grid.getByRole('button', { name: 'Shots', exact: true });
  const shots = returns.companies.map((co) => co.shots).sort((a, b) => b - a);
  const visibleShots = () =>
    grid
      .locator('tbody tr')
      .evaluateAll((rows) => rows.map((row) => Number(row.querySelector('td.Fire').dataset.score)));
  await byShots.click();
  assert.deepEqual(await visibleShots(), shots);
  await byShots.click();
  assert.deepEqual(await visibleShots(), shots.reverse());
  await grid.getByRole('button', { name: 'Company', exact: true }).click();
  assert.deepEqual(await ordering(), dockOrder);
  await p.getByRole('radio', { name: 'Service', exact: true }).check();
  await snap('report');
  await p.reload();
  await boot();
  await p.waitForSelector('.folio.report');
  await click('next');
  assert.equal((await save()).night, 2);
  const plus = p.locator('#cards .rankup:visible').first();
  const trainedCard = action('select:' + (await plus.getAttribute('id')).slice(5));
  await trainedCard.click();
  await trainedCard.dblclick();
  assert.ok(!(await p.locator('#training').isVisible()));
  assert.ok(!(await p.locator('#shade').isVisible()));
  await plus.click();
  assert.ok(await p.locator('#training').isVisible());
  await key('Escape');
  await click('select:0');
  assert.ok(!(await p.locator('#training').isVisible()));
  await key('n');
  await p.locator('.staff-company [data-action^="staff-post:sergeant:"]:enabled').first().click();
  const promoted = (await save()).roster.find((m) => m.role === 'sergeant');
  assert.ok(promoted?.xp >= 10);
  await close();
  await click('equipment');
  await click('banners');
  await click('raise:dawn');
  await close();
  assert.equal((await save()).companies[0].standard, 'dawn');
  await key('o');
  await click('build');
  await p.mouse.click(940, 350);
  assert.equal((await save()).works.filter((w) => w.built).length, 1);
  await click('work:remove');
  await p.mouse.click(940, 350);
  assert.equal((await save()).works.filter((w) => w.built).length, 0);
  await close();
  await click('menu');
  const download = p.waitForEvent('download');
  await click('export');
  const data = await readFile(await (await download).path());
  assert.deepEqual(JSON.parse(data), await save());
  await click('new');
  await click('newgame:guard');
  assert.equal((await save()).night, 1);
  await click('menu');
  const chooser = p.waitForEvent('filechooser');
  await click('import');
  p.once('dialog', (dialog) => dialog.accept());
  await (await chooser).setFiles({ name: 'march.json', mimeType: 'application/json', buffer: data });
  await p.waitForSelector('#shade', { state: 'hidden' });
  assert.deepEqual(await save(), JSON.parse(data));

  // The siege has its own roster, settings and in-memory retry point.
  const snapshot = () => p.evaluate(() => ({ ...localStorage }));
  const beforePractice = await snapshot();
  await click('menu');
  await click('siege');
  await p.waitForFunction(() => document.querySelector('#chapter').textContent.includes('Quick siege'));
  assert.equal(await p.locator('#fit').textContent(), '192');
  assert.ok((await p.locator('.forecast').textContent()).replace(/\D/g, '').startsWith('1187'));
  await snap('siege');
  await key('i');
  await click('begin');
  await click('speed:2');
  await p.keyboard.down('Space');
  await p.waitForTimeout(170);
  assert.equal(await p.locator('#event.paused').count(), 0);
  await snap('held-field-review');
  await p.keyboard.up('Space');
  await key(';');
  await p.waitForSelector('#event.paused');
  await click('menu');
  for (const name of ['new', 'import', 'export', 'siege']) assert.equal(await action(name).count(), 0);
  await click('withdraw');
  await click('retry');
  await p.waitForSelector('.forecast');
  assert.equal(await p.locator('#fit').textContent(), '192');
  assert.deepEqual(await snapshot(), beforePractice);
  await click('menu');
  await click('leave-siege');
  await p.waitForFunction(() => document.querySelector('#chapter').textContent.includes('Day 2'));
  assert.deepEqual(await snapshot(), beforePractice);
  assert.deepEqual(await save(), JSON.parse(data));

  for (const [width, height] of [
    [1024, 768],
    [844, 390],
    [390, 844],
    [320, 640],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(200);
    await snap('camp-' + width);
    const bonus = await action('command').boundingBox();
    const layer = await action('support').boundingBox();
    const conflict =
      Math.min(bonus.x + bonus.width, layer.x + layer.width) > Math.max(bonus.x, layer.x) &&
      Math.min(bonus.y + bonus.height, layer.y + layer.height) > Math.max(bonus.y, layer.y);
    assert.ok(!conflict, 'Bonuses button and command layer must stay separate');
    await action('camp').tap();
    await action('muster').tap();
    await action('staff').tap();
    const back = await p.locator('.binding [data-action="muster"]').boundingBox();
    const exit = await p.locator('.binding [data-action="close"]').boundingBox();
    assert.ok(back.x + back.width <= exit.x, 'Back and close must not overlap');
    assert.ok(await p.locator('#paper').evaluate((el) => el.scrollWidth <= el.clientWidth + 2));
    await action('close').tap();
    assert.ok(await action('begin').isVisible());
  }
  assert.deepEqual(errors, []);
  console.log(
    'Offline WebGL campaign passed. Checked formations, field works, fire orders, individual tracking, audio, one full night, promotion, export/import, isolated siege and touch layouts.',
  );
  if (process.env.REGIMENT_MARCH === '1') {
    await p.setViewportSize({ width: 1440, height: 900 });
    await click('menu');
    await click('new');
    await click('newgame:regular');
    await fullMarch({ p, click, key, action, snap, save, close, drag });
    assert.deepEqual(errors, []);
  }
  // Load each mode from disk. Storage stays in this browser's throwaway profile.
  const visit = async (mode) => {
    await p.goto('about:blank');
    await p.goto(new URL('../dist/Austerbitz.html', import.meta.url).href + '#' + mode);
    await boot();
  };
  await p.setViewportSize({ width: 1440, height: 900 });
  await visit('grand');
  await p.waitForSelector('.grand-desk');
  assert.equal(
    await p.evaluate(
      () => [...document.fonts].filter((f) => f.family === 'Marche' && f.status === 'loaded').length,
    ),
    2,
  );
  const mapWindow = p.locator('.grand-desk');
  const book = await mapWindow.boundingBox();
  assert.ok(book.x > 200);
  await click('chart-size');
  assert.ok((await mapWindow.boundingBox()).width > book.width + 80);
  await click('chart-size');
  assert.equal(await p.locator('.war-eras button').count(), 5);
  await click('war-era:hundred');
  await p.waitForSelector('.campaign-pin.number');
  assert.equal(await p.locator('.campaign-pin.number').count(), 7);
  await click('war-era:all');
  assert.equal(await p.locator('.country-pin').count(), 24);
  await click('war-era:republic');
  await click('journal');
  assert.equal(await p.locator('.archive-index nav button').count(), 24);
  assert.match(await p.locator('.archive-index').innerText(), /783/);
  await click('filter-journal:19');
  assert.match(await p.locator('.archive-index').innerText(), /Draft closed/);
  assert.equal(await p.locator('[data-action="plate"]').count(), 0);
  await click('filter-journal:20');
  assert.match(await p.locator('.archive-index').innerText(), /Recruiting resumes/);
  await key('Escape');
  await p.waitForSelector('.grand-desk');
  await click('camp');
  await p.locator('[data-action="review-ground"]').waitFor();
  await snap('at-headquarters');
  await click('camp-tab:research');
  assert.equal(await p.locator('.branch-tabs button').count(), 7);
  assert.equal(await p.locator('.study-node').count(), 6);
  assert.equal(await action('camp-study:contracts').isDisabled(), true);
  await click('camp-study:ledger');
  assert.equal(await p.locator('.study-node.learned').count(), 1);
  assert.match(await p.locator('.research-book').innerText(), /0 research points/);
  await click('research-branch:1');
  assert.equal(await action('camp-study:nursing').isDisabled(), true);
  await snap('research');
  await click('research-branch:4');
  assert.equal(await p.locator('.study-node').count(), 7);
  assert.equal(await action('camp-study:blueFlame').isDisabled(), true);
  await snap('blue-flame');
  await click('research-branch:6');
  assert.equal(await p.locator('.study-node').count(),6);
  assert.match(await p.locator('.research-book').innerText(),/Throwing drill/i);
  await snap('torch-research');
  await click('research-branch:1');
  await click('camp-tab:train');
  await click('review-ground');
  await click('quarters');
  await action('inspect:ward').hover();
  await p.locator('#tip:visible').waitFor();
  assert.match(await p.locator('#tip').innerText(), /nearest safe casualties/);
  await snap('hospital-hover');
  await click('inspect:ward');
  // The camp and parade are neighbours. Keep each desk, even through a soldier's record.
  await click('review');
  await p.locator('.army-desk').waitFor();
  const chosenCompany = () => p.locator('.parade-list .chosen').getAttribute('data-action');
  const order = await p.locator('.parade-list .company-card').evaluateAll((bs) => bs.map((b) => b.dataset.action));
  await click('review-ledger:growth');
  await click('scope:Infantry');
  assert.equal(await p.locator('.army-desk .ledger-units').count(),0);
  assert.equal(await p.locator('.company-card').count(),order.length);
  assert.match(await p.locator('.combat-readout').innerText(),/Damage/);
  const included=await p.locator('.company-card.included').count();
  await p.locator('.company-card.included').first().click();
  assert.equal(await p.locator('.company-card.included').count(),included-1);
  await click('scope:Company');
  await click('review:muster');
  await click(order[0]);
  await key('ArrowLeft');
  assert.equal(await chosenCompany(), order.at(-1));
  await key('ArrowRight');
  assert.equal(await chosenCompany(), order[0]);
  await click('review-focus:1');
  const recruit = p.locator('.roster-row').nth(42);
  const bookTop = () => p.locator('#paper').evaluate((el) => el.scrollTop);
  await recruit.scrollIntoViewIfNeeded();
  const musterTop = await bookTop();
  assert.ok(musterTop > 0);
  await click('review:staff');
  await click('review:attaches');
  assert.equal(await p.locator('.attache-book nav button').count(), 7);
  await click('attache:2');
  assert.equal(await action('attache-buy:2,5').isDisabled(), true);
  assert.equal(await action('attache-buy:2,0').isDisabled(), false);
  await key('ArrowRight');
  assert.notEqual(await chosenCompany(), 'review-focus:1');
  assert.ok(await action('attache-buy:2,0').isVisible());
  await key('ArrowLeft');
  assert.equal(await chosenCompany(), 'review-focus:1');
  await snap('attache-surgeon');
  await click('review:muster');
  assert.equal(await bookTop(), musterTop);
  await recruit.click();
  await click('quarters');
  await p.locator('#camp-orders [data-action="camp-buy:ward"]').waitFor();
  await click('review');
  await key('ArrowLeft');
  assert.notEqual(await chosenCompany(), 'review-focus:1');
  await key('ArrowRight');
  assert.equal(await chosenCompany(), 'review-focus:1');
  assert.equal(await bookTop(), musterTop);
  await recruit.click();
  await click('person-back');
  assert.equal(await bookTop(), musterTop);
  await click('review-ledger:equipment');
  await click('gear-scope:Infantry');
  await click('gear-mode:pattern');
  await click('review:staff');
  await click('review-ledger:equipment');
  await click('quarters');
  await click('review');
  assert.equal(await p.locator('.kit-matrix tbody tr').count(), 6);
  assert.ok(await p.locator('.gear-settings .active[data-action="gear-mode:pattern"]').isVisible());
  await snap('parade-equipment');
  await click('research-desk');
  assert.equal(await action('camp-study:nursing').isDisabled(), true);
  await click('camp-tab:hospital');
  await click('review');
  assert.equal(await p.locator('.kit-matrix tbody tr').count(), 6);
  await click('review:identity');
  const checkHQ = async preview => {
    const nav = await p.locator('.parade-books').boundingBox();
    const scene = await p.locator(preview).boundingBox();
    const next = await action('camp-deploy').boundingBox();
    assert.ok(nav.y < 90 && nav.x + nav.width <= scene.x);
    assert.ok(next.x > 720 && next.y > 800);
    assert.match(await action('camp-deploy').innerText(), /Start next mission/i);
    return p.locator('.parade-books button').allTextContents();
  };
  const tabs = await checkHQ('#review-art');
  assert.equal(tabs.filter(t => /Colours|Banners/.test(t)).length, 1);
  await click('banners');
  assert.equal(await action('review:identity').getAttribute('aria-current'),'page');
  await p.locator('.flag-shop').waitFor();
  await click('colours-page:companies');
  await click('colours-page:standard');
  await p.locator('#motto').waitFor();
  await click('colours-page:trophies');
  await click('quarters');
  assert.deepEqual(await checkHQ('#camp-art'), tabs);
  await p.locator('#camp-orders [data-action="camp-buy:ward"]').waitFor();
  await click('tour:walk');
  await p.locator('.camp-office.on-foot').waitFor();
  await p.keyboard.down('a');
  await p.waitForTimeout(460);
  await p.keyboard.up('a');
  await snap('officer-walk');
  await key('Escape');
  await click('camp-tab:train');
  await click('camp-buy:billets');
  assert.ok(await action('camp-buy:remounts').isVisible());
  await click('camp-tab:defences');
  assert.equal(await p.locator('#camp-orders [data-project]').count(), 6);
  assert.equal(await action('camp-buy:bell').isDisabled(), true);
  await click('camp-tab:support');
  assert.equal(await p.locator('#camp-orders .crew').count(), 7);
  await click('camp-buy:guides');
  await click('camp-pack:guides');
  assert.match(await p.locator('.camp-food').innerText(), /Guide patrol packed/);
  assert.equal(await action('camp-buy:guides').isDisabled(), true);
  await click('camp-pack:guides');
  assert.doesNotMatch(await p.locator('.camp-food').innerText(), /packed/);
  await click('camp-pack:guides');
  await click('camp-deploy');
  assert.equal(await p.locator('#capacity').textContent(), '/1176');
  const current = await snapshot();
  assert.ok(current['austerblitz.regiment.1.grand'].startsWith('roll1:'));
  await p.reload();
  await boot();
  await click('map-mode:terrain');
  await p.locator('.survey-paper canvas').waitFor();
  await p.locator('[data-print="sites"]').click();
  await snap('valmy-field-plan');
  await p.locator('[data-print="go"]').click();
  assert.equal(await p.locator('#capacity').textContent(), '/1176');
  assert.equal(await p.locator('#cards .unit').count(), 9);
  await click('begin');
  await key(';');
  await p.waitForSelector('#event.paused');
  await key('Shift+Tab');
  await p.waitForSelector('#hud.tactical');
  await snap('valmy-overview');
  await key('Shift+Tab');
  await p.locator('#cards [data-action="select:8"]').click();
  await key('c');
  await p.waitForTimeout(700);
  await key('Shift+B');
  assert.equal(await action('ground').getAttribute('aria-pressed'), 'true');
  await p.touchscreen.tap(638, 260);
  await p.waitForFunction(() => document.querySelector('#notice')?.textContent.includes('Backspace to stop'));
  await key('Backspace');
  await click('spike');
  assert.match(await action('spike').innerText(), /Cancel/i);
  await click('spike');
  assert.match(await p.locator('#notice').innerText(), /Spiking cancelled/i);
  await key('Control+a');
  for (const width of [1120, 844]) {
    await p.setViewportSize({ width, height: width === 844 ? 390 : 695 });
    await p.waitForTimeout(200);
    const bar = await p.locator('#orders').evaluate(e => ({
      width: e.scrollWidth - e.clientWidth, height: e.scrollHeight,
      clipped: [...e.querySelectorAll('.order-group button')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent),
    }));
    assert.equal(bar.width, 0);
    assert.ok(bar.height <= 122, JSON.stringify(bar));
    assert.deepEqual(bar.clipped, []);
  }
  await snap('mixed-battery');
  await p.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual(
    Object.keys(await snapshot()).filter((k) => k.includes('dusk')),
    [],
  );
  // An unconfirmed detachment survives trips to other books. Leaving headquarters
  // keeps the current deployment. Only Deploy commits the new party.
  await visit('country-italy');
  await click('camp');
  await click('review');
  await click('review:staff');
  await click('camp-deploy');
  const inParty = () => p.locator('.army-desk .detail-card.out').count();
  assert.equal(await inParty(), 5);
  assert.match(await p.locator('.mission-brief').innerText(), /Montenotte/);
  assert.ok(await p.locator('.mission-brief .post-map canvas').evaluate((el) => el.width === 960));
  assert.equal(await p.locator('.mission-brief .own-post').count(), 5);
  const previewMap = p.locator('.mission-brief .post-map');
  const narrow = (await previewMap.boundingBox()).width;
  await previewMap.click();
  assert.ok((await previewMap.boundingBox()).width > narrow);
  await previewMap.click();
  await click('pick-clear');
  assert.equal(await p.locator('.mission-brief .own-post').count(), 0);
  assert.ok(await action('pick-apply').isDisabled());
  await click('pick:3');
  await click('pick:4');
  await key('Escape');
  await p.locator('.staff-table').waitFor();
  await click('review-ledger:equipment');
  await click('quarters');
  await click('camp-deploy');
  assert.equal(await inParty(), 2);
  await click('review:deployment');
  assert.equal(await p.locator('.layout-options button').first().locator('svg rect').count(), 2);
  const terrain = p.locator('.post-map canvas');
  assert.equal(await terrain.count(), 2);
  assert.ok(
    await terrain.first().evaluate((canvas) => {
      const ctx = canvas.getContext('2d');
      const ink = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
      return new Set(ink).size > 40;
    }),
  );
  assert.match(await p.locator('.parade-name').innerText(), /Field/);
  await snap('formation-maps');
  await click('deploy-layout:reserve');
  assert.equal(await inParty(), 2);
  await snap('choose-detachment');
  await click('pick-keep');
  assert.equal(await inParty(), 2);
  await click('leave-camp');
  assert.equal(await p.locator('#cards .unit').count(), 5);
  await click('field-party');
  await click('pick:1');
  assert.equal(await inParty(), 4);
  await click('review:deployment');
  await click('deploy-layout:reserve');
  await click('pick-apply');
  await p.reload();
  await boot();
  await click('road-go');
  assert.equal(await inParty(), 4);
  await click('pick-apply');
  assert.equal(await p.locator('#cards .unit').count(), 4);

  await visit('russia');
  await p.locator('.minard').waitFor();
  assert.equal(await p.locator('.minard .waypoint').count(), 12);
  assert.match(await p.locator('.minard').textContent(), /2,150 fit/);
  await snap('russian-campaign');
  const beforePlan = await snapshot();
  await p.locator('.minard .russian-city.looking').click();
  const lens = p.locator('.survey-paper canvas');
  await lens.waitFor();
  assert.equal(await lens.getAttribute('width'), '2400');
  for (const post of [/Cemetery.*Secure the suburbs/, /River road/, /Mstislavl Gate/, /Cathedral Hill/]) {
    await p.locator('[data-print="sites"]').click();
    assert.match(await p.locator('.survey-key b').textContent(), post);
  }
  await lens.focus();
  await key('ArrowRight');
  await key('=');
  assert.ok(
    await lens.evaluate((el) => el.parentElement.offsetWidth > el.parentElement.parentElement.clientWidth),
  );
  {
    const paper = p.locator('.survey-paper');
    const sheetWidth = () => lens.evaluate(el => el.parentElement.clientWidth);
    const beforeWheel = await sheetWidth();
    const rect = await paper.boundingBox();
    const x = rect.x + rect.width * .45, y = rect.y + rect.height * .5;
    await p.mouse.move(x, y);
    await p.mouse.wheel(0, -160);
    await p.waitForFunction(w => document.querySelector('.survey-paper figure').clientWidth > w, beforeWheel);
    const left = await paper.evaluate(el => el.scrollLeft);
    await p.mouse.down();
    await p.mouse.move(x - 64, y - 30, { steps: 5 });
    await p.mouse.up();
    assert.ok(await paper.evaluate(el => el.scrollLeft) > left + 54);
    await key('Home');
  }
  await snap('smolensk-plan');
  const [planFile] = await Promise.all([
    p.waitForEvent('download'),
    p.locator('[data-print="save"]').click(),
  ]);
  assert.equal(planFile.suggestedFilename(), 'field-138-smolensk.png');
  const png = await readFile(await planFile.path());
  assert.equal(png.readUInt32BE(16), 2400);
  await click('road-stage:2');
  assert.equal(await p.locator('[data-print="go"]').count(), 0);
  await click('road-stage:1');
  await click('map-mode:chapter');
  await p.locator('.minard').waitFor();
  assert.deepEqual(await snapshot(), beforePlan);
  await click('army-roll');
  assert.equal(await p.locator('button.return-row').count(), 12);
  assert.equal(await p.locator('button.return-row:enabled').count(), 1);
  const chart = p.waitForEvent('download');
  await click('save-map');
  const engraving = await readFile(await (await chart).path(), 'utf8');
  assert.match(engraving, /2,150 at entry/);
  assert.ok(!engraving.includes('data-action') && !engraving.includes('<script'));
  const untouched = await snapshot();
  await click('opening');
  const originalRoll = p.locator('.opening-return');
  assert.equal(await originalRoll.locator('nav button b').first().textContent(), '2,150');
  await originalRoll.locator('input').fill('300');
  assert.match(await originalRoll.locator('article').textContent(), /№ 300 ·/);
  await close();
  await click('by-company:0');
  assert.equal(await p.locator('.company-choices button').count(), 24);
  assert.equal(await p.locator('.company-returns .waypoint').count(), 1);
  assert.match(await p.locator('.company-returns .minard').textContent(), /120 fit/);
  await click('by-company:6');
  assert.match(await p.locator('.company-halt').textContent(), /30 fit in camp/);
  const companyDownload = p.waitForEvent('download');
  await click('save-map');
  const companyPlate = await companyDownload;
  assert.equal(companyPlate.suggestedFilename(), 'russia-1812-smolensk-vii.svg');
  const plateText = await readFile(await companyPlate.path(), 'utf8');
  assert.match(plateText, /30 fit at entry/);
  assert.ok(!plateText.includes('2,150') && !plateText.includes('data-action'));
  await snap('russia-hussars');
  await click('by-company:-1');
  assert.deepEqual(await snapshot(), untouched);
  await close();
  await p.locator('.minard').waitFor();
  await click('camp');
  await click('camp-tab:march');
  await p.locator('.march-camp').filter({ hasText: 'No new troops' }).waitFor();
  await click('fund-service:ambulance');
  await p.locator('.commissions').filter({ hasText: 'Flying ambulances · 1/3' }).waitFor();
  assert.equal(await action('fund-service:escort').count(), 0);
  await snap('russia-hospital');
  await click('camp-tab:hospital');
  await click('medical-research');
  await click('camp-study:nursing');
  await click('camp-tab:hospital');
  await click('aid-cover:2');
  assert.ok(await p.locator('.care-orders .chosen[data-action="aid-cover:2"]').isVisible());
  await snap('stretcher-post');
  await click('service');
  await click('service-page:ranks');
  await click('review-focus:0');
  assert.equal(await p.locator('.post-row').count(), 17);
  assert.equal(await action('post-men').isDisabled(), true);
  await click('review-focus:6');
  assert.equal(await p.locator('.post-row').count(), 3);
  await close();
  await click('camp-tab:march');
  await click('winter-issue');
  await p.locator('.march-camp').filter({ hasText: 'Winter kit · 1/3' }).waitFor();
  await click('camp-deploy');
  assert.equal(await p.locator('#capacity').textContent(), '/2301');
  assert.equal(await p.locator('#fit').textContent(), '2150');
  await p.reload();
  await boot();
  await click('camp');
  await click('camp-tab:march');
  await p.locator('.commissions').filter({ hasText: 'Flying ambulances · 1/3' }).waitFor();
  await click('camp-tab:hospital');
  assert.ok(await p.locator('.care-orders .chosen[data-action="aid-cover:2"]').isVisible());
  await click('camp-deploy');
  await click('select:2');
  assert.ok(await action('aid-post').evaluate((el) => el.classList.contains('active')));
  assert.equal(await p.locator('#cards .unit').count(), 24);
  assert.equal((await snapshot())['austerblitz.regiment.1.grand'], current['austerblitz.regiment.1.grand']);
  // Replay the exact encounter used in the morale tests in both WebGL views.
  const beforeExercise = await snapshot();
  await click('menu');
  await click('drill');
  const drill = p.locator('#drill');
  await drill.locator('#play').waitFor({ timeout: 15000 });
  const stand = drill.locator('article').first();
  const charge = drill.locator('article').last();
  const finishDrill = () =>
    drill.locator('#play').filter({ hasText: 'Play again' }).waitFor({ timeout: 14000 });
  assert.equal(await drill.locator('canvas').count(), 2);
  await key('.');
  await charge.locator('.state').filter({ hasText: 'Moving' }).waitFor();
  await key(';');
  assert.equal(await charge.locator('.threshold').textContent(), '24%');
  await key('Backspace');
  assert.equal(await charge.locator('.threshold').textContent(), '17%');
  await key('r');
  for (let step = 0; step < 3; step++) await key('.');
  await finishDrill();
  const heldShots = Number(await stand.locator('.shots').textContent());
  assert.ok(heldShots > 100);
  assert.equal(await charge.locator('.shots').textContent(), '0');
  assert.match(await charge.locator('.call').innerText(), /Broke at/);
  await snap('charge');
  await p.setViewportSize({ width: 390, height: 844 });
  await drill.locator('#order').selectOption('.5');
  for (let step = 0; step < 3; step++) await key('.');
  await finishDrill();
  assert.equal(Number(await stand.locator('.shots').textContent()), heldShots);
  assert.ok(Number(await charge.locator('.shots').textContent()) > 100);
  assert.equal(await charge.locator('.call').innerText(), 'Halted at 0.5 s');
  assert.ok(
    await drill.evaluate((h) => h.scrollHeight === h.clientHeight && h.scrollWidth === h.clientWidth),
  );
  await snap('early-halt');
  assert.deepEqual(await snapshot(), beforeExercise);
  await drill.locator('a').click();
  await boot();
  assert.ok(p.url().endsWith('#russia'));
  assert.deepEqual(await snapshot(), beforeExercise);
  await p.setViewportSize({ width: 1440, height: 900 });
  console.log('Valmy drill passed. Checked matched charges, timed halts and untouched campaign saves.');
  await visit('borodino');
  assert.equal(await p.locator('#cards .unit').count(), 12);
  assert.ok(await p.locator('#hud.double-rank').count());
  assert.ok(await p.locator('#cards').evaluate((n) => n.scrollWidth <= n.clientWidth + 1));
  assert.equal(await p.locator('#cards .arm-keys button:visible').count(), 3);
  for (const arm of ['Infantry', 'Cavalry', 'Artillery']) {
    await key('Alt+Key' + arm[0]);
    await p.locator('[data-action="select-arm:' + arm + '"][aria-pressed="true"]').waitFor();
  }
  await click('select-arm:Infantry');
  assert.equal(await action('select-arm:Infantry').getAttribute('aria-pressed'), 'true');
  await key('F1');
  const beforeDrill = await snapshot();
  await click('begin');
  await key('F2');
  await key(',');
  const mark = async (state, percentage) => {
    await p.waitForFunction(
      ({ state, percentage }) => {
        const card = document.querySelector('#cards [data-action="select:1"]');
        return card?.dataset.motion === state && card.style.getPropertyValue('--break-at') === percentage;
      },
      { state, percentage },
    );
  };
  await p.mouse.click(1040, 270, { button: 'right' });
  await mark('Move', '24%');
  assert.match(await p.locator('#order-note').textContent(), /Marching/);
  await snap('marching');
  await key('p');
  const panel = p.locator('.command');
  const liveState = panel.locator('.line-status');
  assert.match(await liveState.innerText(), /Breaks at 24%/);
  assert.doesNotMatch(await liveState.innerText(), /shock/);
  await panel.locator('.returns summary').click();
  await panel.locator('.roll-live button').first().waitFor();
  const roll = panel.locator('.roll-live');
  const here = await roll.evaluate((r) => {
    r.scrollTop = 215;
    return r.scrollTop;
  });
  assert.ok(here > 0);
  await key(';');
  await key('Backspace');
  assert.match(await liveState.innerText(), /Breaks at 17%/);
  assert.doesNotMatch(await liveState.innerText(), /shock/);
  assert.equal(await roll.evaluate((r) => r.scrollTop), here);
  await key(';');
  await mark('Form', '17%');
  await mark('', '10%');
  await p.waitForFunction(() =>
    document.querySelector('.command .line-status')?.textContent.includes('Breaks at 10%'),
  );
  assert.equal(await roll.evaluate((r) => r.scrollTop), here);
  assert.match(await liveState.innerText(), /−33% shock · 114 on field/);
  await snap('live-roll');
  await key('p');
  assert.equal(await panel.count(), 0);
  assert.match(await p.locator('#order-note').textContent(), /ready/);
  await snap('formed');
  for (const [keyName, id] of [
    ['F7', 6],
    ['F8', 7],
  ]) {
    await key(keyName);
    const card = p.locator('#cards [data-action="select:' + id + '"]');
    const mode = () => p.locator('#orders .fire-order').innerText();
    assert.match(await mode(), /pursue/i);
    await p.mouse.click(856, 256, { button: 'right' });
    await p.waitForFunction(
      (id) => document.querySelector('#cards [data-action="select:' + id + '"]').dataset.motion === 'Ride',
      id,
    );
    assert.equal(await p.locator('#event.paused').count(), 0);
    await key('Backspace');
    assert.match(await mode(), /^hold/i);
    await p.waitForFunction(
      (id) =>
        document
          .querySelector('#cards [data-action="select:' + id + '"]')
          .style.getPropertyValue('--break-at') === '10%',
      id,
    );
    assert.equal(await card.getAttribute('data-motion'), '');
    await key('i');
    assert.match(await mode(), /pursue/i);
    await key('Backspace');
    await key('Shift+g');
    assert.match(await mode(), /pursue/i);
    assert.equal(await p.locator('#event.paused').count(), 0);
  }
  assert.deepEqual(await snapshot(), beforeDrill);
  assert.deepEqual(errors, []);
  await visit('berezina');
  await p.locator('.bridge-counts').waitFor();
  assert.match(await p.locator('#foot-roll').textContent(), /0\/1,440/);
  assert.match(await p.locator('#train-roll').textContent(), /0\/12/);
  await click('begin');
  await key(';');
  await p.waitForSelector('#event.paused');
  await click('select:4');
  // macOS reserves Control-click for the context menu.
  await p.keyboard.down('ControlOrMeta');
  await click('select:5');
  await p.keyboard.up('ControlOrMeta');
  await p.locator('#cards [data-action="select:5"].chosen').waitFor();
  await click('headquarters');
  await p.locator('.paired').filter({ hasText: 'Cover both' }).click();
  await p.locator('.paired:disabled').filter({ hasText: 'Posted' }).waitFor();
  await p.setViewportSize({ width: 390, height: 811 });
  const meter = await p.locator('#event').boundingBox();
  const orders = await p.locator('#dispatch-orders').boundingBox();
  assert.ok(meter.x >= 0 && meter.x + meter.width <= orders.x);
  await snap('crossing-orders');
  await p.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual(await snapshot(), beforeDrill);
  assert.deepEqual(errors, []);
  await visit('waterloo');
  await p.locator('.guard-order').waitFor();
  assert.equal(await p.locator('.unit').count(), 26);
  assert.equal(await p.locator('.unit.imperial').count(), 2);
  await click('posting:1');
  assert.ok(await p.locator('[data-action="posting:1"].chosen').isVisible());
  await click('posting:2');
  assert.ok(await p.locator('[data-action="posting:2"].chosen').isVisible());
  await click('begin');
  for (let step = 0; step < 3; step++) await key('.');
  await click('guard-go:2');
  await p.waitForFunction(
    () => document.querySelector('[data-action="guard-find"]')?.innerText.includes('Rallied'),
    null,
    { timeout: 60000 },
  );
  await snap('waterloo-guard');
  await key('Escape');
  await click('withdraw');
  await click('retire-army');
  await p.waitForSelector('.report');
  assert.equal(await action('loire').count(), 0);
  await click('retry');
  await p.locator('.guard-order').waitFor();
  assert.deepEqual(await snapshot(), beforeDrill);
  assert.deepEqual(errors, []);
  console.log(
    'Waterloo practice passed. Checked the Guard at Papelotte, withdrawal, replay and save isolation.',
  );
  // The editor also runs from the portable file, without starting a second game.
  const slot = 'austerblitz.regiment.1.atelier.design';
  const rolled = 'austerblitz.regiment.1.custom';
  const draft = async () => JSON.parse((await snapshot())[slot]);
  const editor = async (cmd) =>
    p
      .locator('[data-cmd="' + cmd + '"]')
      .first()
      .click();
  await p.goto('about:blank');
  await p.goto(new URL('../dist/Austerbitz.html', import.meta.url).href + '#editor');
  const paper = p.locator('#workshop .survey');
  await paper.waitFor();
  await p.waitForSelector('#boot', { state: 'detached' });
  const count = (await draft()).fields[0].marks.length;
  await editor('brush:fort');
  const rect = await paper.boundingBox();
  await p.mouse.click(rect.x + rect.width * 0.31, rect.y + rect.height * 0.31);
  assert.equal((await draft()).fields[0].marks.length, count + 1);
  await editor('undo');
  assert.equal((await draft()).fields[0].marks.length, count);
  await editor('redo');
  await editor('tab:army');
  await editor('unit:6');
  await p.locator('[data-set="count"]').fill('36');
  await editor('tab:orders');
  assert.equal((await draft()).units[6].count, 36);
  await editor('field:2');
  await snap('last-ferry-chart');
  await editor('test');
  await p.waitForURL('**#proof');
  await boot();
  await snap('last-ferry-practice');
  assert.equal(await p.locator('#fit').textContent(), '790');
  assert.equal((await snapshot())[rolled], undefined);
  await click('menu');
  await click('leave-siege');
  await paper.waitFor();
  await p.locator('.sheets .selected').filter({ hasText: 'last ferry' }).waitFor();
  await editor('play');
  await p.waitForURL('**#custom');
  await p.locator('.custom-road').waitFor();
  await click('road-go');
  await click('begin');
  await key(';');
  assert.ok((await snapshot())[rolled].startsWith('roll1:'));
  await p.reload();
  await boot();
  await p.locator('.custom-road').waitFor();
  await click('road-go');
  assert.equal(await p.locator('#fit').textContent(), '790');
  const onReturn = await snapshot();
  for (const k of ['campaign', 'grand', 'march']) {
    const id = 'austerblitz.regiment.1.' + k;
    assert.equal(onReturn[id], beforeDrill[id]);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Campaign editor passed. Checked drawing, undo, custom army, trial, deployment and save isolation.',
  );
  console.log('Checked the Grand Campaign camp and rolling save, Russia, Borodino and live morale states.');

  // A real dawn save in the throwaway profile. Confirm the next march
  // through the packaged UI, then reopen it after changing the assignment.
  const { tsImport } = await import('tsx/esm/api');
  const { newExpedition } = await tsImport('../src/regiment/regiment.ts', import.meta.url);
  const { Battle } = await tsImport('../src/regiment/battle.ts', import.meta.url);
  const dawn = newExpedition(44, 'regular', true, 'europe');
  const firstBattle = new Battle(dawn);
  assert.ok(firstBattle.begin());
  firstBattle.finish(true);
  await p.evaluate((text) => localStorage.setItem('austerblitz.regiment.1.grand', text), JSON.stringify(dawn));
  await p.setViewportSize({ width: 1120, height: 695 });
  await visit('grand');
  await click('march-orders');
  await click('next');
  const route = p.locator('.leg-window');
  await route.waitFor();
  assert.match(await route.innerText(), /Jemappes/i);
  assert.equal(await route.locator('.leg-letter p').count(), 4);
  assert.match(await route.locator('.post-mark').innerText(), /historical context/i);
  const reader = route.locator('.post-copy');
  const overflows = await reader.evaluate(e => e.scrollHeight > e.clientHeight + 1);
  assert.equal(await route.locator('.post-turn').isVisible(), overflows);
  if (overflows) await route.locator('.post-turn').click();
  const place = await reader.evaluate(e => e.scrollTop);
  assert.equal(place > 0, overflows);
  const full = route.locator('.post-expand');
  await full.click();
  assert.equal(await full.getAttribute('aria-expanded'), 'true');
  assert.match(await reader.innerText(), /What followed/i);
  assert.ok(await reader.locator('.post-sources a').count() >= 2);
  assert.equal(await route.locator('.leg-actions [data-action="camp-deploy"]').isVisible(), true);
  assert.equal(await reader.evaluate(e => e.scrollWidth - e.clientWidth), 0);
  await snap('jemappes-history');
  await key('Escape');
  assert.equal(await full.getAttribute('aria-expanded'), 'false');
  assert.equal(await reader.evaluate(e => e.scrollTop), place);
  assert.equal(await route.locator('.march-standard').evaluate((n) =>
    matchMedia('(prefers-reduced-motion: reduce)').matches || getComputedStyle(n).animationDuration === '12s'
  ), true);
  assert.ok(await p.locator('.camp-office').evaluate((v) => v.inert));
  await p.waitForFunction(() => document.querySelector('.march-standard')?.style.offsetPath);
  assert.match(await action('leg-duty:main').innerText(), /two camps/i);
  assert.match(await action('leg-duty:other').innerText(), /fixed force/i);
  await click('leg-duty:other');
  assert.equal(await reader.evaluate(e => e.scrollTop), place);
  await snap('jemappes-march');
  await click('leg-atlas');
  await p.waitForSelector('.campaign-pin.number');
  await close();
  await click('leg-open');
  await p.locator('.leg-actions [data-action="camp-deploy"]').click();
  assert.match(await p.locator('.mission-brief').innerText(), /column ambush/i);
  assert.match(await p.locator('.brief-support').innerText(), /no replacements/i);
  await click('pick-apply');
  await click('begin');
  await p.waitForSelector('#dead');
  assert.equal(await p.locator('#convoy').innerText(), 'Fixed');
  assert.equal(await p.locator('#beds, [data-action="rival-camp"], #actions [data-action="hire"]').count(), 0);
  await visit('grand');
  await click('camp');
  await click('leg-open');
  assert.equal(await action('leg-duty:other').getAttribute('aria-pressed'), 'true');
  await click('leg-duty:main');
  await close();
  assert.equal(await route.count(), 0);
  await click('camp-deploy');
  const target = await p.locator('.brief-support').innerText();
  assert.match(target, /holding the flag with four men/i);
  assert.match(target, /hospital tents or both wagons/i);
  assert.match(target, /torches, cannon fire and zombies/i);
  await click('pick-apply');
  await click('begin');
  await p.waitForSelector('#beds');
  await click('rival-camp');
  await snap('rival-camp');
  assert.deepEqual(errors, []);
  console.log('March from Valmy to Jemappes, alternate orders, camp return and reload passed.');

  // Keep the actual campaign saves in place for the isolated survival run.
  const campaignFiles = () => p.evaluate(() =>
    Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('austerblitz.regiment.')).map(k => [k, localStorage[k]])));
  const filesBefore = await campaignFiles();
  assert.ok(Object.keys(filesBefore).length > 0);
  await p.goto('about:blank');
  await p.goto(new URL('../dist/Austerbitz.html', import.meta.url).href);
  const endless = p.locator('#start-window #endless-mode');
  await endless.waitFor();
  assert.equal(await endless.getAttribute('href'), '#endless');
  assert.match(await endless.innerText(), /Endless Mode[\s\S]*Level 100/);
  await endless.click();
  await boot();
  await p.waitForFunction(() => document.querySelector('#level0')?.textContent === '100');
  assert.deepEqual(await p.locator('#cards .level-tab').allTextContents(), Array(50).fill('100'));
  await click('camp');
  assert.equal(await p.locator('.field-camp [data-action^="raise-camp:"]').count(), 4);
  await click('raise-camp:0');
  await click('raise-camp:2');
  assert.match(await p.locator('#paper').innerText(), /88,000/);
  await click('close');
  await click('begin');
  await p.waitForFunction(() => /[1-9][\d,]* foes/.test(document.querySelector('#wave')?.textContent));
  await click('camp');
  await click('raise-camp:1');
  await click('raise-camp:3');
  assert.match(await p.locator('#paper').innerText(), /76,000/);
  const stopped = await p.locator('#wave').innerText();
  await p.waitForTimeout(600);
  assert.equal(await p.locator('#wave').innerText(), stopped);
  await click('close');
  await p.waitForFunction(old => document.querySelector('#wave')?.innerText !== old, stopped);
  await click('menu');
  await click('withdraw');
  await click('retire-army');
  await p.waitForSelector('[data-action="retry"]');
  assert.match(await p.locator('#shade').innerText(), /Best · Wave 1/);
  await click('retry');
  await action('begin').waitFor();
  await click('campaign');
  assert.match(await p.locator('#paper').innerText(), /100,000 crowns/);
  assert.match(await p.locator('#paper').innerText(), /start at level 100/);
  assert.deepEqual(await campaignFiles(), filesBefore);
  assert.deepEqual(errors, []);
  console.log('Endless passed. Checked camp upgrades, pause, resuming, retirement, high score and a fresh army.');
} finally {
  await browser.close();
}

// Optional long test. Play entirely through the packaged controls with a fresh
// Line campaign, keep its real casualties and confirm the transition to endless.
async function fullMarch({ p, click, key, action, snap, save, close, drag }) {
  const optional = async (name) => {
    const item = action(name);
    if ((await item.count()) && (await item.isEnabled())) await item.click();
  };
  await p.evaluate(() => {
    window.frameTimes = [];
    let last;
    function sample(t) {
      if (last) window.frameTimes.push(t - last);
      last = t;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await key('m');
  for (let night = 1; night <= 7; night++) {
    assert.equal((await save()).night, night);
    await click('scout');
    await click(night === 1 ? 'expedition:1' : 'expedition:0');
    await close();
    await click('traditions');
    for (const [k, i] of [
      ['drill', 1],
      ['watch', 2],
      ['hospital', 3],
      ['train', 6],
      ['fellowship', 4],
      ['works', 5],
    ]) {
      await click('school:' + i);
      await click('study:' + k);
      await optional('learn:' + k);
    }
    await close();
    if (!(night % 2)) {
      await click('hospital');
      await optional('expand');
      await close();
    }
    await click('equipment');
    if (night % 2) {
      await optional('gear-order:1.muskets');
      await optional('gear-order:1.armour');
    }
    if (night > 1) await click('banners');
    if (night > 1)
      for (let i = 0; i < 6; i++) {
        await click('company:' + i);
        await optional('raise:' + ['dawn', 'lion', 'veteran', 'eagle'][i % 4]);
      }
    await close();
    await click('muster');
    for (const i of [0, 3, 2, 1, 4, 5]) {
      await click('company:' + i);
      if (night > 1) await optional('treat-all');
      await optional('recruit');
    }
    await close();
    await key('F3');
    const current = await save();
    if (current.refugees < 75) {
      await click('campaign');
      await optional('bolster');
      await close();
    }
    if (night > 1 && current.stores >= 34) {
      await click('defences');
      await click('work:rampart');
      await drag(831, 352, 877, 352, 'right');
      await close();
    }
    await key('Shift+Tab');
    await p.waitForTimeout(150);
    await snap('map-' + night);
    await key('Shift+Tab');
    await p.mouse.move(1240, 462);
    await snap('day-' + night);
    await click('begin');
    if (night === 1) await click('speed:2');
    await p.evaluate(() => (window.frameTimes = []));
    let wave = '',
      commandAt = 0;
    const stop = Date.now() + 180000;
    while (Date.now() < stop) {
      if (await p.locator('.folio.report').count()) break;
      if (await p.locator('#victory:not([hidden])').count()) {
        await p.locator('#victory [data-action="end-field"]').click();
        break;
      }
      const currentWave = await p.evaluate(() => document.querySelector('#wave')?.textContent || '');
      if (currentWave !== wave) {
        wave = currentWave;
        commandAt = Date.now() + 5750;
      }
      if (Date.now() >= commandAt) {
        if (wave.includes('3 /')) await snap('battle-' + night);
        await key('g');
        await key('Control+a');
        await key('Shift+g');
        await key('F2');
        commandAt = Date.now() + 7250;
      }
      await p.waitForTimeout(475);
    }
    await p.waitForSelector('.folio.report');
    const after = await save(),
      r = after.history.at(-1);
    const timing = await p.evaluate(() => {
      const times = window.frameTimes.sort((a, b) => a - b);
      return {
        fps: Math.round((1000 * times.length) / times.reduce((s, n) => s + n, 0)),
        p95: Math.round(times[Math.floor(times.length * 0.95)]),
      };
    });
    console.log('Night', night, after.status, {
      kills: r.kills,
      convoy: after.refugees,
      fallen: r.lost.length,
      hurt: r.hurt.length,
      ...timing,
    });
    await snap('dawn-' + night);
    assert.equal(after.status, night === 7 ? 'victory' : 'dawn');
    assert.equal(after.history.length, night);
    assert.ok(r.companies.every((item) => item.shots >= item.hits));
    await click('next');
  }
  const end = await save();
  assert.equal(end.night, 8);
  assert.equal(end.status, 'camp');
  assert.ok(end.roster.some((m) => m.xp >= 28));
  console.log('Seven nights passed. Entered endless mode with veterans.');
}
