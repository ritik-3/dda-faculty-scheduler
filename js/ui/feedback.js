export function createUiFeedback({ documentRef = document, timers = globalThis } = {}) {
  let lastFocusedElement = null;
  let modalKeyHandler = null;
  function openModal(content) {
    lastFocusedElement = documentRef.activeElement;
    const modal = documentRef.getElementById('modal');
    modal.innerHTML = content;
    const heading = modal.querySelector('h3');
    if (heading) heading.id = 'modalTitle';
    if (modalKeyHandler) modal.removeEventListener('keydown', modalKeyHandler);
    modalKeyHandler = event => {
      if (event.key !== 'Tab') return;
      const focusable = [...modal.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')]
        .filter(node => !node.hidden && node.getAttribute('aria-hidden') !== 'true');
      if (!focusable.length) {
        event.preventDefault();
        modal.focus();
        return;
      }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && (documentRef.activeElement === first || !modal.contains(documentRef.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (documentRef.activeElement === last || !modal.contains(documentRef.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    modal.addEventListener('keydown', modalKeyHandler);
    documentRef.getElementById('modalBackdrop').classList.add('show');
    const firstControl = modal.querySelector('input:not([type="checkbox"]):not([disabled]), select:not([disabled]), button:not([disabled]), textarea:not([disabled])');
    if (firstControl) firstControl.focus();
    else modal.focus();
  }
  function closeModal() {
    documentRef.getElementById('modalBackdrop').classList.remove('show');
    const modal = documentRef.getElementById('modal');
    if (modalKeyHandler) modal.removeEventListener('keydown', modalKeyHandler);
    modalKeyHandler = null;
    if (lastFocusedElement && documentRef.contains(lastFocusedElement)) lastFocusedElement.focus();
  }
  function notify(message) {
    const node = documentRef.getElementById('notice');
    node.textContent = message;
    node.classList.add('show');
    timers.clearTimeout(notify.timer);
    notify.timer = timers.setTimeout(() => node.classList.remove('show'), 3000);
  }
  return { openModal, closeModal, notify };
}
