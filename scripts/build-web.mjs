/*
 * Copies the website into dist/ so Tauri can bundle it.
 * The app itself stays plain HTML/CSS/JS with no bundler — this only mirrors files.
 */
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

const FILES = [
  'index.html',
  'widget.html',
  'manifest.webmanifest',
  'sw.js',
  'icon.svg',
  'css',
  'js',
  'icons'
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const name of FILES) {
  const from = join(root, name);
  try {
    await stat(from);
  } catch {
    console.warn(`Skipping missing ${name}`);
    continue;
  }
  await cp(from, join(dist, name), { recursive: true });
}

console.log(`Web assets copied to ${dist}`);
