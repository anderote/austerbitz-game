// Follow the orchestra through the packaged, offline campaign. Observe real
// AudioBufferSourceNodes so a caption change alone cannot pass this test.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

const native = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(native) ? native : undefined),
  args: process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : [],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.setDefaultTimeout(9000);
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await p.addInitScript(() => {
    const voices = (window.voices = []);
    const studio = (window.studio = { takes: 0, complete: false, loops: [], durations: [] });
    const WorkerType = Worker;
    window.Worker = class extends WorkerType {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', ({ data }) => {
          if (!data) studio.complete = true;
          else if (data?.data instanceof Float32Array) studio.takes++;
        });
      }
    };
    const prototype = AudioBufferSourceNode.prototype;
    const start = prototype.start;
    prototype.start = function (...args) {
      if (this.buffer?.sampleRate === 24000) {
        const duration = +this.buffer.duration.toFixed(2);
        studio.durations.push(duration);
        if (this.loop) {
          studio.loops.push(duration);
          this.addEventListener('ended', () => studio.loops.splice(studio.loops.indexOf(duration), 1));
        }
      }
      if (this.buffer?.duration > 45) {
        const meter = this.context.createAnalyser();
        this.connect(meter);
        const entry = { duration: this.buffer.duration, loop: this.loop, peak: 0, playing: true };
        voices.push(entry);
        const samples = new Float32Array(meter.fftSize);
        const tick = setInterval(() => {
          meter.getFloatTimeDomainData(samples);
          entry.peak = Math.max(entry.peak, ...samples);
        }, 100);
        this.addEventListener('ended', () => {
          clearInterval(tick);
          entry.playing = false;
        });
      }
      return start.apply(this, args);
    };
  });
  const click = (id) =>
    p
      .locator('[data-action="' + id + '"]:visible')
      .last()
      .click();
  const key = (k) => p.keyboard.press(k);
  const playing = () => p.evaluate(() => window.voices.filter((v) => v.playing));
  const hear = async (label, previous, { duration, loop = false } = {}) => {
    await p.waitForFunction(
      (n) =>
        window.voices.length > n &&
        window.voices.at(-1).peak > 0.01 &&
        window.voices.filter((v) => v.playing).length === 1,
      previous,
    );
    const [voice] = await playing();
    assert.equal(voice.loop, loop);
    if (duration) assert.ok(Math.abs(voice.duration - duration) < 1, label + ' played ' + voice.duration);
    console.log(label, voice.duration.toFixed(1) + 's', loop ? 'repeat' : '');
    return p.evaluate(() => window.voices.length);
  };
  await p.context().setOffline(true);
  await p.goto(new URL('../dist/Austerbitz.html#grand', import.meta.url).href);
  await p.locator('.grand-desk').waitFor({ timeout: 20000 });
  await click('chart-size');
  let count = await hear('Campaign map', 0);
  await click('camp');
  await click('camp-tab:research');
  count = await hear('Camp', count, { duration: 86 });
  await click('research-branch:6');
  await click('camp-deploy');
  count = await hear('Deployment', count, { duration: 92 });
  await key('Shift+M');
  const label = p.locator('#programme-name');
  await label.filter({ hasText: /Deployment/ }).waitFor();
  const track = p.locator('#playing');
  assert.equal(await track.textContent(), 'Premier appel');
  await click('music-step:1');
  count = await hear('Next', count, { duration: 68 });
  assert.equal(await track.textContent(), 'Les éclaireurs');
  await click('music-step:-1');
  count = await hear('Previous', count, { duration: 92 });
  await click('piece:24');
  count = await hear('Chosen piece', count, { duration: 88, loop: true });
  assert.equal(await track.textContent(), 'La lettre');
  await key('Escape');
  await click('begin');
  await key(';');
  await key('Shift+M');
  await p.waitForTimeout(900);
  assert.equal(await p.evaluate(() => window.voices.length), count);
  assert.equal(await label.textContent(), 'Repeat one');
  await click('piece:-1');
  count = await hear('Battle', count);
  assert.match(await label.textContent(), /^Battle ·/);
  await click('music');
  await p.waitForFunction(() => window.voices.every((v) => !v.playing));
  assert.equal(await track.textContent(), 'Music off');
  await click('music');
  await p.goto('about:blank');
  await p.goto(new URL('../dist/Austerbitz.html#russia', import.meta.url).href);
  await p.locator('[data-action="chart-size"]:visible').waitFor({ timeout: 20000 });
  await click('chart-size');
  count = await hear('Russia · map', 0);
  await click('camp');
  count = await hear('Russia · Dnieper camp', count, { duration: 84 });
  await p.waitForFunction(
    () => window.studio.complete && [5.8, 5.1].every((v) => window.studio.loops.includes(v)),
  );
  const studio = await p.evaluate(() => window.studio);
  assert.equal(studio.takes, 41);
  console.log('Offline worker', studio.takes, 'takes, camp loops', studio.loops);
  await click('camp-deploy');
  count = await hear('Russia · on the road', count, { duration: 96 });
  await click('begin');
  await key(';');
  count = await hear('Russia · Smolensk', count, { duration: 88 });
  await key('Shift+M');
  assert.equal(await track.textContent(), 'Sous les clochers');
  await click('piece:28');
  count = await hear('Russia · Medyn', count, { duration: 64, loop: true });
  assert.equal(await track.textContent(), 'Les chasseurs de Medyn');
  await click('piece:29');
  count = await hear('Russia · Berezina', count, { duration: 99, loop: true });
  assert.equal(await track.textContent(), 'Les ponts de la Bérézina');
  await p.waitForFunction(() => !window.studio.loops.includes(5.1));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
