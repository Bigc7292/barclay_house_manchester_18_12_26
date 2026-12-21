import assert from 'node:assert/strict';
import test from 'node:test';
import { makeFinishCache } from './finishCache';

test('finish transport failure coalesces, cools down and retries successfully', async () => {
  let time = 0;
  let attempts = 0;
  const get = makeFinishCache(async (_: string) => {
    if (++attempts === 1) throw new Error('transient network failure');
    return 'decoded';
  }, 15_000, () => time);
  const first = get('tile');
  assert.strictEqual(get('tile'), first);
  assert.equal(await first, null);
  time = 14_999;
  assert.strictEqual(get('tile'), first);
  time = 15_000;
  assert.equal(await get('tile'), 'decoded');
  time = 30_000;
  assert.equal(await get('tile'), 'decoded');
  assert.equal(attempts, 2);
});
