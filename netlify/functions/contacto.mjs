// /api/contacto
//   POST → guarda a la persona que pidió información de un plan (nombre, celular, correo).
//          Una ficha por celular: si vuelve a escribir, se actualiza y se suma el plan a sus intereses.
//   GET  → lista de contactos para Manuela (pide x-clave = ADMIN_CLAVE). ?formato=csv descarga el archivo.
import { store, json, limpiar } from '../lib/agenda.mjs';
import { timingSafeEqual } from 'node:crypto';

const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default async (req) => {
  const db = await store();

  if (req.method === 'POST') {
    let b;
    try { b = await req.json(); } catch { return json({ error: 'Datos inválidos' }, 400); }
    if (b.web) return json({ ok: true }); // campo trampa: lo llenan los robots, no las personas

    const nombre = limpiar(b.nombre, 60);
    const digitos = String(b.telefono ?? '').replace(/\D/g, '');
    const celular = digitos.length === 12 && digitos.startsWith('57') ? digitos.slice(2) : digitos;
    const email = limpiar(b.email, 100).toLowerCase();
    const interes = limpiar(b.interes, 400);
    const origen = limpiar(b.origen || 'plan', 20);

    if (nombre.length < 2) return json({ error: 'Escribe tu nombre.' }, 400);
    if (!/^3\d{9}$/.test(celular)) return json({ error: 'Escribe un celular de 10 dígitos que empiece por 3.' }, 400);
    if (!CORREO.test(email)) return json({ error: 'Revisa tu correo.' }, 400);
    if (b.acepta !== true) return json({ error: 'Necesitamos tu autorización para guardar tus datos.' }, 400);

    const clave = `contacto/${celular}`;
    const ahora = new Date().toISOString();
    const previo = await db.get(clave);
    const ficha = {
      celular, nombre, email,
      creado: previo?.creado || ahora,
      actualizado: ahora,
      origen: previo?.origen || origen,
      intereses: [...(previo?.intereses || []), { interes, fecha: ahora }].slice(-20),
      autorizaDatos: ahora
    };
    await db.set(clave, ficha);
    return json({ ok: true, nuevo: !previo });
  }

  if (req.method === 'GET') {
    const admin = process.env.ADMIN_CLAVE;
    if (!admin) return json({ error: 'Falta configurar ADMIN_CLAVE.' }, 503);
    if (!igual(req.headers.get('x-clave') || '', admin)) return json({ error: 'Clave incorrecta' }, 401);

    const contactos = [];
    for (const k of await db.keys('contacto/')) { const c = await db.get(k); if (c) contactos.push(c); }
    contactos.sort((a, b) => b.actualizado.localeCompare(a.actualizado));

    if (new URL(req.url).searchParams.get('formato') === 'csv') {
      const celda = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const filas = [['Nombre', 'Celular', 'Correo', 'Último interés', 'Todos los intereses', 'Primer contacto', 'Último contacto']]
        .concat(contactos.map(c => [c.nombre, c.celular, c.email, c.intereses.at(-1)?.interes,
          c.intereses.map(i => i.interes).join(' | '), c.creado.slice(0, 10), c.actualizado.slice(0, 10)]));
      return new Response('﻿' + filas.map(f => f.map(celda).join(',')).join('\r\n'), {
        headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="contactos-bymanuela.csv"', 'cache-control': 'no-store' }
      });
    }
    return json({ contactos });
  }

  return json({ error: 'Método no permitido' }, 405);
};

export const config = { path: '/api/contacto' };
