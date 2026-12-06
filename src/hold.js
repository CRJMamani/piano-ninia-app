// Ejecuta callback si el botón se mantiene presionado el tiempo indicado (zona de padres).
export function attachHold(element, ms, callback) {
  let timer = null;
  const cancel = () => {
    clearTimeout(timer);
    timer = null;
    element.classList.remove('holding');
  };
  element.addEventListener('contextmenu', (event) => event.preventDefault());
  element.addEventListener('pointerdown', () => {
    cancel();
    element.classList.add('holding');
    timer = setTimeout(() => {
      timer = null;
      element.classList.remove('holding');
      callback();
    }, ms);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) element.addEventListener(type, cancel);
}
