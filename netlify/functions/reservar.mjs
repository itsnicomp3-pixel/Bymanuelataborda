// POST /api/reservar → guarda el cupo y devuelve cómo pagar el adelanto:
//   transferencia (Nequi, Bancolombia, llave Bre-B o Daviplata, que Manuela confirma), Bold (pasarela) o demostración (solo local).
import {
  REGLAS, SERVICIOS, store, claveCupo, claveOrden, cupoOcupado, horaValida,
  nuevoId, firmaIntegridad, metodoPago, json, limpiar, ahora
} from '../lib/agenda.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  let d;
  try { d = await req.json(); } catch { return json({ error: 'Datos no válidos' }, 400); }

  const fecha = limpiar(d.fecha, 10), hora = limpiar(d.hora, 5);
  const servicio = limpiar(d.servicio, 60);
  const nombre = limpiar(d.nombre, 80), telefono = limpiar(d.telefono, 20).replace(/[^\d+ ]/g, '');
  const email = limpiar(d.email, 100), nota = limpiar(d.nota, 300);

  if (!SERVICIOS.includes(servicio)) return json({ error: 'Elige un servicio de la lista.' }, 400);
  if (!horaValida(fecha, hora)) return json({ error: 'Ese horario ya no está disponible. Elige otro.' }, 409);
  if (nombre.length < 3) return json({ error: 'Escribe tu nombre completo.' }, 400);
  if (telefono.replace(/\D/g, '').length < 10) return json({ error: 'Escribe un celular válido (10 dígitos).' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Escribe un correo válido.' }, 400);

  const metodo = metodoPago();
  if (!metodo) return json({ error: 'El pago en línea aún no está activo. Agenda por WhatsApp al 320 675 0506.' }, 503);

  const db = await store();
  if (cupoOcupado(await db.get(claveCupo(fecha, hora)))) {
    return json({ error: 'Alguien acaba de tomar ese horario. Elige otro.' }, 409);
  }

  const orderId = nuevoId(fecha, hora);
  const monto = REGLAS.adelanto;
  const minutos = metodo === 'transferencia' ? REGLAS.minutosTransferencia : REGLAS.minutosReserva;
  const vence = ahora() + minutos * 60e3;
  const orden = { orderId, fecha, hora, servicio, nombre, telefono, email, nota, monto, estado: 'pendiente', vence,
    metodo: metodo === 'transferencia' ? 'Transferencia' : metodo === 'demo' ? 'DEMO' : '', creada: new Date().toISOString() };
  await db.set(claveOrden(orderId), orden);
  await db.set(claveCupo(fecha, hora), { estado: 'pendiente', orderId, vence });

  const origen = process.env.SITE_URL || new URL(req.url).origin;
  const descripcion = `Adelanto cita ${servicio} ${fecha} ${hora}`.slice(0, 100);

  if (metodo === 'transferencia') {
    return json({ orderId, metodo, monto, vence, redireccion: `${origen}/cita.html?orden=${orderId}` });
  }
  if (metodo === 'demo') {
    return json({ orderId, metodo, demo: true, monto, descripcion, redireccion: `${origen}/cita.html?bold-order-id=${orderId}` });
  }
  return json({
    orderId, metodo, demo: false, monto, descripcion,
    bold: {
      orderId, currency: 'COP', amount: String(monto),
      apiKey: process.env.BOLD_API_KEY,
      integritySignature: firmaIntegridad(orderId, monto, 'COP'),
      redirectionUrl: `${origen}/cita.html`,
      description: descripcion
    }
  });
};

export const config = { path: '/api/reservar' };
