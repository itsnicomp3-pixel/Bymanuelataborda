// Arma la carpeta dist/ que se publica en Netlify: solo la web elegida (Ritual) y lo que usa.
import { rm, mkdir, cp, readdir } from 'node:fs/promises';

const dist = 'dist';
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

await cp('plantilla-2-ritual.html', `${dist}/index.html`);
await cp('cita.html', `${dist}/cita.html`);
await cp('agenda.html', `${dist}/agenda.html`);
// assets sin la carpeta raw (originales y copias de respaldo)
await cp('assets', `${dist}/assets`, { recursive: true, filter: src => !/[\\/]raw([\\/]|$)/.test(src) });

console.log('dist listo:', (await readdir(dist)).join(', '));
