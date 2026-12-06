// Zona de padres: operaciones, máximo, minutos sugeridos, tema y reinicio.
import { applyTheme } from '../theme.js';
import { el, mountView, wireNav, goButton } from './dom.js';

const MAX_OPTIONS = [
  [10, 'Hasta 10'],
  [20, 'Hasta 20'],
  [30, 'Hasta 30 (el piano numera hasta 20)'],
];
const MINUTE_OPTIONS = [5, 10, 15, 20, 30];

function select(role, options, value) {
  const node = el('select', { 'data-role': role }, options.map(([v, label]) => el('option', { value: String(v) }, label)));
  node.value = String(value);
  return node;
}

export default function padres(ctx) {
  ctx.showPiano(false);
  const { settings, theme } = ctx.store.get();
  const view = mountView(ctx, 'padres');

  const opBox = (op, label) => {
    const input = el('input', { type: 'checkbox', 'data-op': op });
    input.checked = settings.ops.includes(op);
    input.addEventListener('change', () => {
      const current = ctx.store.get().settings.ops;
      const next = input.checked ? [...new Set([...current, op])] : current.filter((o) => o !== op);
      if (next.length === 0) {
        input.checked = true; // siempre queda al menos una operación
        return;
      }
      ctx.store.set({ settings: { ops: next } });
    });
    return el('label', { class: 'check' }, input, label);
  };

  const max = select('max', MAX_OPTIONS, settings.max);
  max.addEventListener('change', () => ctx.store.set({ settings: { max: Number(max.value) } }));
  const minutes = select('minutes', MINUTE_OPTIONS.map((m) => [m, `${m} min`]), settings.dailyMinutes);
  minutes.addEventListener('change', () => ctx.store.set({ settings: { dailyMinutes: Number(minutes.value) } }));

  const themeBtn = el('button', { type: 'button', class: 'btn', 'data-role': 'theme' }, theme === 'dark' ? 'Tema claro' : 'Tema oscuro');
  themeBtn.addEventListener('click', () => {
    const next = ctx.store.get().theme === 'dark' ? 'light' : 'dark';
    ctx.store.set({ theme: next });
    applyTheme(next);
    themeBtn.textContent = next === 'dark' ? 'Tema claro' : 'Tema oscuro';
  });

  let armed = false;
  const reset = el('button', { type: 'button', class: 'btn danger', 'data-role': 'reset' }, 'Borrar progreso');
  reset.addEventListener('click', () => {
    if (!armed) {
      armed = true;
      reset.textContent = '¿Seguro? Toca otra vez';
      return;
    }
    ctx.store.set({ stars: 0, stopsDone: [] });
    armed = false;
    reset.textContent = 'Progreso borrado';
  });

  view.append(
    goButton('Inicio', 'inicio', 'btn ghost back'),
    el('h1', { class: 'title' }, 'Zona de padres'),
    el('div', { class: 'form' },
      el('fieldset', {}, el('legend', {}, 'Operaciones'), opBox('add', 'Sumas'), opBox('sub', 'Restas')),
      el('label', {}, 'Resultado máximo', max),
      el('label', {}, 'Tiempo sugerido por día', minutes),
      themeBtn,
      reset,
      goButton('Prueba técnica del piano', 'prueba', 'btn ghost'),
    ),
  );
  wireNav(view, ctx);
  return {};
}
