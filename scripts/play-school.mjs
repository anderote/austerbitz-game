// Play every drill through the single-file game, in a fresh browser profile.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const game = process.env.SCHOOL_GAME ?? pathToFileURL(resolve('dist/Austerbitz-solo.html')).href;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : [],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 500)); });
  const button = key => page.locator('[data-lesson="' + key + '"]');
  const click = key => button(key).click({ timeout: 5500 });
  const snap = async name => {
    if (!process.env.SCHOOL_SHOTS) return;
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    await page.screenshot({ path: process.env.SCHOOL_SHOTS + '/' + name + '.png' });
  };
  const saves = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([key]) => key.includes('regiment'))));
  const done = async i => {
    await page.locator('.school-task.passed').waitFor({ timeout: 30000 });
    console.log(await page.locator('#school-count').textContent(), await page.locator('#school-counter').textContent());
    await snap('lesson-' + i);
    if (i < 11) await click('next');
  };
  await page.goto(game);
  await page.locator('#front #play').waitFor({ timeout: 20000 });
  assert.match(await page.title(), /Napoleonic Infantry Tycoon/);
  await page.evaluate(() => localStorage.setItem('austerblitz.regiment.1.grand', 'school test placeholder'));
  const before = await saves();
  await snap('tutorial-title');
  await page.locator('#front a[href$="#tutorial"]').click();
  await page.locator('#school').waitFor({ timeout: 20000 });
  await snap('infantry');
  await click('select');
  await click('column');
  assert.match(await page.locator('#school-counter').textContent(), /1 file × 30 ranks/);
  await snap('column');
  const box = await page.locator('#range').boundingBox();
  const aim = async (u, v) => page.mouse.move(box.x + box.width * u, box.y + box.height * v);
  await aim(.37, .48);
  await page.mouse.down({ button: 'right' });
  await aim(.63, .48);
  await page.mouse.up({ button: 'right' });
  await done(1);
  await page.keyboard.press('i');
  await click('volley');
  await click('pause');
  await click('pause');
  await done(2);
  await click('free');
  await done(3);
  await click('advance');
  await done(4);
  await click('canister');
  await click('target');
  await done(5);
  await snap('hospital');
  await click('ward');
  await done(6);
  await click('accuracy');
  await click('watch');
  await done(7);
  await click('kit');
  await done(8);
  await page.keyboard.press('t');
  await click('target');
  await done(9);
  await click('rolls');
  await click('blueFlame');
  await click('torch');
  assert.match(await page.locator('.school-task').textContent(), /Orange fire/);
  await page.keyboard.press('Shift+t');
  await click('target');
  await done(10);
  await click('free');
  await done(11);
  assert.equal(await page.locator('#school-route .learned').count(), 11);
  assert.deepEqual(await saves(), before);
  await click('retry');
  await click('back');
  await page.locator('#school-list').selectOption('4');
  for (const [width, height] of [[834,1194], [1194,834], [390,844], [844,390]]) {
    await page.setViewportSize({ width, height });
    await snap('school-' + width);
    assert.ok(await page.locator('#drill-ground').evaluate(c => c.clientHeight > 100 && c.clientWidth > 100));
    assert.ok(await page.locator('#school').evaluate(e => e.scrollWidth <= e.clientWidth + 1));
  }
  await page.setViewportSize({ width: 834, height: 1194 });
  await button('canister').tap();
  await button('target').tap();
  await page.locator('.school-task.passed').waitFor();
  await page.locator('.school-head a').click();
  await page.locator('#front #play').waitFor({ timeout: 20000 });
  assert.deepEqual(await saves(), before);
  assert.deepEqual(errors, []);
  console.log('Field school passed · all eleven exercises, touch, keyboard, replay and save isolation');
} finally {
  await browser.close();
}
