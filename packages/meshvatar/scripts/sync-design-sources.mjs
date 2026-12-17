import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = resolve(packageRoot, '../../src/models');
const designRoot = resolve(packageRoot, 'models/designs');
const names = ['types.ts', 'limb-designs.ts', 'torso-designs.ts', 'face-designs.ts', 'head-shell-designs.ts', 'antenna-ear-designs.ts'];

await mkdir(designRoot, { recursive: true });
for (const name of names) {
  const source = await readFile(resolve(sourceRoot, name), 'utf8');
  const withNodeExtensions = source.replace(/(from\s+['"])(\.{1,2}\/[^'"]+?)(['"])/g, (_match, before, path, after) => `${before}${path.endsWith('.js') ? path : `${path}.js`}${after}`);
  await writeFile(resolve(designRoot, name), withNodeExtensions);
}
