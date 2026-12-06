// /api/citas → agenda de Manuela. Pide la clave de ADMIN_CLAVE en el encabezado x-clave.
//   GET  → lista de citas (?todas=1 incluye pasadas, vencidas y liberadas).
//   POST → { orderId, accion: 'pagada' | 'liberar' }: Manuela confirma una transferencia o libera el cupo.
import { store, hoyCO, json, claveOrden, claveCupo, cupoOcupado, aplicarEstado } from '../lib/agenda.mjs';
import { timingSafeEqual } from 'node:crypto';

const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export default async (req) => {
  const clave = process.env.ADMIN_CLAVE;
  if (!clave) return json({ error: 'Falta configurar ADMIN_CLAVE.' }, 503);
  if (!igual(req.headers.get('x-clave') || '', clave)) return json({ error: 'Clave incorrecta' }, 401);
  const db = await store();

  if (req.method === 'POST') {
    const { orderId, accion } = await req.json().catch(() => ({}));
    if (!/^BMT-[\w-]{1,56}$/.test(orderId || '')) return json({ error: 'Orden no válida' }, 400);
    const orden = await db.get(claveOrden(orderId));
    if (!orden) return json({ error: 'No encontramos esa cita' }, 404);
    const cupo = await db.get(claveCupo(orden.fecha, orden.hora));

    if (accion === 'pagada') {
      if (orden.estado === 'pagada') return json({ ok: true, estado: 'pagada' });
      // Si el tiempo venció y otra persona tomó ese horario, no se confirma encima.
      if (cupo && cupo.orderId !== orderId && cupoOcupado(cupo)) {
        return json({ error: 'Ese horario ya lo tomó otra persona. Escríbele para moverle la cita.' }, 409);
      }
      if (orden.estado !== 'pendiente') { orden.estado = 'pendiente'; await db.set(claveOrden(orderId), orden); }
      const o = await aplicarEstado(orderId, 'APPROVED', { metodo: orden.metodo || 'Transferencia', confirmadaPor: 'Manuela' });
      return json({ ok: true, estado: o.estado });
    }
    if (accion === 'liberar') {
      if (orden.estado === 'pagada') return json({ error: 'Esta cita ya está pagada; no se libera desde aquí.' }, 409);
      orden.estado = 'liberada';
      await db.set(claveOrden(orderId), orden);
      if (cupo && cupo.orderId === orderId) await db.del(claveCupo(orden.fecha, orden.hora));
      return json({ ok: true, estado: 'liberada' });
    }
    return json({ error: 'Acción no válida' }, 400);
  }

  const desde = new URL(req.url).searchParams.get('todas') ? '0000-00-00' : hoyCO();
  const citas = [];
  for (const k of await db.keys('orden/')) {
    const o = await db.get(k);
    if (!o || o.fecha < desde) continue;
    if (o.estado === 'pendiente' && o.vence < Date.now()) o.estado = 'vencida';
    citas.push(o);
  }
  citas.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  return json({ citas });
};

export const config = { path: '/api/citas' };
