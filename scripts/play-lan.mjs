import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import assert from 'node:assert/strict';
import { once } from 'node:events';
const dir = mkdtempSync(tmpdir() + '/two-regiments-');
const host = spawn(process.execPath, ['--import', 'tsx', 'scripts/lan.ts'], {
  env: { ...process.env, PORT: '1813', LAN_SAVE_DIR: dir, LAN_BIND: '127.0.0.1' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
try {
  await Promise.race([
    once(host.stdout, 'data'),
    once(host, 'exit').then(() => {
      throw Error('Host failed');
    }),
  ]);
  const read = () => JSON.parse(readFileSync(dir + '/campaign.json', 'utf8'));
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
  });
  try {
    const errors = [];
    const [a, b] = await Promise.all(
      read().keys.map(async (key) => {
        const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
        p.on('console', m => { if (m.type() === 'error') console.error(m.text().replace(/[a-f0-9]{32}/g,'…').slice(0,220)); });
        p.on('pageerror', (e) => {
          console.log(e);
          errors.push(e);
        });
        p.on('response', (r) => {
          if (r.status() >= 400) console.log(r.status(),r.request().method(),r.request().postDataJSON()?.kind);
        });
        p.setDefaultTimeout(120000);
        await p.goto('http://127.0.0.1:1813/#' + key, { waitUntil: 'domcontentloaded' });
        await p.waitForSelector('h1');
        return p;
      }),
    );
    const click = (p, kind, key) =>
      p
        .locator('[data-kind="' + kind + '"]' + (key ? '[data-key="' + key + '"]' : ''))
        .filter({ visible: true })
        .first()
        .click();
    console.log('camp');
    await a.screenshot({ path: dir + '/camp.png' });
    console.log(dir);
    await click(a, 'build', 'school');
    await a.getByText('110 crowns').waitFor();
    await click(b, 'skill', 'watch');
    await b.getByText(/Lookouts ✓/).waitFor();
    assert.equal(read().army.camps[1].cash, 160);
    assert.equal(read().army.c.companies[0].training, undefined);
    await Promise.all([click(a, 'ready'), click(b, 'ready')]);
    await a.waitForSelector('#mission');
    await b.waitForSelector('#mission');
    console.log('deploy');
    await click(a, 'art');
    await b.keyboard.press('Tab');
    assert.equal(await b.locator('[data-kind=ink].active').count(), 0);
    assert.equal(await a.locator('[data-kind=ink].active').count(), 1);
    await a.keyboard.press('1');
    const cards = a.locator('.roster button');
    assert.ok(await a.locator('.roster button.active').count() > 1);
    await cards.nth(4).click();
    await cards.nth(1).click({ modifiers: ['Shift'] });
    assert.equal(await a.locator('.roster button.active').count(), 4);
    await a.keyboard.press('F1');
    await a.keyboard.down('Shift');
    await a.keyboard.press('F2');
    await a.keyboard.up('Shift');
    await a.getByText('2 companies').waitFor();
    await a.mouse.click(500, 410);
    await click(b, 'ping');
    await b.mouse.click(540, 400);
    await click(b, 'fire', 'hold');
    await b.waitForSelector('[data-key="hold"].active');
    await a.screenshot({ path: dir + '/deploy.png' });
    await Promise.all([click(a, 'ready'), click(b, 'ready')]);
    await a.waitForSelector('[data-kind=pause]');
    await b.waitForFunction(() => document.querySelector('#mission').textContent.match(/(\d+) s/)[1] >= 2);
    console.log('fight', await a.locator('#mission').innerText());
    await a.keyboard.press('.');
    await b.locator('#status').filter({hasText:/2×/}).waitFor();
    await b.keyboard.press(',');
    await a.locator('#status').filter({hasText:/1×/}).waitFor();
    await click(b, 'pause');
    await a.getByText(/Paused by/).waitFor();
    await a.reload({ waitUntil: 'domcontentloaded' });
    await a.waitForSelector('[data-kind=pause]');
    await click(b, 'pause');
    await a.waitForFunction(() => document.querySelector('#mission').textContent.match(/(\d+) s/)[1] >= 4);
    await b.close();
    await a.getByText(/Waiting for/).waitFor();
    assert.deepEqual(errors, []);
    console.log('LAN smoke passed');
  } finally {
    await browser.close();
  }
} finally {
  host.kill();
}
