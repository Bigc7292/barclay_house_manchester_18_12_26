import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// West-corner capture installs exact-signature owner-mark/red-index reviews, so
// it cannot run on a synthetic model. Candidate whitewalls2 parity with the
// standalone exterior path is by construction: classification, front scales,
// wall multipliers and roof/slab/plant values are imported from
// exteriorMasonry. Behaviour is covered in exteriorMasonry.test.ts; here we
// pin the sharing and the unchanged fixture-only west corrections.
const read = (name: string) =>
  readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const standalone = read('./exteriorMasonry.ts');
const west = read('./westCornerMasonryReview.ts');

test('west path shares the standalone whitewalls2 contract by import', () => {
  assert.match(west, /from '\.\/exteriorMasonry'/);
  for (const symbol of ['exteriorMasonryKind', 'installWallFinish', 'roofSlabPlantNoon'])
    assert.match(west, new RegExp(symbol), symbol);
  assert.match(west, /setCoreMasonryTime\(materials, time\)/);
  // No duplicated constants that could drift from the standalone path.
  assert.doesNotMatch(west, /0\.564|0\.638|frontScale|baseColorScale/);
});

test('front scales and wall multipliers are the contract values', () => {
  assert.match(standalone, /morning: \{ limestone: 0\.37, faience: 0\.41 \}/);
  assert.match(standalone, /noon: \{ limestone: 0\.31, faience: 0\.35 \}/);
  assert.match(standalone, /golden: \{ limestone: 0\.35, faience: 0\.39 \}/);
  assert.match(standalone, /night: \{ limestone: 1, faience: 1 \}/);
  assert.match(standalone, /concrete: \{ upper: concreteUpper, lower: \[0\.537, 0\.469, 0\.380\] \}/);
  assert.match(standalone, /canal: \{ upper: \[0\.555, 0\.462, 0\.390\], lower: \[0\.567, 0\.479, 0\.402\] \}/);
  assert.match(standalone, /rear: \{ upper: \[0\.558, 0\.464, 0\.393\], lower: \[0\.570, 0\.481, 0\.405\] \}/);
  assert.match(standalone, /smoothstep\(5\.5, 6\.1, vWallPos\.y\)/);
  // Canal classified separately from side/rear concrete.
  assert.match(standalone, /if \(\/\^MAT_Canal_Render\$\/\.test\(name\)\) return 'canal';/);
});

test('fixture-only west first-bay corrections are unchanged', () => {
  assert.match(west, /vec3 a=vec3\(1\.169,1\.199,1\.212\)/);
  assert.match(west, /vec3 a=vec3\(1\.413,1\.419,1\.420\)/);
  assert.match(west, /material\.color\.r\*1\.77, material\.color\.g\*1\.79, material\.color\.b\*1\.79/);
  assert.match(west, /west-lower-course-noon-v2/);
  assert.match(west, /west-upper-blue-noon-v1/);
});
