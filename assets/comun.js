// Comportamiento compartido por las tres plantillas.
(() => {
  const root = document.documentElement;
  root.classList.add('js');

  // Menú del teléfono
  const toggle = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      menu.classList.toggle('is-open', !open);
      document.body.classList.toggle('menu-open', !open);
    });
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('is-open');
      document.body.classList.remove('menu-open');
    }));
  }

  // Aparición suave al entrar en pantalla (respeta "reducir movimiento")
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.motion !== 'siempre';
  const items = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(el => io.observe(el));
  }

  // Barra de acción del teléfono: aparece cuando el botón del inicio ya pasó
  const bar = document.querySelector('.actionbar');
  const heroBtn = document.querySelector('[data-hero-cta]');
  if (bar && heroBtn && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      bar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0);
    }).observe(heroBtn);
  }

  // Encabezado con fondo al bajar
  const head = document.querySelector('.site-head');
  if (head) {
    const onScroll = () => head.classList.toggle('scrolled', scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
  }

  // Pestañas de precios por largo (plantilla 3)
  document.querySelectorAll('[data-length-switch]').forEach(group => {
    const scope = group.closest('section');
    group.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      scope.dataset.length = btn.dataset.value;
    }));
  });

  // Año del pie
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
})();
