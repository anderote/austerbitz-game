import { build } from 'vite';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dir = resolve(root, 'dist');
const lan = process.argv.includes('--lan');
const solo = lan || process.argv.includes('--solo');
const { output } = await build({
  root,
  define: {
    'import.meta.env.VITE_LAN_CAMPAIGN': JSON.stringify(String(lan)),
    'import.meta.env.VITE_SOLO_ONLY': JSON.stringify(String(solo)),
  },
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: Infinity,
    rollupOptions: {
      input: resolve(root, 'src/regiment/main.ts'),
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});
const js = output.find((item) => item.type === 'chunk')?.code;
const css = output.find((item) => item.fileName.endsWith('.css'))?.source;
if (!js || !css || output.length !== 2) throw Error('Unexpected extra resources in offline build');
const read = (path) => readFile(resolve(root, path), 'utf8');
const icon = Buffer.from(await read('public/regiment.svg')).toString('base64');
const licenses = await Promise.all(
  ['three', 'fflate', '@fontsource/jersey-10'].map(
    async (pkg) => pkg + '\n' + (await read('node_modules/' + pkg + '/LICENSE')),
  ),
);
const html = (await read('regiment.html'))
  .replace('/regiment.svg', 'data:image/svg+xml;base64,' + icon)
  .replace('</head>', () => '<style>' + css + '</style>\n</head>')
  .replace(
    '<script type="module" src="/src/regiment/main.ts"></script>',
    () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>\n',
  )
  .replace(
    '</body>',
    () => '<script type="text/plain" id="notices">' + licenses.join('\n\n') + '</script>\n</body>',
  );
await mkdir(dir, { recursive: true });
const target = resolve(dir, lan ? 'lan/campaign.html' : solo ? 'Austerbitz-solo.html' : 'Austerbitz.html');
async function replaceGame(file) {
  // A refresh during compilation should still receive a complete game.
  const next = file + '.' + process.pid + '.tmp';
  await writeFile(next, html);
  await rename(next, file);
}
await replaceGame(target);
if (process.argv.includes('--preview')) {
  const preview = resolve(dir, 'regiment-preview');
  await mkdir(preview, { recursive: true });
  await replaceGame(resolve(preview, 'campaign.html'));
}
console.log('Offline campaign built at', target);
