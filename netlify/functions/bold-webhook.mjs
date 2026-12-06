// POST /api/bold-webhook → Bold avisa aquí cuando un pago se aprueba o se rechaza.
// Configúralo en bold.co › Integraciones › Webhooks con la URL https://<tu-dominio>/api/bold-webhook
import { webhookValido, aplicarEstado, json } from '../lib/agenda.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
  const cuerpo = await req.text();
  if (!webhookValido(cuerpo, req.headers.get('x-bold-signature'))) return json({ error: 'Firma no válida' }, 400);

  let evento;
  try { evento = JSON.parse(cuerpo); } catch { return json({ error: 'JSON no válido' }, 400); }
  const orderId = evento?.data?.metadata?.reference;
  if (orderId && /^BMT-/.test(orderId)) {
    await aplicarEstado(orderId, evento.type, {
      boldPago: evento.data.payment_id, metodo: evento.data.payment_method, montoPagado: evento.data.amount?.total
    });
  }
  return json({ ok: true });
};

export const config = { path: '/api/bold-webhook' };
