import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const manifest = JSON.parse(readFileSync(resolve(root, 'scripts/art/episode01-animation-manifest.json'), 'utf8'));
let available = 0;
let missing = 0;
let provisional = 0;
let rejected = 0;

for (const asset of manifest.assets) {
  if (asset.status === 'missing') {
    if (asset.path) throw new Error(`Missing asset must not have a path: ${asset.id}`);
    missing++;
    continue;
  }
  if (!asset.path) throw new Error(`Non-missing asset requires path: ${asset.id}`);
  const file = resolve(root, asset.path);
  if (!existsSync(file)) throw new Error(`File missing on disk: ${asset.path}`);
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (asset.sha256 && digest !== asset.sha256) throw new Error(`Hash changed: ${asset.id}`);
  const meta = await sharp(file).metadata();
  if (asset.width && meta.width !== asset.width) throw new Error(`Width mismatch: ${asset.id}`);
  if (asset.height && meta.height !== asset.height) throw new Error(`Height mismatch: ${asset.id}`);
  if (typeof asset.alpha === 'boolean' && Boolean(meta.hasAlpha) !== asset.alpha) throw new Error(`Alpha mismatch: ${asset.id}`);
  if (asset.status === 'available') {
    if (asset.track === 'blink' || asset.track === 'breathing' || asset.track === 'gaze' || asset.track === 'head') {
      // Character acting frames that are available must not be silently treated as approved.
      if (asset.founderApproval) throw new Error(`Unexpected approval without founder record process: ${asset.id}`);
    }
    available++;
  } else if (asset.status === 'provisional') provisional++;
  else if (asset.status === 'rejected') rejected++;
  else throw new Error(`Unknown status: ${asset.id}`);
}

const tracks = {};
for (const asset of manifest.assets) {
  tracks[asset.track] ??= [];
  tracks[asset.track].push(asset.status);
}
for (const [track, statuses] of Object.entries(tracks)) {
  const active = statuses.length > 0 && statuses.every((s) => s === 'available');
  if (track === 'breathing' || track === 'gaze' || track === 'head' || track === 'expression' || track === 'foreground' || track === 'character') {
    if (active) throw new Error(`Track must not be active yet: ${track}`);
  }
  if ((track === 'blink' || track === 'environment' || track === 'fallback') && !active) {
    throw new Error(`Expected track active for review: ${track}`);
  }
}

console.log(`Animation manifest OK — available=${available} provisional=${provisional} rejected=${rejected} missing=${missing}`);
