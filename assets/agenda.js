// Agendamiento: servicio → día → hora → datos → adelanto por transferencia: Nequi, Bancolombia, llave Bre-B o Daviplata (o Bold, si se activa).
(() => {
  const form = document.getElementById('bk-form');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const sel = $('bk-servicio'), diasBox = $('bk-dias'), horasBox = $('bk-horas'), mas = $('bk-mas');
  const pagar = $('bk-pagar'), msg = $('bk-msg'), demoBox = $('bk-demo');
  const st = { dias: [], fecha: null, hora: null, mostrar: 12, demo: false, pagoEnLinea: false, pago: null, pedido: null };

  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fecha = f => { const d = new Date(f + 'T12:00:00Z'); return { dia: DIAS[d.getUTCDay()], num: d.getUTCDate(), mes: MESES[d.getUTCMonth()], largo: `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}` }; };
  const hora12 = h => { const [H, M] = h.split(':').map(Number); return `${((H + 11) % 12) + 1}:${String(M).padStart(2, '0')} ${H < 12 ? 'a. m.' : 'p. m.'}`; };
  const pesos = n => '$' + Number(n).toLocaleString('es-CO');
  const aviso = t => { msg.textContent = t || ''; };

  // Enlaces de terapias: abren el agendamiento con el servicio puesto
  const pendiente = { servicio: null };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-agendar]');
    if (!a) return;
    e.preventDefault();
    const s = a.dataset.agendar;
    if ([...sel.options].some(o => o.value === s)) { sel.value = s; resumen(); } else pendiente.servicio = s;
    document.getElementById('agendar').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function resumen() {
    $('bk-r-servicio').textContent = sel.value || '—';
    $('bk-r-dia').textContent = st.fecha ? fecha(st.fecha).largo : '—';
    $('bk-r-hora').textContent = st.hora ? hora12(st.hora) : '—';
    const ok = sel.value && st.fecha && st.hora;
    pagar.disabled = !ok;
    pagar.innerHTML = ok ? (st.demo ? 'Continuar (modo de prueba) <i>→</i>' : st.pago === 'transferencia' ? 'Reservar y pagar adelanto <i>→</i>' : 'Pagar adelanto <i>→</i>') : 'Completa los pasos 1 a 3';
  }

  function pintarDias() {
    diasBox.innerHTML = '';
    if (!st.dias.length) { diasBox.innerHTML = '<p class="muted">No hay cupos en los próximos días. Escríbenos por WhatsApp.</p>'; return; }
    st.dias.slice(0, st.mostrar).forEach(d => {
      const f = fecha(d.fecha), b = document.createElement('button');
      b.type = 'button'; b.className = 'day'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(d.fecha === st.fecha));
      b.setAttribute('aria-label', `${f.largo}, ${d.horas.length} horarios`);
      b.innerHTML = `<small>${f.dia}</small><b>${f.num}</b>${f.mes}`;
      b.onclick = () => { st.fecha = d.fecha; st.hora = null; pintarDias(); pintarHoras(); resumen(); };
      diasBox.appendChild(b);
    });
    mas.hidden = st.dias.length <= st.mostrar;
  }

  function pintarHoras() {
    horasBox.innerHTML = '';
    const d = st.dias.find(x => x.fecha === st.fecha);
    if (!d) { horasBox.innerHTML = '<p class="muted">Primero elige un día.</p>'; return; }
    d.horas.forEach(h => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'slot-bk'; b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(h === st.hora));
      b.textContent = hora12(h);
      b.onclick = () => { st.hora = h; pintarHoras(); resumen(); };
      horasBox.appendChild(b);
    });
  }

  async function cargar() {
    try {
      const r = await fetch('/api/disponibilidad', { cache: 'no-store' });
      if (!r.ok) throw new Error();
      const data = await r.json();
      st.dias = data.dias; st.demo = data.demo; st.pagoEnLinea = data.pagoEnLinea; st.pago = data.pago;
      document.querySelectorAll('[data-pago]').forEach(el => { el.hidden = el.dataset.pago !== (data.pago === 'bold' ? 'bold' : 'transferencia'); });
      if (!sel.options.length || sel.options.length === 1) {
        data.servicios.forEach(s => sel.add(new Option(s, s)));
      }
      document.querySelectorAll('[data-adelanto]').forEach(el => { el.textContent = pesos(data.adelanto); });
      if (pendiente.servicio) { sel.value = pendiente.servicio; pendiente.servicio = null; }
      if (st.fecha && !st.dias.some(d => d.fecha === st.fecha)) { st.fecha = null; st.hora = null; }
      if (!data.pagoEnLinea && !data.demo) aviso('El pago en línea se activa muy pronto. Mientras tanto, agenda por WhatsApp al 320 675 0506.');
      pintarDias(); pintarHoras(); resumen();
    } catch {
      diasBox.innerHTML = '<p class="muted">No pudimos cargar la agenda. Agenda por <a href="https://wa.me/573206750506" target="_blank" rel="noopener">WhatsApp</a>.</p>';
    }
  }

  mas.onclick = () => { st.mostrar += 12; pintarDias(); };
  sel.onchange = resumen;

  // Bold: carga la librería solo cuando se va a pagar
  const cargarBold = () => new Promise((ok, fail) => {
    if (window.BoldCheckout) return ok();
    const s = document.createElement('script');
    s.src = 'https://checkout.bold.co/library/boldPaymentButton.js';
    window.addEventListener('boldCheckoutLoaded', () => ok(), { once: true });
    window.addEventListener('boldCheckoutLoadFailed', () => fail(new Error('Bold')), { once: true });
    s.onerror = () => fail(new Error('Bold'));
    document.head.appendChild(s);
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    aviso('');
    const fd = new FormData(form);
    if (!fd.get('politica')) { aviso('Acepta la política de cambios para continuar.'); return; }
    for (const [k, t] of [['nombre', 'tu nombre'], ['telefono', 'tu celular'], ['email', 'tu correo']]) {
      if (!String(fd.get(k) || '').trim()) { aviso(`Falta ${t}.`); form.elements[k].focus(); return; }
    }
    pagar.disabled = true; pagar.innerHTML = 'Guardando tu cupo…';
    try {
      const r = await fetch('/api/reservar', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ servicio: sel.value, fecha: st.fecha, hora: st.hora,
          nombre: fd.get('nombre'), telefono: fd.get('telefono'), email: fd.get('email'), nota: fd.get('nota') })
      });
      const data = await r.json();
      if (!r.ok) { aviso(data.error || 'No pudimos guardar tu cita.'); if (r.status === 409) { st.hora = null; await cargar(); } resumen(); return; }
      st.pedido = data;
      if (data.metodo === 'transferencia') { pagar.innerHTML = 'Cupo guardado…'; location.href = data.redireccion; return; }
      if (data.demo) { demoBox.hidden = false; demoBox.querySelector('button').focus(); resumen(); return; }
      pagar.innerHTML = 'Abriendo Bold…';
      await cargarBold();
      const checkout = new window.BoldCheckout(data.bold);
      checkout.open();
      resumen();
    } catch {
      aviso('Algo falló al conectar con el pago. Intenta de nuevo o escríbenos por WhatsApp.');
      resumen();
    }
  });

  demoBox.addEventListener('click', async e => {
    const b = e.target.closest('[data-demo]');
    if (b) {
      await fetch('/api/demo-pago', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderId: st.pedido.orderId, resultado: b.dataset.demo }) });
      const status = b.dataset.demo === 'aprobado' ? 'approved' : 'rejected';
      location.href = `cita.html?bold-order-id=${encodeURIComponent(st.pedido.orderId)}&bold-tx-status=${status}`;
    } else if (e.target === demoBox) { demoBox.hidden = true; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') demoBox.hidden = true; });

  resumen();
  cargar();
  // Refresca los cupos cada 2 minutos por si alguien más agenda
  setInterval(() => { if (!document.hidden) cargar(); }, 120000);
})();
