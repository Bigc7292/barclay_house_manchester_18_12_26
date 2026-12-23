import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createLowerGfTrace } from './lowerGfTrace';

test('local trace uses aligned monotonic event IDs and bounded chronological history', () => {
  let t = 3;
  const log = createLowerGfTrace(2, () => t);
  t = 4; log.event('input', { joyX: 0.2 });
  t = 7; log.event('release', { trusted: true });
  t = 9; log.event('tick', { rawDtMs: 200, dtMs: 140 });
  assert.deepEqual(log.snapshot(), { createdAt: 3, total: 3, dropped: 1, events: [
    { id: 2, kind: 'release', t: 7, trusted: true },
    { id: 3, kind: 'tick', t: 9, rawDtMs: 200, dtMs: 140 },
  ] });
});

test('snapshot and fields copies cannot mutate retained primitive samples', () => {
  const log = createLowerGfTrace(1, () => 2);
  const fields = { velocityX: 1, id: 1000 };
  log.event('motion', fields);
  fields.velocityX = 99;
  const first = log.snapshot();
  first.events[0].velocityX = 7;
  assert.equal(log.snapshot().events[0].velocityX, 1);
  assert.equal(log.snapshot().events[0].id, 1);
  assert.throws(() => createLowerGfTrace(0));
});
