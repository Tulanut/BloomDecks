import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');

const REQUIRED_FILES = [
  '.nojekyll',
  'index.html',
  'styles.css',
  'engine.js',
  'importer.js',
  'kalimba.js',
  'tree-art.js',
  'app.js',
  'src/assets/tree/index.js',
  'src/assets/tree/stage-1.png',
  'src/assets/tree/stage-2.png',
  'src/assets/tree/stage-3.png',
  'src/assets/tree/stage-4.png',
  'src/assets/tree/stage-5.png'
];

for (const rel of REQUIRED_FILES) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required static asset: ${rel}`);
  }
  if (rel.endsWith('.png') && fs.statSync(full).size < 1024) {
    throw new Error(`Image asset appears empty or corrupt: ${rel}`);
  }
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const ref of ['styles.css', 'engine.js', 'importer.js', 'app.js']) {
  if (!html.includes(ref)) {
    throw new Error(`index.html does not reference expected relative asset: ${ref}`);
  }
}

const assetBarrel = fs.readFileSync(path.join(root, 'src/assets/tree/index.js'), 'utf8');
for (let i = 1; i <= 5; i++) {
  if (!assetBarrel.includes(`./stage-${i}.png`)) {
    throw new Error(`src/assets/tree/index.js missing stage-${i}.png export`);
  }
}

fs.rmSync(dist, { recursive: true, force: true });
for (const rel of REQUIRED_FILES) {
  const src = path.join(root, rel);
  const dest = path.join(dist, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

console.log(`OK: Built static GitHub Pages bundle in dist/ (${REQUIRED_FILES.length} verified files)`);
