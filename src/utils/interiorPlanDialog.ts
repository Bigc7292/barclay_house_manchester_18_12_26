import { useLayoutEffect, useRef } from 'react';

/** Notify the two interior viewers to release any input held before a plan opens. */
export const INTERIOR_PLAN_DIALOG_OPEN = 'interior-plan-dialog-open';

function tabStops(dialog: HTMLDialogElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]',
  )).filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0 &&
    !element.closest('[inert], [aria-hidden="true"]'));
}

/**
 * Native modal semantics make everything outside the plan inert. Keep keyboard
 * focus in the dialog and stop bubbling viewer shortcuts (WASD, E, M, I, Esc).
 * The existing close callback remains the single source of React visibility.
 */
export function bindInteriorPlanDialog(dialog: HTMLDialogElement, onClose: () => void): () => void {
  const doc = dialog.ownerDocument;
  const opener = doc.activeElement as HTMLElement | null;
  const closeButton = dialog.querySelector<HTMLElement>('[data-plan-dialog-close]');
  let closeRequested = false;

  const requestClose = () => {
    if (closeRequested) return;
    closeRequested = true;
    onClose();
  };
  const onCancel = (event: Event) => {
    event.preventDefault();
    requestClose();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Leave default Enter/Space button activation and normal in-dialog typing
    // intact, but no plan keydown should reach the viewer's window listeners.
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      requestClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const stops = tabStops(dialog);
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = doc.activeElement;
    if (!dialog.contains(active) || (event.shiftKey ? active === first : active === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus({ preventScroll: true });
    }
  };

  dialog.addEventListener('cancel', onCancel);
  dialog.addEventListener('keydown', onKeyDown);
  // Native showModal is the actual modal boundary, not merely role/aria-modal.
  if (!dialog.open) dialog.showModal();
  doc.defaultView?.dispatchEvent(new Event(INTERIOR_PLAN_DIALOG_OPEN));
  (closeButton ?? tabStops(dialog)[0])?.focus({ preventScroll: true });

  return () => {
    dialog.removeEventListener('cancel', onCancel);
    dialog.removeEventListener('keydown', onKeyDown);
    if (dialog.open) dialog.close();
    // On room navigation or a drawer-to-plan transition the old opener may no
    // longer exist. Do not steal focus from a new, already-focused destination.
    const active = doc.activeElement;
    if (opener?.isConnected && opener !== doc.body &&
        (!active || active === doc.body || dialog.contains(active))) {
      opener.focus({ preventScroll: true });
    }
  };
}

export function useInteriorPlanDialog(onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useLayoutEffect(() => {
    if (!dialogRef.current) return;
    return bindInteriorPlanDialog(dialogRef.current, () => onCloseRef.current());
  }, []);
  return dialogRef;
}
