import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// West-corner capture installs exact-signature owner-mark/red-index reviews, so
// it cannot run on a synthetic model. Parity with the standalone exterior path
// is therefore pinned at source level: identical tint constants, time scales
// and material-name classification in both modules. Behaviour (exact colours,
// Night restoration, untouched front/glass/roof) is covered behaviourally in
// exteriorMasonry.test.ts.
const read = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const standalone = read('./exteriorMasonry.ts');
const west = read('./westCornerMasonryReview.ts');

const pick = (source: string, pattern: RegExp) => {
  const lines = source.split('\n').filter(line => pattern.test(line)).map(line => line.trim());
  assert.ok(lines.length > 0, `no lines match ${pattern}`);
  return lines;
};

test('west-corner and standalone masonry tints/scales are identical', () => {
  for (const pattern of [
    /^type MasonryKind =/,
    /^const (renderTint|canalTint|slabTint):/,
    /^\s*(morning|noon|golden|night): \{ limestone:/,
    /return '(faience|limestone|canal|render|slab)';$/,
  ]) {
    assert.deepEqual(pick(west, pattern), pick(standalone, pattern), String(pattern));
  }
});

test('white-wall tints are the approved values and front scales are preserved', () => {
  for (const source of [standalone, west]) {
    assert.match(source, /const renderTint: \[number, number, number\] = \[0\.62, 0\.59, 0\.52\];/);
    assert.match(source, /const canalTint: \[number, number, number\] = \[0\.55, 0\.52, 0\.42\];/);
    // Front limestone/faience (incl. oriels and carved entrance relief) and
    // Night are untouched by the white-wall batch.
    assert.match(source, /morning: \{ limestone: 0\.37, faience: 0\.41,/);
    assert.match(source, /noon: \{ limestone: 0\.31, faience: 0\.35,/);
    assert.match(source, /golden: \{ limestone: 0\.35, faience: 0\.39,/);
    assert.match(source, /night: \{ limestone: 1, faience: 1, render: renderTint, canal: canalTint, slab: slabTint \},/);
    assert.match(source, /Burmantofts\[ _\]\|F04 carved faience/);
    assert.match(source, /MAT_Facade_Limestone\$\|Portland\[ _\]stone/);
    // Canal material is classified separately from side/rear render.
    assert.match(source, /if \(\/\^MAT_Canal_Render\$\/\.test\(name\)\) return 'canal';/);
    assert.doesNotMatch(source, /Concrete_block[^']*MAT_Canal_Render/);
  }
});
