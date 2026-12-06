// POST /api/demo-pago → solo funciona mientras NO haya llaves de Bold.
// Simula un pago aprobado o rechazado para probar el agendamiento sin cobrar.
import { metodoPago, aplicarEstado, json } from '../lib/agenda.mjs';

export default async (req) => {
  if (metodoPago() !== 'demo') return json({ error: 'El modo demostración no está activo.' }, 403);
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const { orderId, resultado } = await req.json().catch(() => ({}));
  if (!/^BMT-[\w-]{1,56}$/.test(orderId || '')) return json({ error: 'Orden no válida' }, 400);
  const orden = await aplicarEstado(orderId, resultado === 'rechazado' ? 'REJECTED' : 'APPROVED', { metodo: 'DEMO' });
  if (!orden) return json({ error: 'No encontramos esa cita' }, 404);
  return json({ ok: true, estado: orden.estado });
};

export const config = { path: '/api/demo-pago' };
