// Carrito de la tienda: kits y productos se suman a "Tu pedido" y se piden juntos por WhatsApp.
// El pedido queda guardado en este navegador hasta que se envía.
(() => {
  const zona = document.querySelector('[data-carrito]');
  if (!zona) return;
  const CLAVE = 'bmt-carrito';
  const filas = [...zona.querySelectorAll('[data-item]')];
  const lista = document.getElementById('cart-lista');
  const vacio = document.getElementById('cart-vacio');
  const total = document.getElementById('cart-total');
  const cuenta = document.getElementById('cart-n');
  const pedir = document.getElementById('cart-pedir');
  const carro = document.getElementById('carrito');
  const pill = document.getElementById('cart-pill');
  const pillN = document.getElementById('cart-pill-n');
  const pillT = document.getElementById('cart-pill-t');
  const plata = n => '$' + n.toLocaleString('es-CO').replace(/,/g, '.');
  const info = Object.fromEntries(filas.map(li => [li.dataset.item, { nombre: li.dataset.nombre, precio: +li.dataset.precio, li }]));

  let cant = {};
  try { cant = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch {}
  for (const k in cant) if (!info[k] || !(cant[k] > 0)) delete cant[k];
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(cant)); } catch {} };

  const boton = (clase, texto, etiqueta, accion) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = clase; b.textContent = texto;
    b.setAttribute('aria-label', etiqueta); b.dataset.accion = accion;
    return b;
  };

  // Controles de cada fila: "+" o el selector − n +
  const pintarFila = id => {
    const { nombre, li } = info[id];
    const q = li.querySelector('.q');
    const n = cant[id] || 0;
    li.classList.toggle('en', n > 0);
    q.replaceChildren();
    if (!n) { q.append(boton('qb qb--add', '+', `Agregar ${nombre}`, 'mas')); return; }
    const caja = document.createElement('span');
    caja.className = 'qs';
    const out = document.createElement('output');
    out.textContent = n; out.setAttribute('aria-label', `${n} en el pedido`);
    caja.append(boton('qb', '−', `Quitar uno: ${nombre}`, 'menos'), out, boton('qb', '+', `Sumar uno: ${nombre}`, 'mas'));
    q.append(caja);
  };

  const lineas = () => Object.entries(cant).map(([id, n]) => ({ id, cant: n, nombre: info[id].nombre, valor: plata(n * info[id].precio), sub: n * info[id].precio }));

  const pintarCarrito = (saltar) => {
    const ls = lineas();
    const unidades = ls.reduce((a, l) => a + l.cant, 0);
    const suma = ls.reduce((a, l) => a + l.sub, 0);
    vacio.hidden = ls.length > 0;
    lista.hidden = !ls.length;
    lista.replaceChildren(...ls.map(l => {
      const li = document.createElement('li');
      const x = document.createElement('span'); x.className = 'x'; x.textContent = l.cant + '×';
      const n = document.createElement('span'); n.textContent = l.nombre;
      const v = document.createElement('span'); v.className = 'v'; v.textContent = l.valor;
      const q = boton('', '×', `Quitar ${l.nombre} del pedido`, 'borrar'); q.dataset.id = l.id;
      li.append(x, n, v, q);
      return li;
    }));
    total.textContent = pillT.textContent = plata(suma);
    cuenta.textContent = pillN.textContent = unidades;
    pedir.disabled = !unidades;
    if (saltar) for (const e of [cuenta, pillN]) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
    verPill();
  };

  const cambiar = (id, d) => {
    cant[id] = Math.max(0, Math.min(20, (cant[id] || 0) + d));
    if (!cant[id]) delete cant[id];
    guardar(); pintarFila(id); pintarCarrito(d > 0);
  };

  zona.addEventListener('click', e => {
    const b = e.target.closest('button[data-accion]');
    if (!b) return;
    if (b.dataset.accion === 'borrar') { const id = b.dataset.id; delete cant[id]; guardar(); pintarFila(id); pintarCarrito(); return; }
    const id = b.closest('[data-item]').dataset.item;
    cambiar(id, b.dataset.accion === 'mas' ? 1 : -1);
    // el foco sigue en el mismo control aunque la fila se vuelva a pintar
    const nuevo = info[id].li.querySelector(`[data-accion="${b.dataset.accion}"]`) || info[id].li.querySelector('button');
    nuevo?.focus({ preventScroll: true });
  });

  // Pedir: el mismo formulario de los planes, con la lista del pedido
  pedir.addEventListener('click', () => {
    const ls = lineas();
    if (!ls.length || !window.bmtPedido) return;
    window.bmtPedido({
      lineas: ls,
      total: plata(ls.reduce((a, l) => a + l.sub, 0)),
      alEnviar: () => { cant = {}; guardar(); filas.forEach(li => pintarFila(li.dataset.item)); pintarCarrito(); }
    }, pedir);
  });

  // Píldora flotante: aparece con productos en el pedido mientras el carrito no está a la vista
  let carroVisible = false, tiendaCerca = false;
  const verPill = () => { pill.hidden = !(Object.keys(cant).length && !carroVisible && tiendaCerca); };
  new IntersectionObserver(([e]) => { carroVisible = e.isIntersecting; verPill(); }, { threshold: .35 }).observe(carro);
  // solo cerca de la tienda o después de ella, para no tapar el inicio
  new IntersectionObserver(([e]) => { tiendaCerca = e.isIntersecting || e.boundingClientRect.top < 0; verPill(); }, { rootMargin: '0px 0px 0px 0px' }).observe(zona);
  pill.addEventListener('click', () => carro.scrollIntoView({ behavior: 'smooth', block: 'center' }));

  filas.forEach(li => pintarFila(li.dataset.item));
  pintarCarrito();
})();
