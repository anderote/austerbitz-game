import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const url = process.argv[2] || pathToFileURL(resolve('dist/regiment-preview/atlas.html')).href;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', (e) => {
    console.error(p.url(), e.stack);
    errors.push(e.message);
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(7500);
  await p.goto(url);
  await p.locator('.pin').first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  const routes = await p.evaluate(() => chapters.flatMap((c) => c.fields.map((f) => f.id)));
  assert.deepEqual(
    routes,
    Array.from({ length: 180 }, (_, i) => i),
  );
  const result = await p.evaluate(() => {
    const names = [];
    const tasks = ['hold', 'signal', 'escort', 'forage', 'screen', 'colours', 'recon'];
    for (const f of all) {
      showChapter(byKey(f.chapter), f.index);
      if (
        !document.querySelector('.brief').innerText.includes(f.name) &&
        !document.querySelector('.brief').textContent.includes(f.name)
      )
        throw Error(f.name);
      if (f.engagement && !find('.brief').textContent.includes(f.engagement[0]))
        throw Error('Missing engagement at ' + f.name);
      if (!f.practice || !find('.brief a[href$="#battle-' + f.practice + '"]'))
        throw Error('Missing practice link for ' + f.name);
      const namesShown = Array.from(document.querySelectorAll('.stages summary b'), (n) => n.textContent);
      if (namesShown.join('/') !== f.orders.map((o) => o.name).join('/')) throw Error('Orders ' + f.id);
      if (!find('.summary').textContent.includes(byKey(f.chapter).law.name)) throw Error('Charter ' + f.id);
      if (!find('.reward').textContent.includes(f.outpost.reward)) throw Error('Outpost ' + f.id);
      if (
        !find('.reward p').textContent.includes(f.outpost.text) ||
        !tasks.includes(f.outpost.kind) ||
        (f.id < 6 && f.outpost.kind !== tasks[f.id]) ||
        find('.reward').textContent.includes('undefined')
      )
        throw Error('Assignment ' + f.id);
      if (!find('.footnote').textContent.includes(f.weather)) throw Error('Weather ' + f.id);
      if (document.querySelectorAll('.dot').length !== byKey(f.chapter).fields.length) throw Error(f.chapter);
      if (document.querySelector('.orders').scrollWidth > document.querySelector('.orders').clientWidth + 1)
        throw Error('Overflow ' + f.name);
      names.push(f.name);
    }
    return names.length;
  });
  assert.equal(result, 180);
  for (const width of [1440, 1024, 820, 768, 390, 360]) {
    await p.setViewportSize({ width, height: 810 });
    await p.goto(url + '#war');
    await p.locator('.pin').first().waitFor();
    await p.evaluate(() => showWorld());
    const overlaps = await p.evaluate(() => {
      const pins = Array.from(document.querySelectorAll('.pin')),
        issues = [];
      for (const [j, b] of pins.entries()) {
        const x = b.getBoundingClientRect();
        for (const a of pins.slice(0, j)) {
          const q = a.getBoundingClientRect();
          if (q.left < x.right && q.right > x.left && q.top < x.bottom && q.bottom > x.top)
            issues.push([a.textContent, b.textContent]);
        }
      }
      return issues;
    });
    if (overlaps.length) errors.push(width + 'px ' + JSON.stringify(overlaps));
    await p.locator('.country-pin[href="#italy/1"]').click();
    await p.locator('.dot.active').waitFor();
    assert.equal(
      await p
        .locator('.brief h2')
        .innerText()
        .then((s) => s.toLowerCase()),
      'montenotte',
    );
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await p.locator('.forward').click();
    await p.waitForURL(/italy\/2$/);
  }
  for (const width of [1400, 360]) {
    await p.setViewportSize({ width, height: 820 });
    await p.goto(url + '#russia/12');
    await p.locator('.plan').click();
    await p.waitForURL(/russia\/12\/plan$/);
    const sheet = p.locator('#field[open] canvas');
    await sheet.waitFor();
    assert.equal(await sheet.getAttribute('width'), '2400');
    assert.equal(await p.locator('[data-print="go"]').count(), 0);
    await p.locator('[data-print="sites"]').click();
    assert.match(await p.locator('.survey-key b').textContent(), /West crossing/);
    await sheet.focus();
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('=');
    assert.equal(await p.locator('[data-print="out"]').isEnabled(), true);
    assert.ok(p.url().endsWith('#russia/12/plan'));
    const [file] = await Promise.all([p.waitForEvent('download'), p.locator('[data-print="save"]').click()]);
    assert.equal(file.suggestedFilename(), 'field-149-berezina.png');
    await p.locator('.next-sheet').click();
    await p.waitForURL(/saxony\/1\/plan$/);
    await p.reload();
    await sheet.waitFor();
    assert.match(await p.locator('#field-title').innerText(), /Lützen/);
    await p.locator('.last-sheet').click();
    await p.waitForURL(/russia\/12\/plan$/);
    await p.locator('#field form button').click();
    await p.waitForURL(/russia\/12$/);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.locator('.watch-march').click();
    await p.waitForURL(/russia\/12\/trace$/);
    const slider = p.getByRole('slider', { name: 'Position along the march' });
    await slider.waitFor();
    assert.equal(await slider.getAttribute('max'), '34');
    assert.equal(await p.locator('[data-trace="play"]').textContent(), 'Play');
    await slider.focus();
    await p.keyboard.press('ArrowRight');
    await p.keyboard.press('ArrowRight');
    assert.equal(await slider.inputValue(), '2');
    assert.match(await p.locator('.trace-note small').textContent(), /Steady march · Wounded first/);
    assert.match(await p.locator('.trace-note span').textContent(), /37 recovered/);
    await p.keyboard.press('End');
    assert.deepEqual(await p.locator('.trace-stats strong').allTextContents(), [
      '1,058',
      '73',
      '635',
      '120',
      '264',
    ]);
    assert.match(await p.locator('.trace-note span').textContent(), /1,756 escorted across/);
    assert.ok(await p.locator('.trace-bar').evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.equal(await p.locator('.inbound').evaluate((el) => el.getBBox().width > 1000), true);
    await p.reload();
    await slider.waitFor();
    assert.equal(await slider.inputValue(), '0');
    await p.locator('[data-stop="3"]').click();
    assert.match(await slider.getAttribute('aria-valuetext'), /Borodino/);
    await p.keyboard.press('Escape');
    await p.waitForURL(/russia\/12$/);
    await p.locator('.trace-player').waitFor({ state: 'detached' });
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    await p.locator('.stages summary').first().click();
    assert((await p.locator('.stages details p').first().innerText()).includes('1,440 marchers'));
    await p.locator('[data-plate]').click();
    await p.locator('#strength[open]').waitFor();
    assert.equal(await p.locator('#strength svg a').count(), 12);
    assert((await p.locator('#strength').textContent()).includes('1,058 fit'));
    await p.keyboard.press('ArrowLeft');
    await p.waitForURL(/russia\/12$/);
    await p.getByLabel('Borodino orders').click();
    await p.waitForURL(/russia\/4$/);
    await p.locator('.brief h2').filter({ hasText: 'Borodino' }).waitFor();
    assert.equal(await p.locator('#strength').isVisible(), false);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await p.locator('[data-plate]').click();
    await p.keyboard.press('Escape');
    await p.locator('#strength').waitFor({ state: 'hidden' });
    await p.keyboard.press('ArrowRight');
    await p.waitForURL(/russia\/5$/);
  }
  await p.goto(url + '#war/hundred');
  await p.locator('.region .dot').first().waitFor();
  assert.equal(await p.locator('.region .dot').count(), 7);
  await p.getByRole('link', { name: /Paris.*Victory/ }).click();
  await p.waitForURL(/belgium\/paris$/);
  assert.match(await p.locator('.brief h2').innerText(), /Tuileries/);
  await p.locator('.plan').click();
  await p.waitForURL(/belgium\/paris\/plan$/);
  await p.locator('.survey-paper canvas').first().waitFor();
  assert.match(await p.locator('#field-title').innerText(), /180.*Tuileries/);
  await p.keyboard.press('Escape');
  await p.locator('.plate-links [href="#belgium/7"]').click();
  await p.waitForURL(/belgium\/7$/);
  await p.locator('.brief h2').filter({ hasText: /Loire/ }).waitFor();
  await p.goto(url + '#fields');
  await p.getByRole('searchbox').fill('Tuileries');
  assert.equal(await p.locator('#list a').count(), 1);
  await p.getByRole('searchbox').fill('bucaco');
  assert.equal(await p.locator('#list a').count(), 1);
  await p.getByRole('searchbox').fill('closed column');
  assert.equal(await p.locator('#list a').count(), 12);
  await p.getByRole('searchbox').fill('withdraw the rear guard');
  assert((await p.locator('#list').innerText()).toLowerCase().includes('berezina'));
  await p.goto(url + '#north/6');
  await p.locator('.forward').click();
  await p.waitForURL(/holland\/1$/);
  await p.locator('.previous').click();
  await p.waitForURL(/north\/6$/);
  await p.goto(url + '#orders');
  assert.equal(await p.locator('#itinerary section p a').count(), 180);
  await p.locator('.picker select').first().selectOption('138');
  await p.waitForURL(/orders\/138$/);
  await p.locator('.picker select').nth(1).selectOption('141');
  await p.waitForURL(/orders\/141$/);
  await p.reload();
  await p.locator('#itinerary section').first().waitFor();
  assert.equal(await p.locator('#itinerary h2').innerText(), 'Borodino');
  assert.equal(await p.locator('#itinerary section p a').count(), 40);
  assert.deepEqual(errors, []);
  console.log(
    'All 180 plans and orders, charters, field plan links and PNG, Russia plate and 35-step march, world pins, region links, search, postings and reload passed.',
  );
} finally {
  await browser.close();
}
