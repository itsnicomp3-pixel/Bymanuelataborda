// Animaciones de la plantilla Ritual. Se carga antes de comun.js.
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.motion !== 'siempre';

  // 1. Titular palabra por palabra
  document.querySelectorAll('[data-split]').forEach(h => {
    let i = 0;
    const wrap = node => {
      const w = document.createElement('span'); w.className = 'w';
      const inner = document.createElement('span'); inner.style.setProperty('--i', i++);
      w.appendChild(inner);
      return [w, inner];
    };
    [...h.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const [w, inner] = wrap(); inner.textContent = part; frag.appendChild(w);
        });
        h.replaceChild(frag, n);
      } else {
        const [w, inner] = wrap(); h.replaceChild(w, n); inner.appendChild(n);
      }
    });
  });

  // 2. Hijos que aparecen en cascada
  document.querySelectorAll('[data-stagger]').forEach(box => {
    box.classList.remove('rv');
    [...box.children].forEach((c, i) => { c.classList.add('rv'); c.style.setProperty('--d', (i % 6) * 90 + 'ms'); });
  });

  if (reduce) return;

  // 3. Cifras que cuentan hasta su valor
  const fmt = n => '$' + Math.round(n).toLocaleString('es-CO');
  const counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, end = +el.dataset.count, t0 = performance.now(), dur = 1400;
      const step = t => {
        const p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(end * k);
        if (p < 1) requestAnimationFrame(step); else el.textContent = fmt(end);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.6 });
    counters.forEach(c => io.observe(c));
  }

  // 4. Barra de progreso y paralaje suave de las fotos grandes
  const bar = document.querySelector('.scroll-progress');
  const para = [...document.querySelectorAll('.close img, .diag .photo img, .band .sig')];
  para.forEach(p => p.setAttribute('data-parallax', ''));
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
      para.forEach(img => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const prog = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        img.style.transform = `translateY(${(-prog * 40).toFixed(1)}px) scale(1.08)`;
      });
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// Logo: gira, suelta un aro y sube suave al inicio
(() => {
  const logo = document.querySelector('[data-logo-top]');
  if (!logo) return;
  logo.addEventListener('click', e => {
    e.preventDefault();
    logo.classList.remove('go'); void logo.offsetWidth; logo.classList.add('go');
    setTimeout(() => scrollTo({ top: 0, behavior: 'smooth' }), 150);
    history.replaceState(null, '', location.pathname + location.search);
  });
  logo.addEventListener('animationend', e => { if (e.target === logo.querySelector('img')) logo.classList.remove('go'); });
})();
