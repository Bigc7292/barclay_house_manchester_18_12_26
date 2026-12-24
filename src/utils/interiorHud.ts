// Independent opt-in review; never changes Building or Maps.
export const INTERIOR_HUD_RESET_EVENT = 'interior-hud-input-reset';

export function interiorHudRequested(search: string): boolean {
  const flags = new URLSearchParams(search).getAll('interiorHud');
  return flags.length === 1 && flags[0] === '1';
}

export function interiorHudShortcutAllowed(event: Pick<KeyboardEvent, 'code' | 'repeat' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'isComposing' | 'defaultPrevented'>, editing: boolean, dialogOpen: boolean): boolean {
  return event.code === 'KeyH' && !event.repeat && !event.altKey && !event.ctrlKey &&
    !event.metaKey && !event.shiftKey && !event.isComposing && !event.defaultPrevented && !editing && !dialogOpen;
}
