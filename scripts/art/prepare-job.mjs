import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const jobs = JSON.parse(readFileSync(resolve(root, 'scripts/art/episode01-prompts.json'), 'utf8'));
for (const revision of JSON.parse(readFileSync(resolve(root, 'scripts/art/episode01-revisions.json'), 'utf8'))) jobs[revision.id] = revision;
const job = jobs[process.argv[2]];
if (!job) throw new Error('Choose a reference edit: blink, apartment, pawn, phoneV2, foodV2, pawnV3.');
if (!job.references.length) throw new Error('Canonical references are required. Text-only character generation is forbidden.');
const references = job.references.map((path) => ({ path, sha256: createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex') }));
console.log(JSON.stringify({ ...job, references, approval: null, mode: 'offline-reference-edit', note: 'No request sent. Use the available image tool, or the explicitly selected imagegen CLI workflow. Save a new version; never overwrite the master.' }, null, 2));
