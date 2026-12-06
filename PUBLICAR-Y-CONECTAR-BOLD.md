# Publicar la web y recibir los adelantos

## Cómo se cobra hoy: transferencia (Nequi, Bancolombia, llave Bre-B o Daviplata)

1. La persona elige terapia, día y hora, deja sus datos y toca **Reservar y pagar adelanto**.
2. El horario queda guardado **2 horas** (`MINUTOS_TRANSFERENCIA`). La página le muestra el valor y unas pestañas
   deslizables con los cuatro medios (cada uno con su color y botón **Copiar**), y un botón para mandar el
   comprobante por WhatsApp que ya dice por qué medio pagó.
3. Manuela ve el pago, entra a `/agenda.html` con su clave y toca **Marcar pagada**.
   La página de la persona cambia sola a "¡Tu cita está lista!".
4. Si nadie paga, el horario se libera solo al terminar el tiempo. Manuela también puede tocar **Liberar cupo**.
   Si alguien pagó tarde, **Marcar pagada** igual funciona mientras nadie más haya tomado ese horario.

**Las cuentas se cambian en** `netlify/lib/agenda.mjs` → `MEDIOS_PAGO` (nombre, número que se ve, número que se
copia y la ayuda de cada uno). Para quitar un medio, borra su línea.

Variables en Netlify (Site configuration › Environment variables):

| Variable | Valor |
|---|---|
| `ADMIN_CLAVE` | la clave de Manuela para `/agenda.html` (obligatoria) |
| `ADELANTO` | `50000` |
| `MINUTOS_TRANSFERENCIA` | `120` (opcional) |

---

# Opcional, más adelante: cobro automático con Bold (PSE)

Si se ponen las llaves de Bold y la variable `PAGO_TRANSFERENCIA=0`, la web cobra por la pasarela de Bold y confirma sola.

## 1. Llaves de Bold (empieza con las de pruebas)

1. Entra a bold.co › **Integraciones** › **Llaves de integración** (Botón de pagos).
2. Copia la **llave de identidad** y la **llave secreta** de **pruebas**. Las dos deben ser del mismo ambiente.
3. Nunca pegues la llave secreta en el chat ni en la web: va solo en las variables de Netlify o en el archivo `.env`.

## 2. Publicar en Netlify

1. En Netlify: **Add new site › Deploy manually** y arrastra la carpeta `bymanuela-web`
   (o conéctala a un repositorio de GitHub, mejor a largo plazo).
2. En **Site configuration › Environment variables** crea:

| Variable | Valor |
|---|---|
| `BOLD_API_KEY` | llave de identidad |
| `BOLD_SECRET_KEY` | llave secreta |
| `BOLD_MODO` | `pruebas` (luego `produccion`) |
| `SITE_URL` | la dirección de la web, con https |
| `ADELANTO` | `50000` |
| `ADMIN_CLAVE` | una clave para que Manuela vea sus citas |

3. Vuelve a publicar después de crear las variables.

## 3. Aviso de pagos (webhook)

En bold.co › **Integraciones** › **Webhooks** › **Configurar webhook** pon:
`https://TU-DOMINIO/api/bold-webhook`
(en pruebas se usa “webhooks de prueba” y el botón “Probar el webhook” del comprobante).

## 4. Probar y pasar a cobrar de verdad

- Agenda una cita y paga con PSE escogiendo el banco de prueba que aprueba, o con la tarjeta de
  prueba `4111 1111 1111 1111`.
- Mira la cita en `https://TU-DOMINIO/agenda.html` con tu `ADMIN_CLAVE`.
- Cuando todo salga bien, cambia las llaves por las de **producción**, pon `BOLD_MODO=produccion`,
  actualiza el webhook de producción y vuelve a publicar.

## Probar en este computador

`node dev-server.mjs` y abre http://localhost:4410. Sin llaves funciona en **modo de prueba**
(simula el pago, no cobra). La agenda de Manuela queda en http://localhost:4410/agenda.html con la clave `manuela`.
Publicada sin llaves, la web no confirma citas: manda a WhatsApp.

## Dónde se cambian las reglas

`netlify/lib/agenda.mjs`, arriba del todo: horas de cita, días abiertos, domingos abiertos
(“un domingo cada 15 días”: escribe las fechas en `domingosAbiertos`), días cerrados, cuántos días
adelante se puede agendar y cuánto se guarda el cupo mientras se paga.

## Contactos de los planes

Cuando alguien da clic en un plan, la página le pide nombre, celular y correo (con su autorización para guardar los datos), los guarda y abre WhatsApp con un mensaje que ya trae su nombre y el plan. Si la misma persona vuelve, se actualiza su ficha y se suma el plan a sus intereses.

Para verlos: entra a `/agenda.html`, escribe la clave (`ADMIN_CLAVE`) y abre la pestaña **Contactos de planes**. El botón **Descargar Excel (CSV)** baja la lista completa. Se guardan en el mismo almacén de las citas (Netlify Blobs), no hay que configurar nada más.
