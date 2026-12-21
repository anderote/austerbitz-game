// Run after pack-regiment.mjs. Each browser gets a fresh campaign.
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
const live = process.env.DTW_GAME_URL;
for (const engine of [webkit, chromium]) {
  const browser = await engine.launch(engine === chromium ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    const page = await browser.newPage({
      viewport: { width: 768, height: 1024 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto((live || new URL('../dist/Austerbitz.html', import.meta.url).href) + '#battle-marengo');
    const game = live ? page.frameLocator('iframe[title="Austerbitz"]') : page;
    const button = (name) => game.locator(`[data-action="${name}"]:visible`).last();
    const group = button('touch-group');
    const front = button('touch-front');
    await group.tap();
    assert.equal(await group.getAttribute('aria-pressed'), 'true');
    await game.locator('#cards .unit:not(.chosen)').first().tap();
    assert.equal(await game.locator('#cards .chosen').count(), 2);
    await page.setViewportSize({ width: 1024, height: 700 });
    await front.tap();
    assert.equal(await front.getAttribute('aria-pressed'), 'true');
    if (engine === chromium) {
      const session = await page.context().newCDPSession(page);
      const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
      const span = () => game.locator('.field-flag:visible').evaluateAll(flags => {
        const y = flags.map(flag => flag.getBoundingClientRect().top);
        return Math.max(...y) - Math.min(...y);
      });
      const tilt = async (start, step) => {
        for (let i = 0; i <= 8; i++) {
          const y = start + step * i;
          await touch(i ? 'touchMove' : 'touchStart', {x: 360, y, id: 0}, {x: 650, y, id: 1});
        }
        await touch('touchEnd');
        await page.waitForTimeout(300);
      };
      const original = await span();
      await tilt(310, -10);
      const overhead = await span();
      await tilt(230, 10);
      const restored = await span();
      assert.ok(overhead > original && restored < overhead, JSON.stringify({original, overhead, restored}));
      assert.equal(await front.getAttribute('aria-pressed'), 'true');
      await touch('touchStart', { x: 310, y: 260 });
      await touch('touchMove', { x: 405, y: 260 });
      await touch('touchMove', { x: 605, y: 280 });
      await touch('touchEnd');
      await game.locator('[data-action="touch-front"][aria-pressed="false"]').waitFor();
    } else {
      await front.tap();
      await page.touchscreen.tap(405, 260);
    }
    await button('begin').tap();
    await button('pause').tap();
    for (const [width, height] of [
      [1024, 700],
      [820, 1180],
      [1180, 820],
      [768, 1024],
    ]) {
      await page.setViewportSize({ width, height });
      await game
        .locator('#hud')
        .evaluate(
          () =>
            new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
        );
      const rect = (selector) => game.locator(selector).boundingBox();
      const cards = await rect('#cards'),
        phase = await rect('#phase'),
        orders = await rect('#orders');
      assert.ok(
        cards.x + cards.width <= phase.x && orders.y + orders.height <= cards.y,
        JSON.stringify({ width, cards, orders, phase }),
      );
      const groups = game.locator('#orders .order-group');
      assert.deepEqual(await groups.evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-label'))),
        ['Formation', 'Combat', 'Abilities']);
      assert.deepEqual(await groups.locator('button').evaluateAll(buttons => buttons.filter(b => {
        const icon = b.querySelector('.icon')?.getBoundingClientRect();
        return !icon?.width || b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1;
      }).map(b => b.dataset.action)), []);
      assert.ok(orders.height <= 138, 'Orders should fit in two rows');
      for (const key of ['line', 'column', 'square', 'fire', 'melee', 'bayonet', 'brace', 'halt', 'priority']) {
        const box = await rect(`#orders [data-action="${key}"]`);
        assert.ok(box && box.x >= 0 && box.x + box.width <= width && box.height >= 40, key);
      }
      assert.ok((await button('pause').boundingBox()).height >= 40);
    }
    const fireMode = await button('fire').innerText();
    await button('fire').tap();
    assert.notEqual(await button('fire').innerText(), fireMode);
    await button('melee').tap();
    await game.locator('#orders [data-action="melee"][aria-pressed="true"]').waitFor();
    await button('square').tap();
    await button('line').tap();

    // Exercise the actual aiming flow without touching an existing player's save.
    await page.goto('about:blank');
    await page.goto((live || new URL('../dist/Austerbitz.html', import.meta.url).href) + '#classic');
    await button('begin').waitFor();
    await game.locator('#cards').evaluate(() => {
      const key = 'austerblitz.regiment.1.campaign';
      const campaign = JSON.parse(localStorage.getItem(key));
      campaign.companies[1].gear.torches = 1;
      localStorage.setItem(key, JSON.stringify(campaign));
    });
    await page.reload();
    await button('begin').tap();
    await button('pause').tap();
    await game.locator('#cards [data-action="select:0"]').tap();
    assert.equal(await button('torch').count(), 0);
    await game.locator('#cards [data-action="select:1"]').tap();
    assert.equal(await game.locator('[aria-label="Abilities"] [data-action="torch"] .icon:visible').count(), 1);
    await button('torch').tap();
    assert.match(await button('torch').innerText(), /Cancel/);
    await button('torch').tap();
    assert.match(await button('torch').innerText(), /Torch/);
    await button('torch').tap();
    await page.touchscreen.tap(400, 440);
    await game.locator('#notice').filter({ hasText: 'Torch ordered' }).waitFor();
    assert.equal(await button('torch').getAttribute('aria-pressed'), 'false');
    assert.deepEqual(errors, []);
    console.log(engine.name(), 'passed');
  } finally {
    await browser.close();
  }
}
