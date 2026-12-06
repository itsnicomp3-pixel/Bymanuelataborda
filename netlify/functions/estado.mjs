// GET /api/estado?orden=BMT-... → estado de una cita para la página de confirmación.
// Si se paga por transferencia, también devuelve las cuentas y hasta cuándo se guarda el cupo.
import { store, claveOrden, boldListo, consultarBold, aplicarEstado, MEDIOS_PAGO, esTransferencia, json } from '../lib/agenda.mjs';

export default async (req) => {
  const orderId = new URL(req.url).searchParams.get('orden') || '';
  if (!/^BMT-[\w-]{1,56}$/.test(orderId)) return json({ error: 'Orden no válida' }, 400);
  const db = await store();
  let orden = await db.get(claveOrden(orderId));
  if (!orden) return json({ error: 'No encontramos esa cita' }, 404);

  // Bold: si sigue pendiente, preguntamos (el webhook puede tardar hasta 10 minutos).
  if (orden.estado === 'pendiente' && !esTransferencia(orden.metodo) && boldListo()) {
    const v = await consultarBold(orderId).catch(() => null);
    if (v?.payment_status) {
      orden = (await aplicarEstado(orderId, v.payment_status, { metodo: v.payment_method })) || orden;
      if (v.payment_status === 'PENDING' || v.payment_status === 'PROCESSING') orden = { ...orden, procesando: true };
    }
  }
  const { fecha, hora, servicio, nombre, monto, procesando, vence, metodo } = orden;
  let estado = orden.estado;
  if (estado === 'pendiente' && vence < Date.now()) estado = 'vencida';
  const r = { orderId, fecha, hora, servicio, nombre: nombre.split(' ')[0], monto, estado, procesando: !!procesando, metodo: metodo || '' };
  if (esTransferencia(metodo) && estado === 'pendiente') Object.assign(r, { metodo: 'Transferencia', vence, medios: MEDIOS_PAGO });
  return json(r);
};

export const config = { path: '/api/estado' };
