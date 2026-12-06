// GET /api/disponibilidad → días y horas libres para agendar.
import { REGLAS, SERVICIOS, store, claveCupo, cupoOcupado, diaAbierto, horaValida, hoyCO, sumarDias, json, boldListo, demoPermitido, metodoPago } from '../lib/agenda.mjs';

export default async () => {
  const db = await store();
  const hoy = hoyCO();
  const dias = [];
  for (let i = 0; i <= REGLAS.diasAdelante; i++) {
    const fecha = sumarDias(hoy, i);
    if (!diaAbierto(fecha)) continue;
    const horas = [];
    for (const hora of REGLAS.horas) {
      if (!horaValida(fecha, hora)) continue;
      if (cupoOcupado(await db.get(claveCupo(fecha, hora)))) continue;
      horas.push(hora);
    }
    if (horas.length) dias.push({ fecha, horas });
  }
  return json({ dias, servicios: SERVICIOS, adelanto: REGLAS.adelanto, pagoEnLinea: !!metodoPago(), demo: metodoPago() === 'demo', pago: metodoPago() });
};

export const config = { path: '/api/disponibilidad' };
