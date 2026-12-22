export function createUiFeedback({ documentRef = document, timers = globalThis } = {}) {
  let lastFocusedElement = null;
  function openModal(content) {
    lastFocusedElement = documentRef.activeElement;
    const modal = documentRef.getElementById('modal');
    modal.innerHTML = content;
    const heading = modal.querySelector('h3');
    if (heading) heading.id = 'modalTitle';
    documentRef.getElementById('modalBackdrop').classList.add('show');
    const firstControl = modal.querySelector('input:not([type="checkbox"]), select, button');
    if (firstControl) firstControl.focus();
  }
  function closeModal() {
    documentRef.getElementById('modalBackdrop').classList.remove('show');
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
