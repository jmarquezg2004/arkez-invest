Trabajas en el repo `/home/user/arkez-invest` (Arkez Invest, sitio educativo de inversiones). Responde siempre en español, breve y concreto, con pensamiento crítico; no me des la razón por darla.

## Objetivo
Rediseñar el juego familiar «La Ciudad del Ahorro» como **«La Torre del Ahorro»**: un juego original donde subes un edificio piso por piso. Cada piso es una fase que se pasa cumpliendo objetivos o logros. Entre piso y piso subes en una **montaña rusa** que trepa por la fachada. Los personajes son **muñecos de bloques** estilo voxel (inspiración visual tipo Roblox, pero 100 % propios).

Al terminar, el juego le dice al jugador, según las metas que eligió y los logros que consiguió, **cómo hacerlo posible en la vida real**: qué tipo de producto existe y qué trámites pide en su país. Por ejemplo:
- cuenta de ahorros para menores;
- cuenta remunerada;
- fondo de inversión;
- fondo de pensiones voluntario;
- fiducia o trust;
- cuenta de custodia (por ejemplo UTMA/UGMA en EE. UU.);
- seguro educativo;
- broker.

Cierra con dos caminos:
- **«Hazlo por tu cuenta»:** la ruta general y el enlace al regulador para verificar entidades.
- **«Pídeselo a Arkez Invest»:** una ruta personalizada pagada con créditos.

Siempre se muestra como ruta educativa, **nunca como asesoría**.

## Lo que ya existe (léelo antes de proponer)
- Juego actual: `app/prototipos/arkez-integrado/family-game.tsx`, `family-game-data.ts`, `family-game.css` y `family-page.tsx`, en la ruta `/familia/` (constante `familyRoute` en `routes.ts`). Es un tablero de 20 casillas, para 2 a 4 jugadores, en modo niños o adolescentes, con negocios (limonada, huerta, lavado de carros, panadería). La partida vive solo en el navegador.
- Edificio de la portada con ascensor por pisos (Sótano, Piso 1, Piso 2, Azotea): `app/prototipos/arkez-nexacore/hero-tour.tsx`. Úsalo **solo como inspiración visual; no lo modifiques**, porque lo usa la portada.
- Traducción al inglés: `english.ts` busca el texto exacto en español en `english-pages.json`, `english-tools.json` y similares. Todo texto nuevo en español necesita su traducción; los nombres propios llevan `translate="no"`. Antes de entregar, revisa en el navegador que la página en inglés no deje textos en español.
- Estilo visual: Visual Stories con la mascota Isa (ilustración editorial cálida). Mantenlo.

## Reglas que no se negocian
1. **Rama propia:** crea `trabajo/juego-torre` a partir de `origin/trabajo/arkez-pulido` y empuja solo a esa rama. Nunca a main ni a producción, no toques DNS ni Cloudflare Production y no abras PR salvo que yo lo pida. Otro chat trabaja en paralelo en `trabajo/arkez-pulido`: **toca solo los archivos del juego**, su página, su CSS, su archivo de datos nuevo y las entradas de traducción. Si necesitas tocar algo compartido (menú, `routes.ts`, `shell.tsx`, pruebas existentes), **pregúntame primero**.
2. **Primero consulta:** antes de construir, entrégame la propuesta de diseño (pisos, logros, metas, mecánica de la montaña rusa, pantalla final y tecnología) y espera mi aprobación. Las ideas nuevas se proponen; los errores que yo reporte se corrigen directo.
3. **Juego original:** nada de nombres, personajes, arte, música ni niveles de Roblox, RollerCoaster Tycoon, Monopoly ni ningún juego existente. Solo la idea general (bloques, montaña rusa, edificio).
4. **Niños (COPPA y GDPR-K):** sin cuentas para niños, sin pedir nombre real, correo, edad exacta ni ubicación, sin cookies ni analítica dentro del juego, y nada se guarda fuera del navegador. El país para la ruta final se elige de una lista, no se detecta. La pantalla final de trámites va dirigida al adulto («Para mamá, papá o tutor»), y el botón de créditos lleva a la página de planes y nunca cobra dentro del juego.
5. **Legal:** educativo, sin recomendar productos, entidades ni montos. No nombres bancos ni brokers como recomendación. Muestra **tipos de producto** y el **regulador oficial** con el enlace a su registro de entidades autorizadas, para que el adulto verifique. Aviso visible: «Esto es una ruta general educativa, no asesoría financiera, legal ni tributaria. Requisitos sujetos a cambio: verifica con la entidad y el regulador».
6. **Datos verificados, nunca inventados:** cada trámite, documento o requisito por país lleva la fuente oficial (URL del regulador, la ley o la entidad pública) y la fecha de consulta. Si no lo encuentras en una fuente oficial, escribe «verificar con el regulador» en lugar de suponer. Guarda los datos en un archivo aparte (por ejemplo `family-routes-data.ts`) con la estructura `{ país, regulador(es) con enlace, productos: [{ tipo, quién lo puede abrir, edad mínima o requisito de tutor, documentos típicos, fuente, fecha }] }`.
7. **Créditos:** 1 crédito = USD 0,10. Plan Gratis: 20 créditos al mes. Básico: USD 20 por 200 créditos. Plus: USD 49 por 600 créditos. **Pregúntame cuántos créditos cuesta la «ruta personalizada» antes de ponerlo.** El sistema descuenta los créditos solo; el juego no maneja dinero real.
8. **Secretos:** nunca pidas ni pegues claves en el chat, el repo ni el bundle. Las claves van solo en el panel de Cloudflare, y las pego yo.

## Cobertura de países (por oleadas, cada una con mi visto bueno)
- **Oleada 1:** Colombia, México, Perú, Chile, Argentina, Brasil, Estados Unidos, Canadá y España.
- **Oleada 2:** el resto de Latinoamérica (Guatemala, El Salvador, Honduras, Costa Rica, Panamá, Ecuador, Bolivia, Paraguay, Uruguay, Venezuela y República Dominicana).
- **Oleada 3:** Europa. Primero las reglas comunes de la UE (ESMA y registros nacionales); luego Portugal, Alemania, Francia, Italia, Países Bajos y Reino Unido.

Reguladores de punto de partida, que debes **confirmar uno por uno** en su sitio oficial: SFC (Colombia); CNBV y Condusef (México); SBS y SMV (Perú); CMF (Chile); BCRA y CNV (Argentina); BCB y CVM (Brasil); en EE. UU., FDIC/NCUA, SEC, FINRA BrokerCheck y los reguladores estatales de seguros; en Canadá, CIRO, CIPF, CDIC y los reguladores provinciales; Banco de España, CNMV y DGSFP (España); ESMA (UE).

## Tecnología
Next.js 16 con exportación estática, React 19, TypeScript y Tailwind 4. Hoy no hay librería 3D instalada. Propón una de dos opciones y explícame qué cambia en peso y rendimiento en celular:
- (a) 2,5D con SVG y CSS (liviano);
- (b) `three` / `@react-three/fiber` cargado solo en la página del juego.

No instales nada sin mi aprobación. El juego debe funcionar con dedo en celular, con teclado y con `prefers-reduced-motion` (la montaña rusa se vuelve un ascensor simple). Además debe aguantar varios jugadores en el mismo dispositivo, como ahora.

## Cómo probar y entregar
- Build y pruebas, con las variables en la misma línea de comando:
  `export ARKEZ_INDEXABLE=0 ARKEZ_LOCAL_PREVIEW=1 && npx next build && node scripts/pages-headers.mjs && npm test`
- Agrega pruebas para la lógica del juego (logros, desbloqueo de pisos, cálculo de la ruta final) y para que cada entrada de datos por país tenga fuente y fecha.
- Revísalo en el navegador con Playwright (`createRequire('/home/user/arkez-invest/')('playwright')`) en escritorio y en celular (390 px), en español y en inglés, y mira las capturas antes de darlo por bueno.
- Antes de cada commit, borra `AGENTS.md`, `scripts/__pycache__` y `releases/arkez-cloudflare-staging-*`. Termina cada mensaje de commit con estas dos líneas:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: <la URL de tu sesión>
  ```
- Después de empujar, verifica la vista previa de Cloudflare Pages de tu rama (la URL suele ser `https://trabajo-juego-torre.arkez-invest-staging.pages.dev`; confirma el encabezado `x-arkez-revision`).
- En cada reporte, marca cada punto como: implementado / probado localmente / verificado en homologación / verificado en producción. Nunca digas «listo para lanzar» sin verificarlo.

## Primer paso
Lee los archivos del juego actual y el `hero-tour.tsx` de la portada. Luego entrégame **solo la propuesta** en una tabla corta:
- pisos con su objetivo y logro;
- metas que elige el jugador;
- cómo se ve la montaña rusa entre pisos;
- qué muestra la pantalla final;
- tecnología recomendada, con su peso;
- plan por oleadas.

Espera mi aprobación antes de escribir código.
