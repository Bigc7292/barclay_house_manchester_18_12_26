/** One pointer owns the LowerGF movement joystick until release, cancellation or blur. */
export function createLowerGfPointerOwner() {
  let active: number | null = null;
  return {
    claim(pointerId: number): boolean {
      if (active !== null) return false;
      active = pointerId;
      return true;
    },
    owns(pointerId: number): boolean {
      return active === pointerId;
    },
    reset(): number | null {
      const old = active;
      active = null;
      return old;
    },
  };
}
