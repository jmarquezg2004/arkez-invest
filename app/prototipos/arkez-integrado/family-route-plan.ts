// Ruta escrita para una familia: se arma con las fuentes ya verificadas de family-routes-data.ts, sin inteligencia artificial y sin nombrar entidades ni montos.
import { audiences, countries, goalPlans, guide, routeFor, type Audience, type Country, type ProductKind, type Step } from "./family-routes-data.ts";
import type { Text } from "./family-tower-data.ts";

const T = (es: string, en: string): Text => ({ es, en });
/** Plazos que se pueden pedir, en meses. Debe coincidir con routeOrder en scripts/research-credits.mjs; una prueba lo comprueba. */
export const routeMonths = [3, 6, 12, 24, 36, 60, 120] as const;
export type RouteChoice = { country: string; goal: string; who: Audience; months: number };
export const routeCode = (c: RouteChoice) => [c.country, c.goal, c.who, c.months].join(".");
export function readRouteCode(code: string): RouteChoice | null {
  const [country, goal, who, time, extra] = code.split("."), months = Number(time);
  return extra === undefined && countries.some((c) => c.id === country) && Object.hasOwn(goalPlans, goal) && audiences.some((a) => a.id === who) && (routeMonths as readonly number[]).includes(months) ? { country, goal, who: who as Audience, months } : null;
}
export const monthsText = (n: number): Text => n < 24 ? T(`${n} meses`, `${n} months`) : T(`${n / 12} años`, `${n / 12} years`);
/** Mientras menos tiempo, menos riesgo: hasta un año solo opciones de riesgo bajo; hasta tres años, medio. */
export const riskFor = (months: number): 1 | 2 | 3 => months <= 12 ? 1 : months <= 36 ? 2 : 3;

export type Stop = { from: number; title: Text; tasks: Text[]; step?: Step };
export type RoutePlan = RouteChoice & { place: Country; steps: Step[]; left: ProductKind[]; stops: Stop[] };
/** Calendario por meses. Mes 1: verificar y abrir. Luego un paso a la vez, y al final revisar y retirar. */
export function routePlan(choice: RouteChoice): RoutePlan | null {
  const place = countries.find((c) => c.id === choice.country), top = riskFor(choice.months); if (!place) return null;
  const all = routeFor(choice.country, choice.goal, choice.who).steps, steps = all.filter((s) => guide[s.kind].risk <= top); if (!steps.length) return null;
  const left = all.filter((s) => guide[s.kind].risk > top).map((s) => s.kind), grown = choice.who === "adult";
  const papers = (s: Step) => s.docs ? T(`Reúne los documentos: ${s.docs.es}`, `Gather the documents: ${s.docs.en}`) : T("Pide a la entidad la lista de documentos y confírmala con el regulador.", "Ask the institution for the list of documents and confirm it with the regulator.");
  // Los pasos se reparten en los dos primeros tercios: el último queda para juntar y revisar.
  const span = Math.max(steps.length, Math.round(choice.months * 2 / 3)), stops: Stop[] = steps.map((s, i) => ({ from: i ? Math.max(i + 1, 1 + Math.round(i * span / steps.length)) : 1, title: s.name, step: s, tasks: [
    i ? T("Antes de seguir, comprueba que el paso anterior está cumplido. Si no, espera un mes más.", "Before moving on, check that the previous step is done. If not, wait another month.") : T(`Escriban la meta y la fecha: ${monthsText(choice.months).es} desde hoy.`, `Write down the goal and the date: ${monthsText(choice.months).en} from today.`),
    T("Busca la entidad en el registro oficial del regulador. Si no aparece, no sigas.", "Look the institution up in the regulator's official register. If it is not there, stop."),
    papers(s),
    T(`Pregunta por escrito: ${guide[s.kind].ask.es}`, `Ask in writing: ${guide[s.kind].ask.en}`),
  ] }));
  stops.push({ from: choice.months, title: T("Llegó la fecha", "The date is here"), tasks: [
    T("Pide el saldo final y los costos cobrados, por escrito.", "Ask for the final balance and the costs charged, in writing."),
    T("Usen el dinero para la meta y dejen el colchón quieto.", "Use the money for the goal and leave the cushion alone."),
    grown ? T("Decide la siguiente meta y repite la verificación: los requisitos cambian.", "Choose the next goal and check again: requirements change.") : T("Conversen qué funcionó y escojan juntos la siguiente meta.", "Talk about what worked and choose the next goal together."),
  ] });
  return { ...choice, place, steps, left, stops };
}
/** Cuenta simple, sin intereses ni promesas. Los números los pone la familia y no se guardan. */
export const perMonth = (goal: number, saved: number, months: number) => Math.max(0, Math.ceil((goal - saved) / months));
