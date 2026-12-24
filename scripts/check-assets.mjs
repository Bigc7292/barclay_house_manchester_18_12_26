#!/usr/bin/env node
// Zero-404 guard: every manifest asset must exist in public/ with exact bytes+sha256.
// Usage: node scripts/check-assets.mjs [--live https://origin]
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(join(root, 'docs/qa/interior-asset-manifest.json'), 'utf8'));
const liveIdx = process.argv.indexOf('--live');
const live = liveIdx >= 0 ? process.argv[liveIdx + 1] : null;
let fail = 0;
for (const a of manifest.assets) {
  if (live) {
    const r = await fetch(live + a.path);
    if (!r.ok) { console.error(`LIVE ${r.status} ${a.path}`); fail++; continue; }
    const buf = Buffer.from(await r.arrayBuffer());
    const hash = createHash('sha256').update(buf).digest('hex');
    if (buf.length !== a.bytes || hash !== a.sha256) { console.error(`LIVE-DRIFT ${a.path}`); fail++; }
  } else {
    const p = join(root, 'public', a.path);
    if (!existsSync(p)) { console.error(`MISSING ${a.path}`); fail++; continue; }
    const buf = readFileSync(p);
    const hash = createHash('sha256').update(buf).digest('hex');
    if (buf.length !== a.bytes || hash !== a.sha256) { console.error(`DRIFT ${a.path}`); fail++; }
  }
}
console.log(`check-assets: ${manifest.assets.length} assets, ${fail} failures${live ? ' (live ' + live + ')' : ''}`);
process.exit(fail ? 1 : 0);
