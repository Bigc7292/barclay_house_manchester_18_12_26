/** Only the static directional sun shadow is cached; other lights remain untouched. */
export function configureLowerGfSunShadow(
  shadow: { autoUpdate: boolean; needsUpdate: boolean },
  enabled: boolean,
) {
  if (enabled) {
    shadow.autoUpdate = false;
    shadow.needsUpdate = true;
  }
  return () => {
    if (enabled) shadow.needsUpdate = true;
  };
}

/** Includes the final exact snap in animateCurtains (its return value omits that snap). */
export function lowerGfCurtainFrameMoves(
  handles: readonly { open: boolean; panels: readonly { curFactor: number }[] }[],
): boolean {
  return handles.some(({ open, panels }) =>
    panels.some(({ curFactor }) => curFactor !== (open ? 1 : 0)),
  );
}
