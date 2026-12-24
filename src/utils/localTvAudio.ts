export type LocalAudioState = 'empty' | 'ready' | 'starting' | 'playing' | 'error';

type LocalPlayer = Pick<HTMLAudioElement, 'src' | 'currentTime' | 'play' | 'pause' | 'load' | 'onended' | 'onerror' | 'removeAttribute'>;
interface AudioDeps {
  createPlayer: () => LocalPlayer;
  createUrl: (file: File) => string;
  revokeUrl: (url: string) => void;
  onState: (state: LocalAudioState) => void;
}

export function localTvAudioRequested(search: string) {
  const v = new URLSearchParams(search).getAll('g13Audio');
  return v.length === 1 && v[0] === '1';
}

/** Local only: no network, upload, storage, bundled audio, generated audio or autoplay. */
export function createLocalTvAudio(deps: AudioDeps) {
  let player: LocalPlayer | null = null;
  let url: string | null = null;
  let generation = 0;
  let state: LocalAudioState = 'empty';
  const publish = (next: LocalAudioState) => { state = next; deps.onState(next); };
  const stop = () => {
    generation++;
    if (player) { player.pause(); try { player.currentTime = 0; } catch {} }
    publish(url ? 'ready' : 'empty');
  };
  const clear = () => {
    generation++;
    if (player) {
      player.onended = null; player.onerror = null;
      player.pause(); player.removeAttribute('src'); player.load(); player = null;
    }
    if (url) deps.revokeUrl(url);
    url = null;
    publish('empty');
  };
  const select = (file: File) => {
    clear();
    if (!file.size || !(file.type.startsWith('audio/') || (!file.type && /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(file.name)))) {
      publish('error'); return false;
    }
    try {
      player = deps.createPlayer();
      url = deps.createUrl(file);
      const owner = player;
      owner.src = url;
      owner.onended = () => { if (player === owner) stop(); };
      owner.onerror = () => { if (player === owner) { stop(); publish('error'); } };
      publish('ready');
      return true;
    } catch { clear(); publish('error'); return false; }
  };
  const toggle = async () => {
    if (state === 'playing' || state === 'starting') { stop(); return; }
    if (!player || !url) return;
    const owner = player, token = ++generation;
    publish('starting');
    try {
      await owner.play();
      if (generation === token && owner === player) publish('playing');
      else if (owner !== player || state === 'empty' || state === 'ready') owner.pause();
    } catch {
      if (generation === token && owner === player) { stop(); publish('error'); }
    }
  };
  return { select, toggle, stop, clear, getState: () => state };
}
