// Tiempos del ascensor por dentro. Funciones puras: el dibujo vive en family-tower-launch.ts.
/** Cuánto sube, dónde se acaban las paredes de colores y cuánto ocupa cada parte del viaje. */
export const launch = { height: 46, walls: 32, half: 2.35, start: 0.09, top: 0.64, fall: 0.88, drop: 7 };
const clamp01 = (k: number) => Math.max(0, Math.min(1, k)), smooth = (k: number) => k * k * (3 - 2 * k);
/** Altura sobre la salida en cada momento (k de 0 a 1): toma impulso, sale disparado, flota arriba y baja con un rebote. */
export function climbAt(k: number): number {
  if (k < launch.start) return -0.4 * Math.sin((k / launch.start) * Math.PI / 2);
  if (k < launch.top) { const u = (k - launch.start) / (launch.top - launch.start); return -0.4 + (launch.height + 0.4) * smooth(u ** 1.25); }
  if (k < launch.fall) return launch.height + Math.sin(((k - launch.top) / (launch.fall - launch.top)) * Math.PI) * 0.5;
  const u = (k - launch.fall) / (1 - launch.fall); return launch.height - launch.drop * smooth(clamp01(u * 1.35)) + Math.sin(clamp01((u - 0.74) / 0.26) * Math.PI) * 0.35;
}
/** Dinero que muestra el contador: crece como el interés y termina justo antes de bajar. */
export const earnedAt = (k: number, pay: number) => Math.round(pay * clamp01((k - launch.start) / (launch.fall - launch.start)) ** 2);
/** Momentos en que se pasa bajo cada letrero, mientras hay paredes. */
export const signTimes = [0.25, 0.31, 0.36, 0.41, 0.45];
