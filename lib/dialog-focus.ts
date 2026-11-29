import type { KeyboardEvent } from 'react';

const FOCUSABLE = 'a[href], area[href], button, input, select, textarea, iframe, object, embed, summary, [contenteditable="true"], [tabindex], audio[controls], video[controls]';

/** Keep Tab at a native modal's boundaries instead of letting it enter browser chrome. */
export function trapDialogTab(event: KeyboardEvent<HTMLDialogElement>): void {
  if (event.key !== 'Tab' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  const dialog = event.currentTarget;
  const document = dialog.ownerDocument;
  const view = document.defaultView;
  const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(element => {
    if (element.tabIndex < 0 || element.matches(':disabled, [aria-disabled="true"], input[type="hidden"]')) return false;
    if (element.closest('[hidden], [inert], [aria-hidden="true"]') || element.getClientRects().length === 0) return false;
    const visibility = view?.getComputedStyle(element).visibility;
    return visibility !== 'hidden' && visibility !== 'collapse';
  }).sort((a, b) => {
    // Positive tabindex values precede ordinary DOM-order tab stops.
    const aOrder = a.tabIndex > 0 ? a.tabIndex : Infinity;
    const bOrder = b.tabIndex > 0 ? b.tabIndex : Infinity;
    return aOrder === bOrder ? 0 : aOrder - bOrder;
  });
  const first = focusable[0];
  const last = focusable.at(-1);
  if (!first || !last) {
    event.preventDefault();
    dialog.focus({ preventScroll: true });
    return;
  }
  const active = document.activeElement;
  const atContainer = active === dialog || !dialog.contains(active);
  if ((event.shiftKey && (active === first || atContainer)) || (!event.shiftKey && (active === last || atContainer))) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus({ preventScroll: true });
  }
}
