// Planes: antes de ir a WhatsApp pide nombre, celular y correo, los guarda en /api/contacto
// y abre WhatsApp con un mensaje que ya lleva el nombre de la persona y el plan.
(() => {
  const caja = document.getElementById('lead');
  const form = document.getElementById('lead-form');
  if (!caja || !form) return;
  const WA = '573206750506';
  const titulo = document.getElementById('lead-t');
  const precio = document.getElementById('lead-precio');
  const msg = document.getElementById('lead-msg');
  const btn = document.getElementById('lead-btn');
  const listo = document.getElementById('lead-listo');
  const waBtn = document.getElementById('lead-wa');
  const tipo = document.getElementById('lead-tipo');
  const items = document.getElementById('lead-items');
  const listoP = document.getElementById('lead-listo-p');
  let plan = '', valor = '', frase = '', origen = 'plan', esPlan = true, volver = null, pedido = null;

  // Si ya los dejó antes en este navegador, los llenamos
  try {
    const g = JSON.parse(localStorage.getItem('bmt-datos') || '{}');
    ['nombre', 'telefono', 'email'].forEach(k => { if (g[k]) form.elements[k].value = g[k]; });
  } catch {}

  const abrir = a => {
    // Los planes toman su nombre y precio de la tarjeta; tienda, escuela y regalos los traen en data-lead-*
    const d = a.dataset;
    esPlan = !('leadOrigen' in d);
    plan = d.leadTitulo || a.querySelector('h3')?.textContent.trim() || 'Plan capilar';
    valor = 'leadPrecio' in d ? d.leadPrecio : (a.querySelector('.p')?.textContent.trim() || '');
    frase = d.leadFrase || `el plan "${plan}"`;
    origen = d.leadOrigen || 'plan';
    pedido = null;
    tipo.textContent = d.leadTipo || 'Plan elegido';
    titulo.textContent = plan;
    precio.textContent = valor;
    items.hidden = true; items.innerHTML = '';
    listoP.textContent = `Tu mensaje ya va con tu nombre y ${esPlan ? 'el plan' : 'lo que elegiste'}. Si no se abrió, toca el botón.`;
    mostrar(a);
  };
  const mostrar = a => {
    msg.textContent = '';
    form.hidden = false; listo.hidden = true;
    btn.disabled = false;
    volver = a;
    caja.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(() => (form.elements.nombre.value ? btn : form.elements.nombre).focus(), 60);
  };
  // El carrito abre el mismo formulario con su lista: window.bmtPedido({ lineas, total, alEnviar })
  window.bmtPedido = (p, desde) => {
    pedido = p; esPlan = false; origen = 'tienda';
    plan = 'Pedido de la tienda'; valor = p.total; frase = '';
    tipo.textContent = 'Tu pedido';
    const u = p.lineas.reduce((n, l) => n + l.cant, 0);
    titulo.textContent = u + (u === 1 ? ' producto' : ' productos');
    precio.textContent = p.total;
    items.innerHTML = '';
    p.lineas.forEach(l => { const li = document.createElement('li'); li.innerHTML = '<span></span><b></b>'; li.firstChild.textContent = l.cant + ' × ' + l.nombre; li.lastChild.textContent = l.valor; items.append(li); });
    items.hidden = false;
    listoP.textContent = 'Tu mensaje ya va con tu nombre y tu pedido. Si no se abrió, toca el botón.';
    mostrar(desde);
  };
  const cerrar = () => {
    caja.hidden = true;
    document.body.style.overflow = '';
    volver?.focus();
  };

  document.querySelectorAll('[data-lead]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); abrir(a); }));
  caja.addEventListener('click', e => { if (e.target === caja || e.target.closest('[data-lead-cerrar]')) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !caja.hidden) cerrar(); });
  form.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));

  const malo = (campo, texto) => { msg.textContent = texto; if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.focus(); } return false; };
  const revisar = () => {
    const el = form.elements;
    const cel = el.telefono.value.replace(/\D/g, '').replace(/^57(?=3\d{9}$)/, '');
    if (el.nombre.value.trim().length < 2) return malo(el.nombre, 'Escribe tu nombre.');
    if (!/^3\d{9}$/.test(cel)) return malo(el.telefono, 'Escribe tu celular de 10 dígitos.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.email.value.trim())) return malo(el.email, 'Revisa tu correo.');
    if (!el.acepta.checked) return malo(null, 'Marca la autorización para guardar tus datos.');
    return true;
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    msg.textContent = '';
    if (!revisar()) return;
    const el = form.elements;
    const nombre = el.nombre.value.trim().replace(/\s+/g, ' ');
    const resumen = pedido ? pedido.lineas.map(l => `${l.cant}× ${l.nombre}`).join(', ') : '';
    const datos = { nombre, telefono: el.telefono.value, email: el.email.value.trim(), interes: pedido ? `Pedido: ${resumen} · ${valor}` : (valor ? `${plan} · ${valor}` : plan), origen, acepta: true, web: el.web.value };
    const texto = pedido
      ? [`Hola Manuela, soy ${nombre}. Quiero hacer este pedido:`,
          ...pedido.lineas.map(l => `• ${l.cant} × ${l.nombre} (${l.valor})`),
          `Total: ${valor}`,
          `Mi correo es ${datos.email}. ¿Me confirmas disponibilidad y cómo lo recibo?`].join('\n')
      : `Hola Manuela, soy ${nombre}. Me interesa${frase.startsWith('sus ') ? 'n' : ''} ${frase}${valor ? ` (${valor})` : ''}. Mi correo es ${datos.email}. ${esPlan ? '¿Me cuentas cómo separarlo?' : '¿Me cuentas más?'}`;
    const url = `https://wa.me/${WA}?text=${encodeURIComponent(texto)}`;

    // La ventana se abre ya (si se espera la respuesta, el navegador la bloquea)
    const ventana = window.open('', '_blank');
    if (ventana) ventana.opener = null;
    btn.disabled = true;
    try {
      const r = await fetch('/api/contacto', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) });
      if (r.status === 400) {
        const d = await r.json().catch(() => ({}));
        ventana?.close();
        btn.disabled = false;
        return malo(null, d.error || 'Revisa tus datos.');
      }
    } catch {} // si falla la red, igual seguimos a WhatsApp: el mensaje lleva sus datos

    try { localStorage.setItem('bmt-datos', JSON.stringify({ nombre, telefono: datos.telefono, email: datos.email })); } catch {}
    waBtn.href = url;
    document.getElementById('lead-listo-t').textContent = `¡Gracias, ${nombre.split(' ')[0]}!`;
    form.hidden = true; listo.hidden = false;
    pedido?.alEnviar?.();
    if (ventana) ventana.location.href = url; else location.href = url;
  });
})();
