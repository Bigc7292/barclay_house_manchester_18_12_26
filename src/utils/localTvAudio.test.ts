import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalTvAudio, localTvAudioRequested } from './localTvAudio';

function fixture() {
  const calls: string[] = [];
  let resolve: () => void = () => {};
  const player = { src: '', currentTime: 0, onended: null, onerror: null,
    play: () => { calls.push('play'); return new Promise<void>(r => resolve=r); },
    removeAttribute: () => { calls.push('remove-src'); }, pause: () => { calls.push('pause'); }, load: () => { calls.push('load'); } };
  const ctrl = createLocalTvAudio({ createPlayer: () => player, createUrl: () => 'blob:mock',
    revokeUrl: u => calls.push('revoke:' + u), onState: s => calls.push(s) });
  // Metadata-only mock, not an audio file or generated audio.
  const file = { type: 'audio/mpeg', size: 123, name: 'authorized.mp3' } as File;
  return { ctrl, calls, file, player, resolve: () => resolve() };
}
test('local audio canary exact; selecting never autoplays', () => {
  const {ctrl,calls,file} = fixture();
  assert.equal(localTvAudioRequested('?g13Audio=1'),true);
  assert.equal(localTvAudioRequested('?g13Audio=1&g13Audio=1'),false);
  assert.equal(ctrl.select(file),true);
  assert.equal(ctrl.getState(),'ready');
  assert.ok(!calls.includes('play'));
});
test('explicit play then off stops and resets; clear revokes the blob', async () => {
  const {ctrl,calls,file,player,resolve} = fixture();
  ctrl.select(file); const pending=ctrl.toggle(); resolve(); await pending;
  assert.equal(ctrl.getState(),'playing');
  player.currentTime=8; await ctrl.toggle();
  assert.equal(player.currentTime,0); assert.equal(ctrl.getState(),'ready');
  ctrl.clear(); assert.ok(calls.includes('revoke:blob:mock'));
  assert.equal(ctrl.getState(),'empty');
});
test('pending playback cannot turn state on after room exit', async () => {
  const {ctrl,file,resolve} = fixture();
  ctrl.select(file); const pending=ctrl.toggle(); ctrl.clear(); resolve(); await pending;
  assert.equal(ctrl.getState(),'empty');
});
