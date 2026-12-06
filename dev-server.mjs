// Servidor local: sirve la web y las funciones /api/* igual que Netlify, guardando las citas en .data/citas.json.
// Uso: node dev-server.mjs   (puerto 4410, o PORT=xxxx)
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = dirname(fileURLToPath(import.meta.url));
process.chdir(raiz);

// Carga .env si existe
if (existsSync('.env')) {
  for (const linea of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = linea.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
process.env.CITAS_LOCAL = '1';
process.env.ADMIN_CLAVE ||= 'manuela';

// Rutas de las funciones según su config.path
const rutas = {};
for (const f of await readdir('netlify/functions')) {
  if (!f.endsWith('.mjs')) continue;
  const mod = await import(pathToFileURL(join(raiz, 'netlify/functions', f)).href);
  if (mod.config?.path) rutas[mod.config.path] = mod.default;
}

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon' };

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    const fn = rutas[url.pathname];
    if (fn) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks);
      const r = await fn(new Request(url, { method: req.method, headers: req.headers, body }), {});
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
      return;
    }
    let ruta = decodeURIComponent(url.pathname);
    if (ruta === '/') ruta = '/plantilla-2-ritual.html';
    const archivo = normalize(join(raiz, ruta));
    if (!archivo.startsWith(raiz) || /[\\/](\.env|\.data|netlify|node_modules)/.test(archivo.slice(raiz.length))) {
      res.writeHead(403).end('No permitido'); return;
    }
    const datos = await readFile(archivo);
    res.writeHead(200, { 'content-type': tipos[extname(archivo)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(datos);
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') { res.writeHead(404).end('No encontrado'); return; }
    console.error(e); res.writeHead(500).end('Error');
  }
}).listen(process.env.PORT || 4410, () => console.log(`By Manuela web en http://localhost:${process.env.PORT || 4410}`));
