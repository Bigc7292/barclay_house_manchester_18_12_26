/** One physical press owns a held walk control until release or cancellation. */
export function createWalkPress(now = () => performance.now()) {
  let owner: { id: number; element: HTMLElement; started: number } | null = null;

  function clear(current: NonNullable<typeof owner>) {
    owner = null; // Capture loss can fire when releasing: never end a later press.
    if (current.element.hasPointerCapture(current.id)) {
      current.element.releasePointerCapture(current.id);
    }
  }

  return {
    begin(id: number, element: HTMLElement) {
      if (owner) return false;
      owner = { id, element, started: now() };
      try {
        element.setPointerCapture(id);
      } catch {
        owner = null;
        return false;
      }
      return true;
    },
    settle(id: number, element: HTMLElement, cancelled: boolean) {
      const current = owner;
      if (!current || current.id !== id || current.element !== element) return null;
      const tap = !cancelled && now() - current.started < 160;
      clear(current);
      return { tap };
    },
    cancel() {
      if (owner) clear(owner);
    },
  };
}
