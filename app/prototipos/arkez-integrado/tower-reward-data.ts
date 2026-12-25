// Lo que comparten «Mi cuenta» y la torre para el premio de adultos. Vive solo en este navegador.
export const rewardKeys = { pass: "arkez-torre-pase", result: "arkez-torre-logro" };
/** Debe coincidir con towerReward en scripts/research-credits.mjs; una prueba lo comprueba. */
export const rewardStars = 30, rewardCredits = 5;
export function readReward(): { pass: string; stars: number | null } {
  try {
    const pass = localStorage.getItem(rewardKeys.pass) ?? "", stars = localStorage.getItem(rewardKeys.result);
    return { pass, stars: pass && stars !== null && /^\d{1,2}$/.test(stars) ? Number(stars) : null };
  } catch { return { pass: "", stars: null }; }
}
