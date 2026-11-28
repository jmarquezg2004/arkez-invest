# Cuentas y pagos de prueba de Arkez Research

La vista de staging abre **Mi cuenta** en `/prototipos/arkez-integrado/research/cuenta/`. Un correo verificado permite recuperar las historias consultadas y consultar el saldo desde distintos navegadores. Los ejemplos editoriales se pueden leer directamente. Para las demás historias, la primera consulta completada es gratuita por cuenta. Abrir otra vez el mismo símbolo conserva el saldo. Los fallos técnicos liberan la reserva.

## Configuración de staging

1. Crea una base D1 para staging, aplica `deployment/research/0001.sql` y enlázala al proyecto Pages como `RESEARCH_DB`.
2. Configura un proyecto Supabase Auth con proveedor de correo para pruebas. Habilita el registro por correo y usa el token de un solo uso (`{{ .Token }}`) en la plantilla que entrega el código. Configura `ARKEZ_AUTH_URL` con la URL HTTPS del proyecto Supabase y `ARKEZ_AUTH_KEY` con su clave publicable. La sesión dura como máximo una hora.
3. Crea dos Payment Links de **prueba**, cada uno con un pago único en USD y sin descuentos, impuestos o ajustes que alteren el total. Para la guía de USD 5, configura `ARKEZ_STRIPE_GUIDE_TEST_URL` (URL `https://buy.stripe.com/test_…`) y `ARKEZ_STRIPE_GUIDE_TEST_LINK` (identificador `plink_…`). Para el taller de USD 10, usa `ARKEZ_STRIPE_WORKSHOP_TEST_URL` y `ARKEZ_STRIPE_WORKSHOP_TEST_LINK`. Configura el regreso a **Mi cuenta** en ambos enlaces.
4. Registra en Stripe de prueba el webhook HTTPS `/api/research/pago` en staging con los eventos `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Guarda su secreto como `ARKEZ_STRIPE_TEST_WEBHOOK_SECRET`. Un pago válido acredita una consulta por sesión de Stripe. La vista de simulación carece de efectos en el saldo.

Por cada consulta nueva, D1 conserva la historia completada. Las lecturas posteriores pueden servirse desde la base incluso cuando Workers AI no tiene cuota. Los datos de tarjetas se introducen en Stripe.

Los dos importes existentes corresponden a pagos únicos de prueba. El paso a pagos reales o recurrentes requiere configurar precios, cancelaciones y el tratamiento de reembolsos.
