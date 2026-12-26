# Cuentas, guía gratuita, taller y consultoría de Arkez Research en staging

Modelo de producto:

| Oferta | Precio | Cómo se entrega |
| --- | --- | --- |
| Guía de comparación | Gratis | Al entrar por primera vez con Google. Se envía por Resend una sola vez por cuenta y el correo queda como lead en D1. |
| Plan Básico | USD 20 al mes | Suscripción en Stripe Checkout (modo prueba). Cada factura pagada (`invoice.paid`) suma 200 créditos. |
| Plan Plus | USD 49 al mes | Igual, con 600 créditos. El primer cobro envía el Taller + Guía Premium por Resend; las renovaciones no lo reenvían. |
| Taller Arkez + Guía Premium | USD 49, pago único | Stripe Checkout (modo prueba). El webhook acredita el pago y envía el material por Resend sin duplicar. |
| Consultoría y proyectos a medida | Por cotización | Formulario sin pago en línea. Se guarda en D1 y avisa por Resend a `ARKEZ_CONSULT_NOTIFY_TO`. |

Todas las ofertas muestran el aviso: *Contenido educativo; no constituye asesoría de inversión personalizada.*

**Mi cuenta** está en `/prototipos/arkez-integrado/research/cuenta/` y la consultoría en `/prototipos/arkez-integrado/research/consultoria/`. El saldo de Visual Stories es: 1 gratuita + 1 por cada pago único + (créditos de Básico y Plus acumulados ÷ 3, el costo de una Visual Story). Los créditos de pago se acumulan, como dice Planes. El resto de la tabla de créditos (bonos, regalos, adelantos, sesiones) llega en la siguiente fase. Con una suscripción pagada, Mi cuenta muestra **Administrar o cancelar mi suscripción**, que abre el portal de Stripe.

## Variables y enlaces en Cloudflare Pages

Configúralos en **Production** y en **Preview**, porque son entornos separados.

> Como el repositorio tiene `wrangler.jsonc`, el panel bloquea los enlaces y puede bloquear las variables de texto. `RESEARCH_DB` (D1) y `AI` se declaran en `wrangler.jsonc`. **Crea todas las demás como tipo *Secret*** en Settings → Variables and Secrets: el código las lee igual. Nunca las pegues en el chat ni en el repositorio.

| Nombre | Tipo | Valor |
| --- | --- | --- |
| `RESEARCH_DB` | Enlace D1 (en `wrangler.jsonc`) | `arkez-research-staging`, con 0001 a 0007 aplicadas |
| `ARKEZ_GOOGLE_CLIENT_ID` | Secreto | ID de cliente OAuth de Google (`….apps.googleusercontent.com`) |
| `ARKEZ_GOOGLE_CLIENT_SECRET` | Secreto | Secreto de ese cliente OAuth |
| `ARKEZ_SESSION_SECRET` | Secreto | Texto aleatorio de 32 caracteres o más que firma las sesiones (genéralo con `openssl rand -base64 48`) |
| `ARKEZ_STRIPE_TEST_KEY` | Secreto | `sk_test_…` o `rk_test_…` |
| `ARKEZ_STRIPE_TEST_WEBHOOK_SECRET` | Secreto | `whsec_…` del webhook de Stripe Sandbox |
| `ARKEZ_STRIPE_PRODUCT_TEST_PRICE` | Secreto | `price_…` del Taller Arkez + Guía Premium (USD 49, pago único) |
| `ARKEZ_STRIPE_BASICO_TEST_PRICE` | Secreto | `price_…` del Plan Básico (USD 20, mensual) |
| `ARKEZ_STRIPE_PLUS_TEST_PRICE` | Secreto | `price_…` del Plan Plus (USD 49, mensual) |
| `ARKEZ_STRIPE_PLUS_ANUAL_TEST_PRICE` | Secreto | `price_…` del Plan Plus anual (USD 490, anual). Sin él, la opción anual responde «config-price» |
| `ARKEZ_RESEND_KEY` | Secreto | Clave de Resend con permiso de envío |
| `ARKEZ_DELIVERY_FROM` | Secreto | Remitente verificado, p. ej. `Arkez Research <research@arkezinvest.com>` |
| `ARKEZ_CONSULT_NOTIFY_TO` | Secreto | Correo que recibe los avisos de consultoría |

`ARKEZ_STRIPE_GUIDE_TEST_PRICE` y `ARKEZ_STRIPE_WORKSHOP_TEST_PRICE` ya no se usan. Bórralas si existen.

## Activación

1. **D1.** Crea la base D1 de staging. Aplica en orden `deployment/research/0001.sql` a `0006.sql`. Si ya tiene las tres primeras, aplica `0004.sql` (tipos de consultoría), `0005.sql` (límite diario de ISA) `0006.sql` (planes Básico y Plus) y `0007.sql` (libro de créditos y pedidos; el servidor crea las tablas si faltan, pero la migración además pasa al historial las Visual Stories ya consultadas). Enlázala al proyecto Pages como `RESEARCH_DB`.
2. **Acceso con Google** (sin Supabase ni Firebase).
   - En [Google Cloud Console](https://console.cloud.google.com/) → **APIs y servicios → Pantalla de consentimiento de OAuth**: tipo *Externo*, nombre «Arkez Invest», correo de soporte y dominio `arkezinvest.com`. Ámbitos: solo `openid` y `email`. Publica la app para que cualquiera pueda entrar.
   - **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web.** En *URI de redireccionamiento autorizados* agrega cada dominio donde funcionará el acceso, con esta ruta exacta:
     - `https://trabajo-arkez-pulido.arkez-invest-staging.pages.dev/api/research/cuenta/google`
     - `https://arkezinvest.com/api/research/cuenta/google` (y `https://www.arkezinvest.com/...` si se usa)
   - Copia el ID y el secreto en Cloudflare como `ARKEZ_GOOGLE_CLIENT_ID` y `ARKEZ_GOOGLE_CLIENT_SECRET` (tipo *Secret*). Crea también `ARKEZ_SESSION_SECRET`.
   - La sesión dura 7 días en una cookie firmada (`__Host-arkez_research`). Cambiar `ARKEZ_SESSION_SECRET` cierra todas las sesiones.
   - `ARKEZ_AUTH_URL` y `ARKEZ_AUTH_KEY` (Supabase) ya no se usan. Bórralas si existen.
3. **Stripe Sandbox.** Crea un único producto, "Taller Arkez + Guía Premium", con un precio de pago único de USD 49. Configura su `price_…` como `ARKEZ_STRIPE_PRODUCT_TEST_PRICE` y guarda `ARKEZ_STRIPE_TEST_KEY` como secreto. Archiva los precios antiguos de USD 5 y USD 10.
   - **Planes mensuales.** En Product catalog → Add product crea «Arkez Básico» con precio *Recurring*, USD 20, *Monthly*, y «Arkez Plus» con precio *Recurring*, USD 49, *Monthly*. Copia cada `price_…` (no es secreto) en `ARKEZ_STRIPE_BASICO_TEST_PRICE` y `ARKEZ_STRIPE_PLUS_TEST_PRICE`.
   - **Plan anual.** En el mismo producto «Arkez Plus» agrega un segundo precio *Recurring*, USD 490, *Yearly*, y copia su `price_…` en `ARKEZ_STRIPE_PLUS_ANUAL_TEST_PRICE`. El cobro es uno al año; los 600 créditos se liberan uno por mes durante 12 meses. Si reembolsas un plan anual en Stripe, borra en D1 los meses que aún no llegan (`checkout_session` que empieza por el id de la factura).
   - **Portal de clientes.** En Settings → Billing → Customer portal pulsa *Activate test link* y permite cancelar la suscripción y actualizar el método de pago. Sin esto, el botón de cancelar de Mi cuenta da error.
4. **Webhook.** Registra `https://<dominio de staging>/api/research/pago` para `checkout.session.completed`, `checkout.session.async_payment_succeeded` e `invoice.paid` (este último acredita cada mes de Básico y Plus). Guarda el secreto como `ARKEZ_STRIPE_TEST_WEBHOOK_SECRET`. El webhook solo acepta eventos de prueba firmados, con importe 4900 USD centavos y referencia creada por el servidor. Un reenvío no duplica el pago, el crédito ni el correo: lo impiden la clave primaria de la sesión, `sent_at` y la `Idempotency-Key` de Resend.
5. **Resend.** Añade el dominio (mejor un subdominio, p. ej. `mail.arkezinvest.com`) y crea en Cloudflare DNS los registros que indique (MX, SPF/TXT y DKIM) en modo **DNS only** (nube gris). Cuando aparezca *Verified*, crea una clave con permiso *Sending access* y configura `ARKEZ_RESEND_KEY`, `ARKEZ_DELIVERY_FROM` (con ese dominio) y `ARKEZ_CONSULT_NOTIFY_TO`. Añadir registros DNS en un subdominio de envío no cambia la web.
6. **Redespliega** la rama para que tome las variables (Deployments → Retry deployment, o un nuevo push).

### Comprobaciones rápidas tras cada paso

| Después de | Comprueba | Resultado esperado |
| --- | --- | --- |
| D1 | Enviar el formulario de consultoría | «Recibimos tu solicitud» y una fila en `consult_requests` (verificado el 17/12/2026) |
| Google | Mi cuenta → Continuar con Google | Vuelves a Arkez con la sesión abierta y una fila en `research_leads` |
| Resend | Mismo acceso con un correo nuevo | Llega la Guía de comparación (PDF de 9 páginas) una sola vez |
| Stripe | Comprar el taller con `4242 4242 4242 4242` | Pago de USD 49 y correo con 4 adjuntos, entre ellos la Guía Premium |
| Stripe | Planes → Elegir Básico → pagar con `4242 4242 4242 4242` | Mi cuenta muestra 67 consultas (1 + 200 ÷ 3) y el botón de cancelar |
| Stripe | En la suscripción de prueba, *Advance time* un mes (Test clock) | Llega otro `invoice.paid` y el saldo sube 66 |

## Guía gratuita y leads

- Al entrar con Google, el servidor crea o actualiza `research_leads`. La casilla de novedades empieza desmarcada; `marketing_consent` solo pasa a 1 si el usuario la marca. Un acceso posterior sin marcarla no retira el consentimiento. Para retirarlo se usa el botón de Mi cuenta (acción `consent`).
- La guía (`deployment/research/privado/guia-de-comparacion.pdf`, fuera de la exportación pública como la Guía Premium) se envía una vez por cuenta con la clave `research-guide/<cuenta>`. Si Resend falla, el acceso funciona igual y el envío se reintenta en el próximo acceso durante 23 horas.
- La última página del PDF invita al taller de USD 49. Para regenerarla con la URL pública: `ARKEZ_TALLER_URL=https://… python3 scripts/generate-free-guide.py`.
- Exporta leads con consentimiento: `SELECT email, consent_at FROM research_leads WHERE marketing_consent = 1;`

## Consultoría

- Endpoint `POST /api/consultoria` con JSON: `name`, `email`, `company` (opcional), `projectType` (`consultoria` | `estructuracion` | `a-medida`), `budget` (`<1000` | `1000-5000` | `5000+`), `description` (20–4.000 caracteres) y `website` (campo trampa, vacío).
- Antispam: el campo trampa responde 200 sin guardar nada. Se admiten como máximo 3 solicitudes por IP por hora y 30 en total por hora; por encima responde 429 con `Retry-After: 3600`. La IP no se guarda: se usa un hash truncado con sal diaria.
- Además, conviene una regla de Rate limiting de Cloudflare sobre `/api/consultoria` y `/api/research/cuenta`.
- Consulta las solicitudes: `SELECT created_at, name, email, company, project_type, budget, notified_at FROM consult_requests ORDER BY created_at DESC;`

## Prueba de punta a punta en homologación

1. Entra a Mi cuenta con una cuenta de Google de prueba, marcando o no la casilla. Comprueba que llega la guía y que aparece una fila en `research_leads`.
2. Vuelve a entrar con el mismo correo y comprueba que no llega una segunda guía.
3. Compra el taller con la tarjeta `4242 4242 4242 4242`. Comprueba el importe de USD 49, el crédito, la factura y los adjuntos (Guía Premium PDF, cuaderno PDF, laboratorio XLSX y bienvenida).
4. Reenvía el evento desde Stripe y comprueba que no se duplican el correo ni el crédito.
5. Envía el formulario de consultoría y comprueba la fila en `consult_requests` y el aviso en `ARKEZ_CONSULT_NOTIFY_TO`. Envía 4 solicitudes desde la misma conexión y comprueba el 429.

Pruebas automáticas: `node --test tests/research-account.test.mjs` (simulación de Google OAuth, Stripe, Resend y D1 sobre SQLite con las tres migraciones).

## Pendiente antes de cobrar de verdad

- **Guía Premium:** `deployment/research/privado/guia-premium-arkez.pdf` (57 páginas: diagnóstico, cinco conceptos, mapa de 24 instrumentos, Buffett, Bogle, Graham, Lynch y Dalio, 7 carteras modelo en gráficos circulares, 3 casos, cripto paso a paso, el método de fases de Weinstein con el caso del líder en compresión, tamaño de posición, 12 reglas de riesgo, Radar del inversionista con datos semanales de `radar-data.json` (ciclo de tasas, rotación sectorial, 13F, congresistas, insiders, resultados, lock-ups, vencimientos, dólares a largo plazo, backtests de 10 años y marco legal), due diligence, prueba piloto y plan de 90 días). Se genera con `python3 scripts/generate-premium-guide.py` (tipografía: `ARKEZ_GUIDE_THEME=A|B|C`, fuentes OFL en `scripts/fonts/`, ilustraciones en `scripts/guide-art/`); todas las cifras se calculan en el script (el Radar usa `scripts/radar_lab.py`, que replica `radar-lab.ts`; para actualizar los datos: descarga las series de Yahoo Finance y ejecuta `python3 scripts/build-radar-data.py <carpeta>`). No está en `public/`: `package-staging.mjs` la copia solo al paquete de staging y el worker responde 404 a `/recursos/privado/*`; solo se entrega como adjunto del pedido. Antes de producción, revisa el contenido con un asesor legal.
- **Facturación:** la factura de Stripe en modo de prueba no tiene validez fiscal. Antes de cobrar en Colombia, confirma con el responsable de facturación el flujo de facturación electrónica ante la DIAN.
- **Pasarela:** Stripe exige una entidad en un país soportado (por ejemplo, una LLC en EE. UU.).
- Las entregas pendientes se reintentan desde el webhook. Si un correo queda en estado incierto más de 23 horas después del primer intento, revisa Resend antes de reenviarlo manualmente.

## Panel del dueño (`/admin/`)

Muestra cuentas, registros con consentimiento, pagos por plan, ingresos de 30 días, consultas, uso de ISA del día y las Visual Stories más pedidas, con descarga en CSV (registros, pagos, consultas).

1. En Cloudflare → Pages → arkez-invest-staging → Settings → Variables and Secrets, crea el **secreto** `ARKEZ_ADMIN_EMAILS` con tu correo de Google (varios, separados por coma). Tipo *Secret*, nunca en el repositorio.
2. Redespliega.
3. Abre `/prototipos/arkez-integrado/admin/` y entra con Google.

Cualquier otra persona recibe 404 en `/api/admin`. Los CSV neutralizan fórmulas (`=`, `+`, `-`, `@`) para que Excel no ejecute lo que escribió un visitante.
Las visitas y el tráfico se ven en Cloudflare Web Analytics (gratis, sin cookies): Analytics & Logs → Web Analytics → activar para el dominio.
