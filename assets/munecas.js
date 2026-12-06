// Muñecas animadas de Manuela: aparecen al llegar a su sección, se mecen,
// saltan al pasar el mouse y hablan al tocarlas. Y Manuela flotante que ayuda a agendar.
(() => {
  const dolls = [...document.querySelectorAll('[data-doll]')];

  const hop = d => { d.classList.remove('hop'); void d.offsetWidth; d.classList.add('hop'); };
  const say = (d, txt) => {
    const b = d.querySelector('.doll-bubble');
    if (!b) return;
    if (txt) b.textContent = txt;
    d.classList.add('talk');
    clearTimeout(d._t);
    d._t = setTimeout(() => d.classList.remove('talk'), 2800);
  };

  dolls.forEach(d => {
    const frases = (d.dataset.say || '').split('|').filter(Boolean);
    let i = 1;
    d.querySelector('.doll-bubble').textContent = frases[0] || '';
    d.addEventListener('mouseenter', () => hop(d));
    d.addEventListener('click', () => { hop(d); if (frases.length) say(d, frases[i++ % frases.length]); });
    d.querySelector('img').addEventListener('animationend', e => { if (e.animationName === 'dollHop') d.classList.remove('hop'); });
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const d = e.target;
      d.classList.add('on');
      setTimeout(() => { hop(d); say(d); }, 900);
    }), { threshold: 0.35 });
    dolls.forEach(d => io.observe(d));
  } else dolls.forEach(d => d.classList.add('on'));

  // Cuando la cita ya se puede pagar, la muñeca del secador celebra
  const pagar = document.getElementById('bk-pagar');
  const sec = document.querySelector('.doll--secador');
  if (pagar && sec) {
    let antes = pagar.disabled;
    new MutationObserver(() => {
      if (antes && !pagar.disabled) { hop(sec); say(sec, '¡Listo! Ya puedes pagar'); }
      antes = pagar.disabled;
    }).observe(pagar, { attributes: true, attributeFilter: ['disabled'] });
  }

  // Manuela flotante
  const manu = document.querySelector('[data-manu]');
  if (!manu) return;
  const btn = manu.querySelector('.manu-btn');
  const card = manu.querySelector('.manu-card');
  // Se esconde donde ya hay una forma de agendar a la vista: la agenda y la visita
  const zonas = ['agendar', 'visita'].map(id => document.getElementById(id)).filter(Boolean);
  const vistas = new Set();
  let cerrada = false, saludo = false, enAgenda = false;

  const abrir = v => {
    card.hidden = !v;
    btn.setAttribute('aria-expanded', String(v));
    manu.classList.remove('hint');
  };
  btn.addEventListener('click', () => abrir(card.hidden));
  manu.querySelector('.manu-x').addEventListener('click', () => { abrir(false); cerrada = true; });
  card.querySelectorAll('a').forEach(a => a.addEventListener('click', () => abrir(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !card.hidden) { abrir(false); btn.focus(); } });

  if (zonas.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? vistas.add(e.target) : vistas.delete(e.target));
      enAgenda = vistas.size > 0; mostrar();
    }, { threshold: 0.15 });
    zonas.forEach(z => io.observe(z));
  }
  function mostrar() {
    const ver = scrollY > innerHeight * 0.8 && !enAgenda;
    manu.classList.toggle('show', ver);
    if (!ver && !card.hidden) abrir(false);
    if (ver && !saludo && !cerrada) {
      saludo = true;
      setTimeout(() => { if (card.hidden) manu.classList.add('hint'); }, 700);
      setTimeout(() => manu.classList.remove('hint'), 5200);
    }
  }
  addEventListener('scroll', mostrar, { passive: true });
  mostrar();
})();
