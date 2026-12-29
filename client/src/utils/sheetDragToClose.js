/**
 * Global mobile swipe/drag-down-to-close controller for bottom-sheet modals.
 * Covers all forms/modals app-wide without touching individual form logic.
 */

const IGNORE_SELECTOR = 'input, textarea, select, canvas, [contenteditable="true"], [data-no-sheet-drag]';
const CLOSE_BUTTON_SELECTOR = 'button[aria-label^="Close"]';

function getScrollableAncestor(el, stopAt) {
  let node = el;
  while (node && node !== stopAt && node !== document.body) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
        return node;
      }
    }
    node = node.parentElement;
  }
  return null;
}

function findOverlayAndSheet(target) {
  if (!(target instanceof Element)) return null;
  if (target.closest('[data-no-sheet-drag], .cb-mesh, aside')) return null;

  // Walk up to find the nearest fixed full-screen overlay
  let el = target;
  let overlay = null;
  while (el && el !== document.body) {
    const cls = el.classList;
    if (cls && cls.contains('fixed') && cls.contains('inset-0')) {
      overlay = el;
      break;
    }
    el = el.parentElement;
  }
  if (!overlay) return null;

  // Skip side drawers (NotificationDrawer, Sidebar mobile overlay) & background layers
  if (overlay.classList.contains('justify-end')) return null;
  if (overlay.getAttribute('aria-hidden') === 'true') return null;
  const zStyle = parseInt(window.getComputedStyle(overlay).zIndex || '0', 10);
  if (zStyle === 0 && overlay.classList.contains('z-0')) return null;

  // Pick the modal sheet element (direct child holding the modal content)
  const sheet = overlay.firstElementChild;
  if (!(sheet instanceof HTMLElement)) return null;
  if (sheet.tagName === 'BUTTON' || sheet.tagName === 'ASIDE') return null;

  // Require a close trigger so we never attach to random fixed backdrops
  const hasClose =
    sheet.querySelector(CLOSE_BUTTON_SELECTOR) ||
    sheet.querySelector('button svg.lucide-x')?.closest('button');
  if (!hasClose) return null;

  return { overlay, sheet };
}

function triggerClose(sheet, overlay) {
  const explicitClose = sheet.querySelector(CLOSE_BUTTON_SELECTOR);
  if (explicitClose instanceof HTMLElement) {
    explicitClose.click();
    return;
  }
  const iconClose = sheet.querySelector('button svg.lucide-x')?.closest('button');
  if (iconClose instanceof HTMLElement) {
    iconClose.click();
    return;
  }
  // Fallback: synthetic backdrop click
  overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

function clearDragStyles(sheet, overlay) {
  sheet.style.transform = '';
  sheet.style.transition = '';
  sheet.style.willChange = '';
  overlay.style.opacity = '';
  overlay.style.transition = '';
}

export function initSheetDragToClose() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let state = null;

  const onTouchStart = (e) => {
    // Only engage on mobile viewports & single-finger touch
    if (window.innerWidth >= 640 || e.touches.length !== 1) return;

    const target = e.target;
    if (!(target instanceof Element)) return;
    if (target.closest(IGNORE_SELECTOR)) return;

    const found = findOverlayAndSheet(target);
    if (!found) return;

    const { overlay, sheet } = found;
    const touch = e.touches[0];
    const sheetRect = sheet.getBoundingClientRect();

    // Check if touch started in pull-handle or top header area (top 88px of sheet)
    const inHeaderZone =
      Boolean(target.closest('[data-sheet-handle]')) ||
      touch.clientY - sheetRect.top <= 88;

    // Outside header zone, only allow drag if inner scroll container is scrolled to top
    if (!inHeaderZone) {
      const scroller = getScrollableAncestor(target, sheet);
      if (scroller && scroller.scrollTop > 2) return;
      // Also check if sheet itself is scrolled
      if (sheet.scrollTop > 2) return;
    }

    state = {
      overlay,
      sheet,
      startX: touch.clientX,
      startY: touch.clientY,
      lastY: touch.clientY,
      startTime: performance.now(),
      lastTime: performance.now(),
      inHeaderZone,
      dragging: false,
      dy: 0,
      sheetHeight: Math.max(sheetRect.height, 260),
    };
  };

  const onTouchMove = (e) => {
    if (!state || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (!state.dragging) {
      // Wait for clear downward vertical intent
      if (dy < -8) {
        state = null; // user scrolling up inside sheet
        return;
      }
      if (dy < 10) return;
      if (Math.abs(dx) * 1.15 > dy) {
        state = null; // horizontal swipe
        return;
      }

      // Re-verify scroller is still at top before locking drag
      if (!state.inHeaderZone) {
        const scroller = getScrollableAncestor(e.target, state.sheet);
        if (scroller && scroller.scrollTop > 2) {
          state = null;
          return;
        }
      }

      state.dragging = true;
      // Cancel entry keyframe animations (`both` fill-mode would override inline transform/opacity)
      state.sheet.style.animation = 'none';
      state.overlay.style.animation = 'none';
      state.sheet.style.transition = 'none';
      state.overlay.style.transition = 'none';
      state.sheet.style.willChange = 'transform';
    }

    // Prevent rubber-band scrolling behind the sheet while actively dragging down
    if (e.cancelable) e.preventDefault();

    const clampedDy = Math.max(0, dy);
    state.dy = clampedDy;
    state.lastY = touch.clientY;
    state.lastTime = performance.now();

    state.sheet.style.transform = `translate3d(0, ${clampedDy}px, 0)`;
    const progress = Math.min(clampedDy / (state.sheetHeight * 0.75), 1);
    state.overlay.style.opacity = String(1 - progress * 0.65);
  };

  const onTouchEnd = () => {
    if (!state) return;
    const current = state;
    state = null;

    if (!current.dragging) return;

    const dt = Math.max(performance.now() - current.startTime, 16);
    const velocity = current.dy / dt; // px / ms
    const shouldClose = current.dy > 95 || (current.dy > 45 && velocity > 0.45);

    if (shouldClose) {
      current.sheet.style.transition = 'transform 200ms cubic-bezier(0.32, 0.72, 0, 1)';
      current.overlay.style.transition = 'opacity 200ms ease-out';
      current.sheet.style.transform = 'translate3d(0, 105%, 0)';
      current.overlay.style.opacity = '0';

      window.setTimeout(() => {
        triggerClose(current.sheet, current.overlay);
        // Clean styles in case modal stays mounted (e.g. validation prompt)
        window.setTimeout(() => {
          if (current.sheet.isConnected) {
            clearDragStyles(current.sheet, current.overlay);
          }
        }, 60);
      }, 190);
    } else {
      current.sheet.style.transition = 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)';
      current.overlay.style.transition = 'opacity 220ms ease-out';
      current.sheet.style.transform = 'translate3d(0, 0, 0)';
      current.overlay.style.opacity = '1';

      window.setTimeout(() => {
        clearDragStyles(current.sheet, current.overlay);
      }, 250);
    }
  };

  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  document.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('touchcancel', onTouchEnd, { passive: true });

  return () => {
    document.removeEventListener('touchstart', onTouchStart);
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend', onTouchEnd);
    document.removeEventListener('touchcancel', onTouchEnd);
  };
}
