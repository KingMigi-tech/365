import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const manifest = JSON.parse(readFileSync(resolve(root, 'scripts/art/episode01-manifest.json'), 'utf8'));
const approvedRuntime = new Set();
const approvedMasterHashes = new Set();

function publicUrl(assetPath) {
  return '/' + assetPath.replace(/^public\//, '');
}

for (const asset of manifest.assets) {
  const file = resolve(root, asset.path);
  const digest = createHash('sha256').update(readFileSync(file)).digest('hex');
  if (digest !== asset.sha256) throw new Error(`Changed asset requires new review: ${asset.path}`);
  const meta = await sharp(file).metadata();
  if (meta.width !== asset.width || meta.height !== asset.height || Boolean(meta.hasAlpha) !== asset.alpha) {
    throw new Error(`Invalid image metadata: ${asset.path}`);
  }
  for (const ref of asset.references ?? []) {
    const current = createHash('sha256').update(readFileSync(resolve(root, ref.path))).digest('hex');
    if (current !== ref.sha256) throw new Error(`Reference changed for ${asset.path}: ${ref.path}`);
  }

  if (asset.status === 'historical-demo-approval') {
    if (!asset.evidence) throw new Error(`Missing historical approval evidence: ${asset.path}`);
    approvedRuntime.add(publicUrl(asset.path));
  } else if (asset.status === 'founder-approved-gameplay') {
    const approval = asset.founderApprovalForNewAsset;
    if (!approval?.date || !approval?.statement || !approval?.scope || approval.hash !== asset.sha256) {
      throw new Error(`Incomplete founder approval record: ${asset.path}`);
    }
    if (approval.hash !== digest) throw new Error(`Approval hash does not match file: ${asset.path}`);
    approvedMasterHashes.add(asset.sha256);
  } else if (asset.status === 'runtime-derivative') {
    const derived = asset.derivedFrom;
    if (!derived?.masterPath || !derived?.masterSha256 || !derived?.approvalDate) {
      throw new Error(`Derivative missing master linkage: ${asset.path}`);
    }
    const master = manifest.assets.find((entry) => entry.path === derived.masterPath);
    if (!master || master.status !== 'founder-approved-gameplay') {
      throw new Error(`Derivative master is not founder-approved gameplay art: ${asset.path}`);
    }
    if (master.sha256 !== derived.masterSha256) {
      throw new Error(`Derivative master hash mismatch: ${asset.path}`);
    }
    if (!approvedMasterHashes.has(derived.masterSha256)) {
      throw new Error(`Derivative precedes verified master approval: ${asset.path}`);
    }
    approvedRuntime.add(publicUrl(asset.path));
  } else if (asset.status !== 'review-only') {
    throw new Error(`Unknown asset status: ${asset.path} (${asset.status})`);
  }
}

for (const file of ['src/domain/life/episode/ep01.ts', 'src/domain/life/visual/catalogue.ts']) {
  const code = readFileSync(resolve(root, file), 'utf8');
  for (const match of code.matchAll(/["'](\/journey-art\/[^"']+\.(?:jpg|png|webp))["']/g)) {
    if (!approvedRuntime.has(match[1])) throw new Error(`Unapproved runtime art in ${file}: ${match[1]}`);
  }
}

console.log(`Verified ${manifest.assets.length} assets, reference hashes, dimensions/alpha and gameplay allowlist (${approvedRuntime.size} runtime paths). Review-only assets remain excluded.`);
