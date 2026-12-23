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
    /** A move without live capture must stop the owner even if the lost event was absent. */
    motion(pointerId: number, hasCapture: boolean): 'ignore' | 'move' | 'reset' {
      if (active !== pointerId) return 'ignore';
      return hasCapture ? 'move' : 'reset';
    },
    reset(): number | null {
      const old = active;
      active = null;
      return old;
    },
  };
}
