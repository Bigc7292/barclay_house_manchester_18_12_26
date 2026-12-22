/** CPU-side view feedback; never a GPU presentation/completion guarantee. */
export type LowerGfInteractionStatus = 'loading' | 'moving' | 'ready' | 'error';

export function createLowerGfFeedback(publish: (status: LowerGfInteractionStatus) => void) {
  let status: LowerGfInteractionStatus = 'loading';
  let firstDraw = false;
  let disposed = false;
  let failed = false;
  let epoch = 0;
  publish(status);
  const set = (next: LowerGfInteractionStatus) => {
    if (status !== next) {
      status = next;
      publish(next);
    }
  };
  return {
    flightStarted() {
      if (disposed || failed) return;
      epoch++;
      if (firstDraw) set('moving');
    },
    frameToken(moving: boolean) {
      return { epoch, moving };
    },
    frameFinished(token: { epoch: number; moving: boolean }, currentlyMoving: boolean) {
      if (disposed || failed) return false;
      const isFirst = !firstDraw;
      firstDraw = true;
      set(token.epoch !== epoch || token.moving || currentlyMoving ? 'moving' : 'ready');
      return isFirst;
    },
    fail() {
      if (disposed) return;
      failed = true;
      set('error');
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      set('loading');
    },
  };
}
export function lowerGfWalkButton(status: LowerGfInteractionStatus, walk: boolean) {
  return {
    disabled: status !== 'ready',
    busy: status === 'loading' || status === 'moving',
    label: status === 'loading' ? 'Preparing…' : status === 'moving' ? 'Moving…' :
      status === 'error' ? '3D unavailable' : walk ? 'Exit Walk' : 'Walk',
  };
}
