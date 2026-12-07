// Ayudantes para dibujar pantallas.
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === 'class') node.className = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) if (child != null && child !== false) node.append(child);
  return node;
}

// Cada pantalla vive en su propio contenedor dentro de ctx.root.
export function mountView(ctx, className) {
  const view = el('section', { class: `screen ${className}` });
  ctx.root.append(view);
  return view;
}

// Cualquier [data-go="x"] navega a la pantalla x; `resolve` permite destinos distintos: { x: () => [pantalla, params] }.
export function wireNav(view, ctx, resolve = {}) {
  view.addEventListener('click', (event) => {
    const target = event.target.closest?.('[data-go]');
    if (!target || !view.contains(target)) return;
    const name = target.dataset.go;
    if (resolve[name]) ctx.router.go(...resolve[name]());
    else ctx.router.go(name);
  });
}

export function goButton(label, go, className = 'btn') {
  return el('button', { type: 'button', class: className, 'data-go': go }, label);
}

const ICONS = {
  teclas: '<path d="M4 6h16v12H4zM9 6v12M15 6v12M7 6v7M12 6v7M17 6v7" />',
  caen: '<path d="M6 3v6M12 7v8M18 4v6M5 20h14" /><circle cx="6" cy="11" r="2"/><circle cx="12" cy="17" r="2"/><circle cx="18" cy="12" r="2"/>',
  mate: '<path d="M6 12h12M12 6v12M5 20h6M13 20h6" />',
  mapa: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14" />',
  dedos: '<path d="M7 20v-9M11 20V6M15 20V8M19 20v-7M4 20h16" />',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] ?? '';
  return svg;
}

export const NOTE_NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
