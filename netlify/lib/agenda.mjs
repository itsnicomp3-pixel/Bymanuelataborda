// Reglas del agendamiento y utilidades compartidas por las funciones de Netlify.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

// ---- Reglas del estudio (cámbialas aquí) ----
export const REGLAS = {
  horas: ['09:30', '11:30', '14:30', '16:30'],   // citas del día
  diasAbiertos: [1, 2, 3, 4, 5, 6],              // lunes (1) a sábado (6)
  domingosDiciembre: true,                        // todos los domingos de diciembre
  domingosAbiertos: [],                           // otros domingos abiertos, ej. ['2027-01-10', '2027-01-24']
  cerrados: [],                                   // días sin citas, ej. ['2026-12-25', '2027-01-01']
  diasAdelante: 45,                               // hasta cuántos días adelante se puede agendar
  horasMinimas: 3,                                // anticipación mínima para una cita del mismo día
  minutosReserva: 40,                             // cuánto se guarda el cupo mientras se paga con Bold
  minutosTransferencia: Number(process.env.MINUTOS_TRANSFERENCIA || 120), // cuánto se guarda el cupo mientras llega la transferencia
  adelanto: Number(process.env.ADELANTO || 50000) // valor del adelanto al agendar
};

// ---- Transferencia directa: la persona paga a una de estas cuentas y Manuela confirma en /agenda.html ----
// Cámbialas aquí. "copiar" es lo que se copia al tocar el botón; "ver" es como se muestra.
export const MEDIOS_PAGO = [
  { id: 'nequi', nombre: 'Nequi', etiqueta: 'Celular Nequi', ver: '311 605 8627', copiar: '3116058627',
    ayuda: 'En la app Nequi toca Envía › Envía plata y pega el número.' },
  { id: 'bancolombia', nombre: 'Bancolombia', etiqueta: 'Ahorros Bancolombia', ver: '270 615301 81', copiar: '27061530181',
    ayuda: 'Cuenta de ahorros. Desde la app Bancolombia o cualquier banco: Transferir › a cuenta de ahorros Bancolombia.' },
  { id: 'llave', nombre: 'Llave', etiqueta: 'Llave Bre-B', ver: '@3206750506', copiar: '@3206750506',
    ayuda: 'Desde cualquier banco o billetera: Transferir con llave y pega la llave. Llega al instante.' },
  { id: 'daviplata', nombre: 'Daviplata', etiqueta: 'Celular Daviplata', ver: '311 605 8627', copiar: '3116058627',
    ayuda: 'En la app Daviplata toca Pasar plata y pega el número.' }
];

// Cómo se paga el adelanto: transferencia si hay cuentas (y no se apagó con PAGO_TRANSFERENCIA=0);
// si no, Bold; si no, demostración (solo local).
export const transferenciaLista = () => MEDIOS_PAGO.length > 0 && process.env.PAGO_TRANSFERENCIA !== '0';
export const metodoPago = () => transferenciaLista() ? 'transferencia' : boldListo() ? 'bold' : demoPermitido() ? 'demo' : null;
export const esTransferencia = metodo => metodo === 'Transferencia' || metodo === 'Nequi';

export const SERVICIOS = [
  'Diagnóstico con tricoscopio',
  'Terapia Bajo Cero', 'Terapia Bio Molecular', 'Terapia Ácido Hialurónico', 'Terapia S.O.S',
  'Nanoterapia', 'Terapia Kids',
  'Terapia Detox', 'Terapia Alta Frecuencia',
  'Ritual de Rizos', 'Ritual de Color', 'Ritual Men Care', 'Ritual Express',
  'Plan capilar (te asesoramos)'
];

// ---- Fechas en hora de Colombia (UTC-5, sin horario de verano) ----
const TZ = '-05:00';
export const ahora = () => Date.now();
export const instante = (fecha, hora) => Date.parse(`${fecha}T${hora}:00${TZ}`);
export const hoyCO = () => new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
export const sumarDias = (fecha, n) => new Date(Date.parse(fecha + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const diaSemana = fecha => new Date(fecha + 'T12:00:00Z').getUTCDay();

export function diaAbierto(fecha) {
  if (REGLAS.cerrados.includes(fecha)) return false;
  const d = diaSemana(fecha);
  if (d === 0) return (REGLAS.domingosDiciembre && fecha.slice(5, 7) === '12') || REGLAS.domingosAbiertos.includes(fecha);
  return REGLAS.diasAbiertos.includes(d);
}

export function horaValida(fecha, hora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !REGLAS.horas.includes(hora)) return false;
  if (!diaAbierto(fecha)) return false;
  const t = instante(fecha, hora);
  if (t < ahora() + REGLAS.horasMinimas * 3600e3) return false;
  if (fecha > sumarDias(hoyCO(), REGLAS.diasAdelante)) return false;
  return true;
}

// ---- Almacenamiento: Netlify Blobs en línea, un archivo JSON en local ----
let _store;
export async function store() {
  if (_store) return _store;
  if (process.env.CITAS_LOCAL === '1') {
    const file = join(process.env.CITAS_DIR || '.data', 'citas.json');
    const load = async () => { try { return JSON.parse(await readFile(file, 'utf8')); } catch { return {}; } };
    const save = async db => { await mkdir(dirname(file), { recursive: true }); await writeFile(file, JSON.stringify(db, null, 2)); };
    _store = {
      get: async k => (await load())[k] ?? null,
      set: async (k, v) => { const db = await load(); db[k] = v; await save(db); },
      del: async k => { const db = await load(); delete db[k]; await save(db); },
      keys: async prefix => Object.keys(await load()).filter(k => k.startsWith(prefix))
    };
  } else {
    const { getStore } = await import('@netlify/blobs');
    const s = getStore({ name: 'citas', consistency: 'strong' });
    _store = {
      get: k => s.get(k, { type: 'json' }),
      set: (k, v) => s.setJSON(k, v),
      del: k => s.delete(k),
      keys: async prefix => (await s.list({ prefix })).blobs.map(b => b.key)
    };
  }
  return _store;
}

export const claveCupo = (fecha, hora) => `cupo/${fecha}/${hora.replace(':', '')}`;
export const claveOrden = id => `orden/${id}`;

// Un cupo está ocupado si está pagado, o si alguien lo está pagando y no ha vencido.
export const cupoOcupado = c => !!c && (c.estado === 'pagada' || (c.estado === 'pendiente' && c.vence > ahora()));

// ---- Bold ----
export const boldListo = () => !!(process.env.BOLD_API_KEY && process.env.BOLD_SECRET_KEY);
// Modo demostración: solo sin llaves y solo en local o si se activa a propósito con DEMO_PAGOS=1.
export const demoPermitido = () => !boldListo() && (process.env.CITAS_LOCAL === '1' || process.env.DEMO_PAGOS === '1');
export const firmaIntegridad = (orderId, monto, divisa = 'COP') =>
  createHash('sha256').update(`${orderId}${monto}${divisa}${process.env.BOLD_SECRET_KEY}`).digest('hex');

// Bold firma el webhook con HMAC-SHA256 del cuerpo en Base64. En modo de pruebas la llave es ''.
export function webhookValido(cuerpo, firma) {
  if (!firma) return false;
  const llave = process.env.BOLD_MODO === 'pruebas' ? '' : (process.env.BOLD_SECRET_KEY || '');
  const esperado = createHmac('sha256', llave).update(Buffer.from(cuerpo).toString('base64')).digest('hex');
  const a = Buffer.from(esperado), b = Buffer.from(String(firma));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function consultarBold(orderId) {
  const r = await fetch(`https://payments.api.bold.co/v2/payment-voucher/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `x-api-key ${process.env.BOLD_API_KEY}` }
  });
  if (!r.ok) return null;
  return r.json();
}

// Pasa una orden a pagada o la libera, según el estado de Bold.
export async function aplicarEstado(orderId, estadoBold, extra = {}) {
  const db = await store();
  const orden = await db.get(claveOrden(orderId));
  if (!orden) return null;
  if (estadoBold === 'APPROVED' || estadoBold === 'SALE_APPROVED') {
    if (orden.estado !== 'pagada') {
      Object.assign(orden, { estado: 'pagada', pagadaEn: new Date().toISOString(), ...extra });
      await db.set(claveOrden(orderId), orden);
      await db.set(claveCupo(orden.fecha, orden.hora), { estado: 'pagada', orderId, vence: 0 });
    }
  } else if (['REJECTED', 'FAILED', 'VOIDED', 'SALE_REJECTED'].includes(estadoBold)) {
    if (orden.estado === 'pendiente') {
      orden.estado = 'rechazada';
      await db.set(claveOrden(orderId), orden);
      const cupo = await db.get(claveCupo(orden.fecha, orden.hora));
      if (cupo && cupo.orderId === orderId) await db.del(claveCupo(orden.fecha, orden.hora));
    }
  }
  return orden;
}

export const nuevoId = (fecha, hora) => `BMT-${fecha.replace(/-/g, '')}-${hora.replace(':', '')}-${randomBytes(3).toString('hex')}`;

export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

export const limpiar = (v, max = 80) => String(v ?? '').replace(/[<>]/g, '').trim().slice(0, max);
