import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const manifest = JSON.parse(readFileSync(resolve(root, 'scripts/art/episode01-manifest.json'), 'utf8'));
const approved = new Set();
for (const asset of manifest.assets) {
  const file = resolve(root, asset.path);
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (digest !== asset.sha256) throw new Error(`Changed asset requires new review: ${asset.path}`);
  const meta = await sharp(file).metadata();
  if (meta.width !== asset.width || meta.height !== asset.height || Boolean(meta.hasAlpha) !== asset.alpha) throw new Error(`Invalid image metadata: ${asset.path}`);
  if (asset.status === 'historical-demo-approval') {
    if (!asset.evidence) throw new Error(`Missing historical approval evidence: ${asset.path}`);
    approved.add('/' + asset.path.replace(/^public\//, ''));
  }
  for (const ref of asset.references ?? []) {
    const current = createHash('sha256').update(readFileSync(resolve(root, ref.path))).digest('hex');
    if (current !== ref.sha256) throw new Error(`Reference changed for ${asset.path}: ${ref.path}`);
  }
}
for (const file of ['src/domain/life/episode/ep01.ts', 'src/domain/life/visual/catalogue.ts']) {
  const code = readFileSync(resolve(root, file), 'utf8');
  for (const match of code.matchAll(/["'](\/journey-art\/[^"']+\.(?:jpg|png|webp))["']/g)) {
    if (!approved.has(match[1])) throw new Error(`Unapproved runtime art in ${file}: ${match[1]}`);
  }
}
console.log(`Verified ${manifest.assets.length} assets, reference hashes, dimensions/alpha and gameplay allowlist. New review assets remain unapproved.`);
