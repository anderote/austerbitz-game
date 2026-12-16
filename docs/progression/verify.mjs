import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const native = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chrome = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === 'darwin' ? native : undefined),
});
try {
  const page = await chrome.newPage({ viewport: { width: 1320, height: 1180 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  const out = resolve('dist/regiment-preview');
  const url = process.argv[2] || pathToFileURL(resolve(out, 'research.html')).href;
  await page.goto(url + '#layers');
  const open = async (key) => {
    await page.locator(`nav a[href="#${key}"]`).click();
    await page.locator('main#' + key).waitFor({ timeout: 3000 });
    await page.evaluate(() => document.fonts.ready);
  };
  const click = async (id) => page.locator(id).click({ timeout: 3000 });
  const check = async () =>
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  for (const key of ['layers', 'rewards', 'tree', 'effects', 'attaches', 'council', 'pacing']) {
    await open(key);
    await check();
    await page.locator('main').screenshot({ path: resolve(out, 'research-' + key + '.png') });
    console.log(key, await page.locator('main').boundingBox());
  }
  await open('layers');
  assert.equal(await page.locator('.row[data-layer]').count(), 7);
  await click('[data-layer="2"]');
  assert.match(await page.locator('#detail').innerText(), /stretcher post/);
  await open('tree');
  assert.equal(await page.locator('.study').count(), 36);
  await open('effects');
  assert.deepEqual(await page.locator('.numbers strong').allInnerTexts(), ['14', '5', '22', '8']);
  await click('[data-mask="0"]');
  const stats = () => page.locator('.numbers strong').allInnerTexts();
  assert.deepEqual(await stats(), ['6', '5', '22', '4']);
  await click('[data-bit="0"]');
  assert.deepEqual(await stats(), ['14', '5', '22', '8']);
  await click('[data-bit="3"]');
  assert.deepEqual(await stats(), ['14', '5', '22', '8']);
  assert.match(await page.locator('.numbers p').innerText(), /Stretcher post available/);
  await click('[data-lab="1"]');
  await click('[data-mask="0"]');
  assert.deepEqual(await stats(), ['120', '11', '33', '33']);
  await click('[data-lab="2"]');
  assert.deepEqual(await stats(), ['0', '19']);
  await click('[data-lab="3"]');
  assert.deepEqual(await stats(), ['0', '+2', '3', '+1']);
  await click('[data-mask="1"]');
  assert.deepEqual(await stats(), ['+24', '+0', '0', '+1']);
  await open('attaches');
  assert.equal(await page.locator('[data-topic]').count(), 42);
  for (const topic of await page.locator('[data-topic]').all()) {
    await topic.click({ timeout: 3000 });
    assert.ok((await page.locator('#detail').innerText()).includes(await topic.textContent()));
  }
  assert.match(await page.locator('#detail').innerText(), /Agent network/);
  await open('council');
  assert.equal(await page.locator('.cabinet button').count(), 18);
  await click('[data-council="area-5"]');
  await click('[data-council="prize-17"]');
  await click('[data-council="party-2"]');
  await click('[data-council="plan-1"]');
  const night = await page.locator('.council').innerText();
  for (const phrase of [/Frozen roll book/, /Hussars/, /Discharge eight/]) assert.match(night, phrase);
  await open('pacing');
  assert.match(await page.locator('.race').innerText(), /485 \/ 540/);
  await page.getByRole('slider').first().fill('0');
  assert.match(await page.locator('.race').innerText(), /3 \/ 540/);
  for (const width of [1100, 1024, 760, 390, 340]) {
    await page.setViewportSize({ width, height: 832 });
    for (const key of ['layers', 'rewards', 'tree', 'effects', 'attaches', 'council', 'pacing']) {
      await open(key);
      await check();
      if (key === 'attaches' || key === 'layers') {
        await page.locator('main button').first().click();
        const box = await page.locator('#detail').boundingBox();
        assert.ok(box.y >= 0 && box.y + box.height <= 832, 'Details must stay in view');
      }
    }
  }
  assert.deepEqual(errors, []);
  console.log('All seven plates passed at desktop, tablet and phone sizes.');
} finally {
  await chrome.close();
}
