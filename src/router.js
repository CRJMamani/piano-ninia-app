// Router mínimo: una pantalla a la vez; cada pantalla es (ctx) => { destroy? } y dibuja en ctx.root.
export function createRouter(root, screens, baseCtx = {}) {
  let currentName = null;
  let active = null;
  let navigation = 0;
  let currentParams = {};

  const router = {
    current: () => currentName,
    params: () => currentParams,
    go(name, params = {}) {
      const target = screens[name] ? name : 'inicio';
      active?.destroy?.();
      active = null;
      root.replaceChildren();
      currentName = target;
      currentParams = params;
      const mine = ++navigation;
      let handle;
      try {
        handle = screens[target]({ ...baseCtx, router, root, params }) ?? null;
      } catch (error) {
        console.error(error);
        if (target === 'inicio') throw error;
        root.replaceChildren();
        router.go('inicio');
        return;
      }
      // Si la pantalla redirigió mientras se montaba, la pantalla más nueva manda.
      if (mine === navigation) active = handle;
      else handle?.destroy?.();
    },
  };
  return router;
}
