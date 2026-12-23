"use client";

import { useCallback, useEffect, useState } from "react";
import { base } from "./routes";
import "./admin.css";

type Row = Record<string, string | number | null>;
type Summary = {
  generatedAt: number;
  totals: Record<"accounts" | "leads" | "consent" | "guides" | "payments" | "revenue30" | "subscribers" | "consults" | "stories" | "isaPeople" | "isaTokens" | "pendingOrders", number>;
  plans: Record<string, number>;
  days: string[];
  series: { leads: number[]; payments: number[]; consults: number[] };
  topStories: { ticker: string; n: number }[];
  consults: Row[];
  payments: Row[];
  orders?: { id: string; email: string; item: string; credits: number; details: string; status: "pending" | "delivered" | "refunded"; created_at: number }[];
  creditsSpent30?: { item: string; n: number; credits: number }[];
  radar?: { asOf: string; freeAsOf: string; expected: string; updatedAt: number | null; lastAttempt: number | null; lastError: string | null } | null;
};
type State = { status: "loading" } | { status: "denied" } | { status: "error" } | { status: "ok"; data: Summary };

const planNames: Record<string, string> = { guia: "Guía", taller: "Taller", basico: "Básico", plus: "Plus" };
const seriesStyle = [
  { key: "leads", label: "Registros", color: "#1f6f6b" },
  { key: "payments", label: "Pagos", color: "#c98a16" },
  { key: "consults", label: "Consultas", color: "#8a2432" },
] as const;
const date = (ms: unknown) => typeof ms === "number" ? new Date(ms).toLocaleDateString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const number = (value: number) => value.toLocaleString("es");

export function AdminPage() {
  const [state, setState] = useState<State>({ status: "loading" });
  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      const response = await fetch("/api/admin", { credentials: "same-origin", cache: "no-store" });
      if (response.status === 404 || response.status === 401) return setState({ status: "denied" });
      if (!response.ok) return setState({ status: "error" });
      setState({ status: "ok", data: await response.json() });
    } catch { setState({ status: "error" }); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return <main className="adm" data-arkez-localized>
    <header className="adm-head container-shell">
      <div>
        <p className="adm-kicker">Arkez · Panel del dueño</p>
        <h1>Cómo va el negocio</h1>
      </div>
      {state.status === "ok" && <div className="adm-tools">
        <span>Actualizado {date(state.data.generatedAt)}</span>
        <button type="button" onClick={load}>Actualizar</button>
      </div>}
    </header>

    {state.status === "loading" && <p className="container-shell adm-note" aria-busy="true">Cargando cifras…</p>}
    {state.status === "error" && <div className="container-shell"><div className="adm-empty"><p>No se pudieron cargar las cifras. Revisa que la base D1 esté conectada.</p><button type="button" onClick={load}>Reintentar</button></div></div>}
    {state.status === "denied" && <div className="container-shell"><div className="adm-empty">
      <h2>Acceso restringido</h2>
      <p>Entra con la cuenta de Google del administrador. Si ya entraste y sigues viendo esto, tu correo no está en la lista de administradores.</p>
      <a className="adm-button" href={"/api/research/cuenta/google?consent=0&volver=" + encodeURIComponent(base + "/admin/")}>Entrar con Google</a>
    </div></div>}
    {state.status === "ok" && <Dashboard data={state.data} />}
    {state.status === "ok" && <Orders data={state.data} reload={load} />}
    {state.status === "ok" && <RadarState data={state.data} reload={load} />}
  </main>;
}

function Dashboard({ data }: { data: Summary }) {
  const t = data.totals;
  const kpis = [
    { label: "Cuentas", value: number(t.accounts), note: "con Google, todo el tiempo" },
    { label: "Suscriptores", value: number(t.subscribers), note: "Básico o Plus, alguna vez" },
    { label: "Ingresos 30 días", value: "USD " + number(t.revenue30), note: "precio de lista, modo prueba" },
    { label: "Aceptan novedades", value: number(t.consent), note: `de ${number(t.leads)} registros` },
    { label: "Consultas", value: number(t.consults), note: "formulario de asesoría" },
    { label: "ISA hoy", value: number(t.isaPeople), note: `${number(t.isaTokens)} tokens` },
  ];
  const totals30 = seriesStyle.map((s) => data.series[s.key].reduce((a, b) => a + b, 0));
  return <>
    <section className="container-shell adm-kpis" aria-label="Indicadores">
      {kpis.map((kpi) => <div key={kpi.label} className="adm-kpi"><span>{kpi.label}</span><strong>{kpi.value}</strong><small>{kpi.note}</small></div>)}
    </section>

    <section className="container-shell adm-grid">
      <div className="adm-card adm-chart-card">
        <div className="adm-card-head"><h2>Últimos 30 días</h2>
          <ul className="adm-legend">{seriesStyle.map((s, i) => <li key={s.key}><i style={{ background: s.color }} />{s.label} <b>{totals30[i]}</b></li>)}</ul>
        </div>
        <Chart data={data} />
      </div>
      <div className="adm-card">
        <h2>Pagos por plan</h2>
        {Object.keys(data.plans).length ? <ul className="adm-bars">{Object.entries(data.plans).sort((a, b) => b[1] - a[1]).map(([plan, n]) => {
          const max = Math.max(...Object.values(data.plans));
          return <li key={plan}><span>{planNames[plan] ?? plan}</span><b style={{ width: Math.max(6, n / max * 100) + "%" }} /><em>{n}</em></li>;
        })}</ul> : <p className="adm-note">Aún no hay pagos.</p>}
        <h2 className="adm-sub">Empresas más pedidas</h2>
        {data.topStories.length ? <ol className="adm-top">{data.topStories.map((s) => <li key={s.ticker}><span>{s.ticker}</span><em>{s.n}</em></li>)}</ol>
          : <p className="adm-note">Aún nadie ha abierto una Visual Story.</p>}
      </div>
    </section>

    <section className="container-shell adm-card">
      <div className="adm-card-head"><h2>Descargar datos</h2><p className="adm-note">CSV para Excel o Google Sheets. Contiene correos: guárdalo en un lugar privado.</p></div>
      <div className="adm-downloads">
        <a className="adm-button" href="/api/admin?csv=leads" download>Registros y consentimiento</a>
        <a className="adm-button" href="/api/admin?csv=pagos" download>Pagos</a>
        <a className="adm-button" href="/api/admin?csv=consultas" download>Consultas</a>
      </div>
    </section>

    <section className="container-shell adm-grid adm-grid-even">
      <Table title="Últimas consultas" empty="Sin consultas todavía." rows={data.consults}
        columns={[["Fecha", (r) => date(r.created_at)], ["Nombre", (r) => r.name], ["Correo", (r) => r.email], ["Tipo", (r) => r.project_type], ["Presupuesto", (r) => r.budget], ["Mensaje", (r) => r.description]]} />
      <Table title="Últimos pagos" empty="Sin pagos todavía." rows={data.payments}
        columns={[["Fecha", (r) => date(r.created_at)], ["Plan", (r) => planNames[String(r.plan)] ?? r.plan], ["Correo", (r) => r.email || "—"]]} />
    </section>

    <section className="container-shell adm-card adm-traffic">
      <h2>Tráfico y visitas</h2>
      <p>Las visitas, páginas más vistas, países y dispositivos se ven en <strong>Cloudflare → Analytics &amp; Logs → Web Analytics</strong>. Es gratis, no usa cookies y no hay que programar nada: solo activarlo para el dominio.</p>
    </section>
  </>;
}

function Chart({ data }: { data: Summary }) {
  const width = 720, height = 220, pad = { l: 28, r: 8, t: 10, b: 24 };
  const stacks = data.days.map((_, i) => seriesStyle.map((s) => data.series[s.key][i]));
  const max = Math.max(4, ...stacks.map((values) => values.reduce((a, b) => a + b, 0)));
  const step = (width - pad.l - pad.r) / data.days.length;
  const y = (value: number) => height - pad.b - value / max * (height - pad.t - pad.b);
  const ticks = [0, Math.round(max / 2), max];
  return <div className="adm-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Registros, pagos y consultas por día en los últimos 30 días">
    {ticks.map((tick) => <g key={tick}><line x1={pad.l} x2={width - pad.r} y1={y(tick)} y2={y(tick)} className="adm-gridline" /><text x={pad.l - 6} y={y(tick) + 4} textAnchor="end">{tick}</text></g>)}
    {stacks.map((values, i) => {
      let acc = 0;
      return <g key={i}>{values.map((value, k) => {
        if (!value) return null;
        const top = y(acc + value), bottom = y(acc);
        acc += value;
        return <rect key={k} x={pad.l + i * step + 1.5} width={step - 3} y={top} height={bottom - top} fill={seriesStyle[k].color} rx={1.5}>
          <title>{`${data.days[i]} · ${seriesStyle[k].label}: ${value}`}</title></rect>;
      })}</g>;
    })}
    {data.days.map((day, i) => (i % 7 === 0 && i < data.days.length - 4) || i === data.days.length - 1 ? <text key={day} x={pad.l + i * step + step / 2} y={height - 6} textAnchor="middle">{day.slice(5).replace("-", "/")}</text> : null)}
  </svg></div>;
}

function Table({ title, empty, rows, columns }: { title: string; empty: string; rows: Row[]; columns: [string, (row: Row) => unknown][] }) {
  return <div className="adm-card">
    <h2>{title}</h2>
    {rows.length ? <div className="adm-table"><table>
      <thead><tr>{columns.map(([label]) => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{columns.map(([label, cell]) => <td key={label}>{String(cell(row) ?? "")}</td>)}</tr>)}</tbody>
    </table></div> : <p className="adm-note">{empty}</p>}
  </div>;
}

const itemLabels: Record<string, string> = { isa: "Isa", backtest: "Backtest", story: "Visual Story", unboxing: "Unboxing", alerta: "Alerta Radar",
  plataforma: "Plataforma a medida", dd: "Due diligence", revision: "Revisión DD", sesion: "Sesión en vivo", guia: "Guía Premium" };
const orderStatus = { pending: "Pendiente", delivered: "Entregado", refunded: "Devuelto" };

function Orders({ data, reload }: { data: Summary; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState("");
  const [failed, setFailed] = useState(false);
  const orders = data.orders ?? [];
  async function close(id: string, status: "delivered" | "refunded") {
    if (status === "refunded" && !window.confirm("¿Devolver los créditos de este pedido?")) return;
    setBusy(id); setFailed(false);
    try {
      const response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "order", id, status }) });
      if (!response.ok) throw new Error();
      await reload();
    } catch { setFailed(true); } finally { setBusy(""); }
  }
  return <section className="container-shell adm-grid adm-grid-even">
    <div className="adm-card">
      <div className="adm-card-head"><h2>Pedidos con créditos</h2><p className="adm-note">Entrégalos por correo y márcalos. Si no puedes, devuelve los créditos.</p></div>
      {failed && <p role="alert">No se pudo actualizar el pedido. Intenta de nuevo.</p>}
      {orders.length ? <div className="adm-table"><table><thead><tr><th>Fecha</th><th>Correo</th><th>Pedido</th><th>Detalle</th><th>Créditos</th><th>Estado</th></tr></thead>
        <tbody>{orders.map((order) => <tr key={order.id}>
          <td>{date(order.created_at)}</td><td>{order.email}</td><td>{itemLabels[order.item] ?? order.item}</td><td>{order.details}</td><td>{order.credits}</td>
          <td>{order.status === "pending" ? <span className="adm-order-actions">
            <button type="button" disabled={busy === order.id} onClick={() => void close(order.id, "delivered")}>Entregado</button>
            <button type="button" disabled={busy === order.id} onClick={() => void close(order.id, "refunded")}>Devolver</button>
          </span> : orderStatus[order.status]}</td>
        </tr>)}</tbody></table></div> : <p className="adm-note">Sin pedidos todavía.</p>}
    </div>
    <div className="adm-card">
      <div className="adm-card-head"><h2>Créditos gastados (30 días)</h2></div>
      {data.creditsSpent30?.length ? <ul className="adm-top">{data.creditsSpent30.map((row) => <li key={row.item}><span>{itemLabels[row.item] ?? row.item} · {row.n}</span><em>{row.credits} cr.</em></li>)}</ul>
        : <p className="adm-note">Aún no hay gastos.</p>}
    </div>
  </section>;
}

function RadarState({ data, reload }: { data: Summary; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const radar = data.radar;
  if (!radar) return null;
  const late = radar.asOf < radar.expected;
  async function refresh() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "radar-refresh" }) });
      const body = await response.json().catch(() => ({}));
      setMessage(response.ok ? `Listo: datos al ${body.radar?.asOf ?? body.asOf}.` : `No se pudo descargar (${body.detail ?? response.status}).`);
      await reload();
    } catch { setMessage("No se pudo descargar. Intenta de nuevo."); } finally { setBusy(false); }
  }
  return <section className="container-shell adm-grid">
    <div className="adm-card">
      <div className="adm-card-head"><h2>Datos del Radar</h2><p className="adm-note">Se actualizan solos cada semana, el sábado, cuando alguien abre el Radar. El plan gratis ve la foto del cierre del mes anterior.</p></div>
      <ul className="adm-top">
        <li><span>Básico y Plus</span><em>{radar.asOf}{late ? " · atrasado" : " · al día"}</em></li>
        <li><span>Plan gratis</span><em>{radar.freeAsOf}</em></li>
        <li><span>Última descarga</span><em>{radar.updatedAt ? date(radar.updatedAt) : "Usando los datos publicados"}</em></li>
        {radar.lastError && <li><span>Último error</span><em>{radar.lastError}</em></li>}
      </ul>
      <p><button type="button" className="adm-order-actions" disabled={busy} onClick={() => void refresh()}>{busy ? "Descargando…" : "Actualizar ahora"}</button></p>
      {message && <p role="status" className="adm-note">{message}</p>}
    </div>
  </section>;
}
