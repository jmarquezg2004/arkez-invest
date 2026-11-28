# Cuentas, facturas y entregas de Arkez Research en staging

**Mi cuenta** está en `/prototipos/arkez-integrado/research/cuenta/`. El correo verificado identifica la cuenta. El saldo incluye una consulta gratuita y una adicional por cada pago de prueba confirmado. Abrir otra vez el mismo símbolo conserva el saldo. Los fallos de generación liberan la reserva. D1 guarda las historias completadas para que se puedan volver a abrir sin IA.

## Activación

1. Crea una base D1 para staging, aplica `deployment/research/0001.sql` y `deployment/research/0002.sql` en orden y enlázala al proyecto Pages como `RESEARCH_DB`. Si la base ya tiene la primera migración, aplica únicamente la segunda.
2. Configura Supabase Auth y el remitente del correo de acceso. Habilita el registro por correo y usa `{{ .Token }}` en la plantilla del código. Configura `ARKEZ_AUTH_URL` con la URL HTTPS del proyecto y `ARKEZ_AUTH_KEY` con su clave publicable.
3. En Stripe Sandbox, crea dos precios de pago único en USD. Configura los identificadores `price_…` como `ARKEZ_STRIPE_GUIDE_TEST_PRICE` (USD 5) y `ARKEZ_STRIPE_WORKSHOP_TEST_PRICE` (USD 10). Guarda `ARKEZ_STRIPE_TEST_KEY` como secreto de ejecución en Pages. El servidor crea la sesión de Stripe Checkout con facturación habilitada y con el correo verificado de la cuenta como correo del cliente de Stripe.
4. Registra el webhook HTTPS `/api/research/pago` en Stripe Sandbox para `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Guarda el secreto como `ARKEZ_STRIPE_TEST_WEBHOOK_SECRET`.
5. Verifica un dominio de envío en Resend y configura `ARKEZ_DELIVERY_FROM` con el remitente autorizado y `ARKEZ_RESEND_KEY` como secreto. La entrega adjunta los archivos del plan al correo verificado de la cuenta e incluye el enlace a la factura de Stripe. El cuadro de pagos de **Mi cuenta** muestra el estado y permite abrir la factura. En staging el correo y la factura indican que el pedido es de prueba.
6. Completa un pedido de prueba con un correo autorizado para las pruebas. Verifica el importe, el crédito, el estado de entrega, el enlace a la factura y los adjuntos. Reenvía el evento desde Stripe Sandbox para confirmar que no se duplica el correo ni el crédito.

| Plan | Adjuntos |
| --- | --- |
| Guía de comparación (USD 5) | Antes de invertir (PDF) |
| Taller autoguiado (USD 10) | Cómo leer un movimiento de mercado (PDF) y Laboratorio financiero (XLSX) |

Cada pedido incluye la guía común **Bienvenida a Research** (PDF) para entrar a Mi cuenta, encontrar los materiales y usar la consulta adicional. El correo incluye también un enlace directo a Mi cuenta. Stripe regresa a esa página, que muestra el estado confirmado por el servidor.

El catálogo de adjuntos se define en `scripts/research-delivery.mjs`. Los informes o modelos de consultoría se cotizan y preparan según el encargo. Para ofrecerlos como productos de entrega automática, cada uno requiere un precio de Stripe y sus archivos en el catálogo. La factura estándar de Stripe en modo de prueba no tiene validez fiscal. Antes de activar cobros reales en Colombia, el responsable de facturación debe confirmar si corresponde un flujo de facturación electrónica ante la DIAN.

Las entregas pendientes se reintentan a partir del webhook. Si un correo queda en estado incierto durante más de 23 horas después del primer intento, revisa la sesión y el estado en Resend antes de reenviar manualmente.
