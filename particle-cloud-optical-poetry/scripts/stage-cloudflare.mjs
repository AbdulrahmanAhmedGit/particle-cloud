import { copyFile, cp, mkdir, rm } from 'node:fs/promises';

const source = new URL('../dist/', import.meta.url);
const staging = new URL('../build/cloudflare/', import.meta.url);
const exhibit = new URL('particle-cloud/', staging);

await rm(staging, { recursive: true, force: true });
await mkdir(new URL('ar/', exhibit), { recursive: true });

// Publish only the exhibition's built bundles and visitor-facing downloads.
await Promise.all([
  ...['graphics', 'legal', 'paper', 'research'].map((name) =>
    cp(new URL(name, source), new URL(name, exhibit), { recursive: true }),
  ),
  cp(new URL('assets/', source), new URL('assets/', exhibit), {
    recursive: true,
    filter: (path) => !path.split(/[\\/]/).includes('aistudio'),
  }),
  ...['index.html', 'particle-mark.svg'].map((name) =>
    copyFile(new URL(name, source), new URL(name, exhibit)),
  ),
  copyFile(new URL('index.html', source), new URL('ar/index.html', exhibit)),
]);
