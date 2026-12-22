"use client";

import { useMemo, useState } from "react";
import { useLanguage } from "./language";

const money = (v: number) => "USD " + Math.round(v).toLocaleString("es-CO");
const pct = (v: number, d = 1) => `${v.toFixed(d).replace(".", ",")} %`;

function Field({ id, label, value, onChange, step = 1, min = 0, max, suffix }: {
  id: string; label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; suffix?: string;
}) {
  return <label htmlFor={id}>{label}{suffix && <small> ({suffix})</small>}
    <input id={id} type="number" inputMode="decimal" step={step} min={min} max={max} value={value}
      onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n)) onChange(max === undefined ? Math.max(min, n) : Math.min(max, Math.max(min, n))); }} />
  </label>;
}

type Line = { values: number[]; color: string; width?: number; dash?: string };

function Chart({ lines, years, label, marker }: { lines: Line[]; years: number; label: string; marker?: { x: number; y: number } }) {
  const w = 640, h = 260, pad = { l: 64, r: 12, t: 12, b: 28 };
  const all = lines.flatMap((l) => l.values);
  const hi = Math.max(...all, 1) * 1.05;
  const x = (i: number, n: number) => pad.l + (i / Math.max(n - 1, 1)) * (w - pad.l - pad.r);
  const y = (v: number) => h - pad.b - (Math.max(v, 0) / hi) * (h - pad.t - pad.b);
  const ticks = [0, .25, .5, .75, 1].map((f) => hi * f);
  const step = years > 30 ? 10 : years > 8 ? 5 : 1;
  const { locale } = useLanguage();
  return <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="cx-chart">
    {ticks.map((t) => <g key={t}><line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity=".12" />
      <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="currentColor" opacity=".7">{t >= 1e6 ? (t / 1e6).toFixed(1).replace(".", ",") + " M" : Math.round(t / 1000) + " k"}</text></g>)}
    {Array.from({ length: Math.floor(years / step) + 1 }, (_, k) => k * step).map((yr) =>
      <text key={yr} x={x(yr, years + 1)} y={h - 8} textAnchor="middle" fontSize="11" fill="currentColor" opacity=".7">{yr === 0 ? (locale === "en" ? "Today" : "Hoy") : `${yr} ${locale === "en" ? "y" : "a"}`}</text>)}
    {lines.map((l, i) => <polyline key={i} fill="none" stroke={l.color} strokeWidth={l.width ?? 2.5} strokeDasharray={l.dash}
      points={l.values.map((v, k) => `${x(k, l.values.length)},${y(v)}`).join(" ")} />)}
    {marker && <g><circle cx={x(marker.x, years + 1)} cy={y(marker.y)} r="7" fill="#e3a83b" stroke="#16120f" strokeWidth="2" /></g>}
  </svg>;
}

/** Calculadora de retiro: todo en dinero de hoy (rentabilidad real), con aporte que sube con la inflación. */
export function RetirementCalculator() {
  const [age, setAge] = useState(35);
  const [retire, setRetire] = useState(62);
  const [spend, setSpend] = useState(3000);
  const [saved, setSaved] = useState(15000);
  const [monthly, setMonthly] = useState(500);
  const [ret, setRet] = useState(7);
  const [inf, setInf] = useState(3);
  const [rate, setRate] = useState(4);
  const r = useMemo(() => {
    const years = Math.max(retire - age, 1);
    const real = (1 + ret / 100) / (1 + inf / 100) - 1;
    const m = Math.pow(1 + real, 1 / 12) - 1;
    const goal = (spend * 12) / (rate / 100);
    const horizon = Math.max(years, 1) + 15;
    const path: number[] = [saved];
    let bal = saved, reach: number | null = saved >= goal ? 0 : null;
    for (let yr = 1; yr <= horizon; yr++) {
      for (let k = 0; k < 12; k++) bal = bal * (1 + m) + monthly;
      path.push(bal);
      if (reach === null && bal >= goal) reach = yr;
    }
    const atRetire = path[years];
    const n = years * 12;
    const need = m === 0 ? (goal - saved) / n : (goal - saved * Math.pow(1 + m, n)) * m / (Math.pow(1 + m, n) - 1);
    return { years, goal, path: path.slice(0, years + 1), atRetire, need: Math.max(need, 0), reach, covered: atRetire / goal, income: atRetire * rate / 100 / 12, real };
  }, [age, retire, spend, saved, monthly, ret, inf, rate]);
  const ok = r.atRetire >= r.goal;
  return <div className="rx-lab cx">
    <form className="rx-form cx-form" onSubmit={(e) => e.preventDefault()}>
      <Field id="cx-age" label="Tu edad" value={age} onChange={setAge} min={18} max={80} />
      <Field id="cx-retire" label="Edad de retiro" value={retire} onChange={setRetire} min={age + 1} max={90} />
      <Field id="cx-spend" label="Gasto mensual en el retiro" suffix="USD de hoy" value={spend} onChange={setSpend} step={100} />
      <Field id="cx-saved" label="Ya tienes invertido" suffix="USD" value={saved} onChange={setSaved} step={1000} />
      <Field id="cx-monthly" label="Aporte mensual" suffix="USD" value={monthly} onChange={setMonthly} step={50} />
      <Field id="cx-ret" label="Rentabilidad anual supuesta" suffix="%" value={ret} onChange={setRet} step={.5} max={15} />
      <Field id="cx-inf" label="Inflación anual" suffix="%" value={inf} onChange={setInf} step={.5} max={15} />
      <label htmlFor="cx-rate">Tasa de retiro
        <select id="cx-rate" value={rate} onChange={(e) => setRate(Number(e.target.value))}>
          {[3, 3.5, 4, 5].map((v) => <option key={v} value={v}>{pct(v)} anual{v === 4 ? " (regla del 4 %)" : ""}</option>)}
        </select></label>
    </form>
    <div className="rx-result" data-won={ok || undefined}>
      <div className="rx-verdict"><span>{ok ? "Llegas" : "Te falta"}</span><strong>{Math.min(Math.round(r.covered * 100), 999)} %</strong>
        <em>de la meta a los {retire} años{r.reach !== null ? ` · la alcanzas a los ${age + r.reach}` : ""}</em></div>
      <dl className="rx-stats">
        <div><dt>Meta (dinero de hoy)</dt><dd>{money(r.goal)}</dd></div>
        <div><dt>Tendrás a los {retire}</dt><dd>{money(r.atRetire)}</dd></div>
        <div><dt>Ingreso que sostiene</dt><dd>{money(r.income)}/mes</dd></div>
        <div><dt>Aporte que cumple la meta</dt><dd>{money(r.need)}/mes</dd></div>
        <div><dt>Rentabilidad real</dt><dd>{pct(r.real * 100)}</dd></div>
        <div><dt>Años de aporte</dt><dd>{r.years}</dd></div>
      </dl>
    </div>
    <figure className="rx-equity">
      <Chart years={r.years} label="Crecimiento del capital frente a la meta de retiro" lines={[
        { values: r.path.map(() => r.goal), color: "#e3a83b", dash: "7 5", width: 2.5 },
        { values: r.path, color: ok ? "#1f6f78" : "#7a2333" },
      ]} marker={r.reach !== null && r.reach <= r.years ? { x: r.reach, y: r.path[r.reach] } : undefined} />
      <figcaption><span className="rx-key" />Tu capital, en dólares de hoy <span className="rx-key cx-key-goal" />Meta: gasto anual ÷ tasa de retiro
        {r.reach !== null && r.reach <= r.years && <> <span className="cx-dot" />Cruce con la meta</>}</figcaption>
    </figure>
    <p className="rx-desc">Todo está en dinero de hoy: tu aporte sube cada año con la inflación y la rentabilidad se descuenta por inflación. La tasa del 4 % viene del estudio de William Bengen (1994) sobre carteras balanceadas de EE. UU. en 30 años; es una referencia histórica, no una garantía. Si cuentas con Seguro Social u otra pensión, réstala del gasto mensual.</p>
  </div>;
}

/** Cuánto se lleva la comisión anual en el largo plazo. */
export function FeeCalculator() {
  const [start, setStart] = useState(10000);
  const [monthly, setMonthly] = useState(300);
  const [years, setYears] = useState(30);
  const [gross, setGross] = useState(7);
  const [low, setLow] = useState(.03);
  const [high, setHigh] = useState(1.5);
  const r = useMemo(() => {
    const run = (fee: number) => {
      const m = Math.pow(1 + (gross - fee) / 100, 1 / 12) - 1;
      const path = [start]; let bal = start;
      for (let yr = 1; yr <= years; yr++) { for (let k = 0; k < 12; k++) bal = bal * (1 + m) + monthly; path.push(bal); }
      return path;
    };
    const a = run(low), b = run(high), z = run(0);
    const end = (p: number[]) => p[p.length - 1];
    return { a, b, diff: end(a) - end(b), share: (end(z) - end(b)) / end(z), put: start + monthly * 12 * years, endA: end(a), endB: end(b) };
  }, [start, monthly, years, gross, low, high]);
  return <div className="rx-lab cx">
    <form className="rx-form cx-form" onSubmit={(e) => e.preventDefault()}>
      <Field id="fx-start" label="Inversión inicial" suffix="USD" value={start} onChange={setStart} step={1000} />
      <Field id="fx-monthly" label="Aporte mensual" suffix="USD" value={monthly} onChange={setMonthly} step={50} />
      <Field id="fx-years" label="Años" value={years} onChange={setYears} min={1} max={50} />
      <Field id="fx-gross" label="Rentabilidad antes de costos" suffix="%" value={gross} onChange={setGross} step={.5} max={15} />
      <Field id="fx-low" label="Costo anual opción barata" suffix="%" value={low} onChange={setLow} step={.01} max={5} />
      <Field id="fx-high" label="Costo anual opción cara" suffix="%" value={high} onChange={setHigh} step={.1} max={5} />
    </form>
    <div className="rx-result">
      <div className="rx-verdict"><span>La comisión te cuesta</span><strong>{money(r.diff)}</strong>
        <em>en {years} años · {Math.round(r.share * 100)} % de lo que habrías tenido sin costos</em></div>
      <dl className="rx-stats">
        <div><dt>Aportaste</dt><dd>{money(r.put)}</dd></div>
        <div><dt>Con {pct(low, 2)} anual</dt><dd>{money(r.endA)}</dd></div>
        <div><dt>Con {pct(high, 2)} anual</dt><dd>{money(r.endB)}</dd></div>
      </dl>
    </div>
    <figure className="rx-equity">
      <Chart years={years} label="Capital con costo bajo frente a costo alto" lines={[
        { values: r.a, color: "#1f6f78" }, { values: r.b, color: "#7a2333" },
      ]} />
      <figcaption><span className="rx-key" />Costo {pct(low, 2)} <span className="rx-key cx-key-high" />Costo {pct(high, 2)}</figcaption>
    </figure>
    <p className="rx-desc">Un ETF indexado amplio suele cobrar entre 0,03 % y 0,20 % al año; muchos fondos activos y asesores, entre 1 % y 2 %. La comisión se cobra cada año sobre todo el saldo, por eso la brecha crece con el tiempo. Busca el dato como «expense ratio» o «TER» en la ficha del fondo.</p>
  </div>;
}

type Debt = { name: string; balance: number; rate: number; min: number };

/** Bola de nieve (saldo más pequeño primero) frente a avalancha (tasa más alta primero), con el mismo dinero al mes. */
function payoff(debts: Debt[], budget: number, order: "snowball" | "avalanche") {
  const ds = debts.filter((d) => d.balance > 0).map((d) => ({ ...d }));
  const path = [ds.reduce((a, d) => a + d.balance, 0)];
  const done: string[] = [];
  let interest = 0, month = 0;
  while (ds.some((d) => d.balance > 0.005) && month < 600) {
    month++;
    for (const d of ds) if (d.balance > 0) { const i = d.balance * d.rate / 100 / 12; d.balance += i; interest += i; }
    let left = budget;
    for (const d of ds) if (d.balance > 0) { const p = Math.min(d.min, d.balance, left); d.balance -= p; left -= p; }
    const open = ds.filter((d) => d.balance > 0.005).sort((a, b) => order === "snowball" ? a.balance - b.balance : b.rate - a.rate);
    for (const d of open) { if (left <= 0) break; const p = Math.min(d.balance, left); d.balance -= p; left -= p; }
    for (const d of ds) if (d.balance <= 0.005 && !done.includes(d.name)) { d.balance = 0; done.push(d.name); }
    path.push(ds.reduce((a, d) => a + d.balance, 0));
  }
  return { months: month, interest, path, done, stuck: month >= 600 };
}

export function DebtCalculator() {
  const [debts, setDebts] = useState<Debt[]>([
    { name: "Tarjeta A", balance: 4500, rate: 27, min: 135 },
    { name: "Tarjeta B", balance: 800, rate: 18, min: 30 },
    { name: "Préstamo del carro", balance: 9000, rate: 7, min: 220 },
  ]);
  const minSum = debts.reduce((a, d) => a + (d.balance > 0 ? d.min : 0), 0);
  const [budget, setBudget] = useState(600);
  const pay = Math.max(budget, minSum);
  const r = useMemo(() => ({ s: payoff(debts, pay, "snowball"), a: payoff(debts, pay, "avalanche") }), [debts, pay]);
  const set = (i: number, k: keyof Debt, v: number) => setDebts((d) => d.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const months = Math.max(r.s.months, r.a.months, 1);
  const years = months / 12;
  const monthly = (p: number[]) => Array.from({ length: months + 1 }, (_, m) => p[Math.min(m, p.length - 1)] ?? 0);
  const saved = r.s.interest - r.a.interest;
  const { locale } = useLanguage();
  const fmtMonths = (m: number) => m >= 600 ? (locale === "en" ? "over 50 years" : "más de 50 años") : `${Math.floor(m / 12)} ${locale === "en" ? "y" : "a"} ${m % 12} m`;
  return <div className="rx-lab cx">
    <form className="rx-form cx-form cx-debts" onSubmit={(e) => e.preventDefault()}>
      {debts.map((d, i) => <fieldset key={d.name}><legend>{d.name}</legend>
        <Field id={`dx-b${i}`} label="Saldo" suffix="USD" value={d.balance} onChange={(v) => set(i, "balance", v)} step={100} />
        <Field id={`dx-r${i}`} label="Tasa anual" suffix="%" value={d.rate} onChange={(v) => set(i, "rate", v)} step={.5} max={60} />
        <Field id={`dx-m${i}`} label="Pago mínimo" suffix="USD" value={d.min} onChange={(v) => set(i, "min", v)} step={5} />
      </fieldset>)}
      <Field id="dx-budget" label="Puedes pagar en total cada mes" suffix="USD" value={budget} onChange={setBudget} step={25} />
      {budget < minSum && <p className="cx-limit">El total no cubre los mínimos ({money(minSum)}); se calcula con los mínimos.</p>}
    </form>
    <div className="rx-result">
      <div className="rx-verdict"><span>{saved > 1 ? "La avalancha te ahorra" : "Diferencia en intereses"}</span><strong>{money(Math.abs(saved))}</strong>
        <em>en intereses · bola de nieve {fmtMonths(r.s.months)}, avalancha {fmtMonths(r.a.months)}</em></div>
      <dl className="rx-stats">
        <div><dt>Bola de nieve · intereses</dt><dd>{money(r.s.interest)}</dd></div>
        <div><dt>Avalancha · intereses</dt><dd>{money(r.a.interest)}</dd></div>
        <div><dt>Primera deuda saldada (bola de nieve)</dt><dd>{r.s.done[0] ?? "—"}</dd></div>
        <div><dt>Primera deuda saldada (avalancha)</dt><dd>{r.a.done[0] ?? "—"}</dd></div>
      </dl>
    </div>
    <figure className="rx-equity">
      <Chart years={years} label="Saldo total de deudas con cada método" lines={[
        { values: monthly(r.s.path), color: "#e3a83b", width: 3, dash: "7 5" }, { values: monthly(r.a.path), color: "#1f6f78" },
      ]} />
      <figcaption><span className="rx-key cx-key-goal" />Bola de nieve: saldo más pequeño primero <span className="rx-key" />Avalancha: tasa más alta primero</figcaption>
    </figure>
    <p className="rx-desc">Los dos métodos pagan el mínimo de todas las deudas y ponen el dinero que sobra en una sola. La avalancha casi siempre paga menos intereses; la bola de nieve da la primera victoria antes, y eso ayuda a no abandonar. El mejor método es el que vas a sostener. Cálculo con interés mensual simple sobre el saldo; tu banco puede calcularlo distinto.</p>
  </div>;
}
