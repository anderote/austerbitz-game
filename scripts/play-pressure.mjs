// Optional stress check. Timing varies by machine and is reported rather than
// used as a release gate. Retention checks compare the same scene after warmup.
import { build } from 'vite';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const { output } = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    assetsInlineLimit: Infinity,
    rollupOptions: {
      input: 'scripts/pressure-workload.mjs',
      preserveEntrySignatures: 'strict',
      output: { format: 'iife', name: 'pressure', inlineDynamicImports: true },
    },
  },
});
const script = output.find((file) => file.type === 'chunk').code;
const localChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(localChrome) ? localChrome : undefined),
  args:
    process.platform === 'darwin' ? ['--enable-gpu', '--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
});
const errors = [];
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 740 } });
  p.on('pageerror', (e) => errors.push(e.message));
  const cdp = await p.context().newCDPSession(p);
  async function heap() {
    await cdp.send('HeapProfiler.collectGarbage');
    const { usedSize, backingStorageSize } = await cdp.send('Runtime.getHeapUsage');
    return { heapMiB: Math.round(usedSize / 1048576), backingMiB: Math.round(backingStorageSize / 1048576) };
  }
  await p.setContent(
    '<body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas></body>',
  );
  await p.addScriptTag({ content: script });
  const scenes = ['Valmy', 'Waterloo', 'Naples', 'Jena', 'Austerlitz', 'Eylau'];
  const previous = new Map();
  for (let cycle = 0; cycle < 3; cycle++) {
    for (const name of scenes) {
      const stats = await p.evaluate((s) => pressure.load(s), name);
      const next = { ...stats, ...(await heap()) };
      if (cycle === 2) {
        const before = previous.get(name);
        for (const key of Object.keys(stats)) assert.equal(next[key], before[key], name + ' retained ' + key);
        console.log(name, next);
      }
      previous.set(name, next);
    }
  }
  await p.evaluate(() => pressure.load());
  const history = [];
  for (let i = 0; i < 12; i++) {
    history.push({ ...(await p.evaluate(() => pressure.surge())), ...(await heap()) });
  }
  console.table(history);
  assert.equal(history.at(-1).seconds, 288);
  assert.ok(Math.max(...history.map((r) => r.enemies)) > 3000, 'Did not reach stress load');
  const mass = await p.evaluate(() => pressure.grandBattle());
  console.log('Jena', mass);
  assert.ok(mass.peak >= 9000, 'Did not reach grand battle load');
  const save = await p.evaluate(() => pressure.largeCamp());
  await p.close();

  const camp = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  camp.on('pageerror', (e) => errors.push(e.message));
  await camp.addInitScript((value) => {
    localStorage.setItem('austerblitz.regiment.1.grand', value);
    const proto = WebGL2RenderingContext.prototype;
    window.live = {};
    for (const resource of ['Texture', 'Buffer', 'Framebuffer', 'Program']) {
      live[resource] = 0;
      for (const [op, delta] of [
        ['create', 1],
        ['delete', -1],
      ]) {
        const fn = proto[op + resource];
        proto[op + resource] = function (...args) {
          const result = fn.apply(this, args);
          if (op === 'create' ? result : args[0]) live[resource] += delta;
          return result;
        };
      }
    }
  }, save);
  await camp.goto(new URL('../dist/Austerbitz.html#grand', import.meta.url).href);
  const action = (name) => camp.locator('[data-action="' + name + '"]:visible').last();
  async function click(id) {
    const t = await camp.evaluate(() => performance.now());
    await action(id).click();
    return camp.evaluate(async (start) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return Math.round(performance.now() - start);
    }, t);
  }
  await camp.locator('.grand-desk').waitFor();
  await click('camp');
  await camp.waitForSelector('#camp-art');
  const visit = async () => {
    await click('camp-deploy');
    if (await action('pick-apply').count()) await click('pick-apply');
  };
  const sequence = [];
  for (let i = 0; i < 12; i++) {
    await visit();
    const returnMs = await click('camp');
    await camp.waitForSelector('#camp-art');
    sequence.push({ returnMs, ...(await camp.evaluate(() => live)) });
  }
  console.table(sequence);
  const last = sequence.at(-1);
  for (const key of ['Texture', 'Buffer', 'Framebuffer', 'Program']) {
    assert.ok(last[key] <= sequence[4][key], 'Camp retained ' + key);
  }
  await visit();
  await click('begin');
  await camp.waitForSelector('#dead');
  await camp.waitForFunction((n) => live.Framebuffer < n, last.Framebuffer, { timeout: 5000 });
  console.log('Combat', await camp.evaluate(() => live));
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
