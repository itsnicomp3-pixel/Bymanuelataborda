# By Manuela Taborda · web

Web del Hair Studio de terapias capilares: https://bymanuela.netlify.app

## Cómo se publica

Todo lo que se sube a la rama `main` de este repositorio se publica solo en Netlify en 1 o 2 minutos.
Si algo falla, Netlify deja la versión anterior en línea y el error queda en
https://app.netlify.com/projects/bymanuela/deploys

## Qué archivo es qué

| Archivo | Qué es |
|---|---|
| `plantilla-2-ritual.html` | la página principal (se publica como `index.html`) |
| `cita.html` | la página que ve la persona después de reservar (pago por transferencia) |
| `agenda.html` | la agenda de Manuela, con clave |
| `assets/` | fotos (`assets/img/`) y los scripts del carrito, la reserva y las animaciones |
| `netlify/functions/` | las funciones del servidor: reservar, estado, citas, contactos |
| `netlify/lib/agenda.mjs` | reglas de la agenda (horarios, días, adelanto) y las cuentas para transferir (`MEDIOS_PAGO`) |
| `preparar.mjs` | arma la carpeta `dist/` que se publica (solo la plantilla Ritual, cita y agenda) |
| `plantilla-1-esencia.html`, `plantilla-3-alquimia.html`, `index.html` | las otras dos propuestas y el selector; no se publican |

## Probar en el computador

```
npm install
npm run dev
```

Abre http://localhost:4410/plantilla-2-ritual.html. En local las citas se guardan en `.data/citas.json`
y la clave de la agenda es `manuela`.

## Claves

Las claves nunca van en el código. Se ponen en Netlify › Project configuration › Environment variables:
`ADMIN_CLAVE` (clave de la agenda), `ADELANTO`, `MINUTOS_TRANSFERENCIA`, `SITE_URL`.
Más detalle en `PUBLICAR-Y-CONECTAR-BOLD.md`.

## Trabajar entre dos

Antes de empezar a editar, trae lo último que subió el otro: `git pull`.
Al terminar: `git add -A`, `git commit -m "qué cambiaste"` y `git push`. Netlify publica solo.
