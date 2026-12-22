import { ArrowUpRight, Landmark, PiggyBank, ShieldAlert } from "lucide-react";
import { Hero, Notice } from "./learn";
import { DebtCalculator, FeeCalculator, RetirementCalculator } from "./calculators-client";
import { learnHref } from "./routes";
import heroArt from "./mapa/seguros.webp";

const accounts = [
  { Icon: PiggyBank, name: "401(k) del empleador", when: "Si trabajas con nómina en EE. UU.",
    text: "Aportas antes de impuestos desde tu salario y muchas empresas añaden un «match». Si tu empresa iguala, por ejemplo, hasta el 4 %, aportar ese 4 % es el rendimiento más alto y seguro que vas a encontrar.",
    limit: "Límite 2026: USD 24.500 al año (más aporte extra desde los 50)." },
  { Icon: Landmark, name: "IRA tradicional", when: "Si tienes ingresos de trabajo en EE. UU.",
    text: "Cuenta individual que abres en un bróker. Puede deducir impuestos hoy y pagas al retirar. Sirve si no tienes 401(k) o como complemento.",
    limit: "Límite 2026: USD 7.500 al año entre todas tus IRA." },
  { Icon: PiggyBank, name: "Roth IRA", when: "Si tus ingresos están por debajo del tope del IRS",
    text: "Aportas dinero que ya pagó impuestos y, cumplidos los requisitos, retiras sin pagar impuestos sobre lo ganado. Útil si hoy pagas poco impuesto y esperas pagar más después.",
    limit: "Mismo límite que la IRA tradicional; el tope de ingresos cambia cada año." },
] as const;

const ucits = [
  ["Retención sobre dividendos", "30 % si compras un ETF de EE. UU. sin tratado que la reduzca", "15 % dentro del fondo irlandés; Irlanda no retiene al pagarte"],
  ["Impuesto de sucesiones de EE. UU.", "Puede aplicar a no residentes con más de USD 60.000 en activos de EE. UU.", "No aplica: el fondo está domiciliado en Irlanda"],
  ["Versión acumulativa", "Casi no existe: los ETF de EE. UU. reparten dividendos", "Existe (Acc): reinvierte dentro del fondo"],
  ["Dónde se compran", "Cualquier bróker de EE. UU.", "Brókers con acceso a Londres, Ámsterdam o Xetra"],
] as const;

export function CalculatorsPage() {
  return <main className="lx rx">
    <Hero kicker="Herramientas · Calculadoras" title={<>¿Cuánto necesitas para <em>vivir de tus inversiones</em>?</>} image={heroArt}
      lead="Tres calculadoras con tus propios números: cuánto capital sostiene el gasto que quieres en el retiro, cuánto te quitan las comisiones y en qué orden salir de las deudas.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#retiro">Calcular mi retiro</a><a className="lx-btn lx-btn-ghost" href="#comisiones">Ver el costo de las comisiones</a><a className="lx-btn lx-btn-ghost" href="#deudas">Salir de deudas</a></div>
    </Hero>

    <section className="lx-band" id="retiro"><div className="container-shell">
      <p className="lx-kicker">01 · Retiro</p>
      <h2>Tu número de retiro</h2>
      <p className="lx-sub">La meta es el gasto anual que quieres cubrir dividido entre la tasa de retiro. El punto amarillo marca el año en que tu capital la cruza.</p>
      <RetirementCalculator />
    </div></section>

    <section className="lx-band lx-band-paper2" id="comisiones"><div className="container-shell">
      <p className="lx-kicker">02 · Costos</p>
      <h2>Lo que una comisión de 1,5 % se lleva en 30 años</h2>
      <p className="lx-sub">Misma inversión, mismo mercado, solo cambia el costo anual. Es la variable que sí controlas.</p>
      <FeeCalculator />
    </div></section>

    <section className="lx-band" id="deudas"><div className="container-shell">
      <p className="lx-kicker">03 · Deudas</p>
      <h2>Bola de nieve o avalancha: en qué orden pagar tus deudas</h2>
      <p className="lx-sub">Antes de invertir, una tarjeta al 24 % es la «inversión» con mejor rendimiento garantizado: pagarla. Cambia los saldos y compara los dos métodos.</p>
      <DebtCalculator />
      <div className="lx-table-wrap"><table className="cx-table">
        <thead><tr><th scope="col"></th><th scope="col">Bola de nieve</th><th scope="col">Avalancha</th></tr></thead>
        <tbody>
          <tr><th scope="row">Qué pagas primero</th><td>La deuda con el saldo más pequeño</td><td>La deuda con la tasa más alta</td></tr>
          <tr><th scope="row">Ventaja</th><td>Victorias rápidas que mantienen la motivación</td><td>Menos intereses y, a menudo, menos meses</td></tr>
          <tr><th scope="row">Desventaja</th><td>Puedes pagar más intereses</td><td>La primera deuda puede tardar en desaparecer</td></tr>
          <tr><th scope="row">Encaja si</th><td>Te cuesta sostener hábitos y necesitas ver avances</td><td>Eres disciplinado y te motivan los números</td></tr>
        </tbody>
      </table></div>
    </div></section>

    <section className="lx-band lx-band-paper2" id="cuentas-retiro"><div className="container-shell">
      <p className="lx-kicker">04 · Si vives en EE. UU.</p>
      <h2>Las cuentas para el retiro van antes que la cuenta normal</h2>
      <p className="lx-sub">Dan ventajas de impuestos que una cuenta de corretaje normal no tiene. El orden habitual: el 401(k) hasta el «match», luego una IRA, luego más 401(k) y al final la cuenta normal.</p>
      <ul className="lx-explain cx-accounts">{accounts.map(({ Icon, name, when, text, limit }) => <li key={name}>
        <Icon size={24} aria-hidden="true" /><strong>{name}</strong><span className="lx-fine-inline">{when}</span><p>{text}</p><p className="cx-limit">{limit}</p>
      </li>)}</ul>
      <p className="lx-fine-inline">Retirar antes de los 59½ años suele tener multa del 10 % más impuestos. Los límites cambian cada año: confírmalos en IRS.gov. Arkez no da asesoría tributaria.</p>
    </div></section>

    <section className="lx-band" id="ucits"><div className="container-shell">
      <p className="lx-kicker">05 · Si vives en Latinoamérica</p>
      <h2>Mismo índice, distinto domicilio: ETF de EE. UU. o ETF irlandés (UCITS)</h2>
      <p className="lx-sub">Un ETF del S&amp;P 500 domiciliado en Irlanda replica el mismo índice que uno de EE. UU., pero para un no residente los impuestos cambian.</p>
      <div className="lx-table-wrap"><table className="cx-table">
        <thead><tr><th scope="col">Tema</th><th scope="col">ETF de EE. UU.</th><th scope="col">ETF UCITS (Irlanda)</th></tr></thead>
        <tbody>{ucits.map(([topic, us, ie]) => <tr key={topic}><th scope="row">{topic}</th><td>{us}</td><td>{ie}</td></tr>)}</tbody>
      </table></div>
      <p className="cx-warning"><ShieldAlert size={20} aria-hidden="true" /> <span><strong>Si vives en EE. UU., esto no aplica al revés:</strong> un residente fiscal de EE. UU. que compra ETF extranjeros (UCITS) cae en las reglas PFIC, con impuestos y formularios muy costosos. Para residentes, los ETF de EE. UU.</span></p>
      <p className="lx-fine-inline">Las reglas dependen de tu país de residencia y de sus tratados con EE. UU. Verifica con un contador de tu país antes de decidir.</p>
    </div></section>

    <section className="lx-band lx-band-maroon"><div className="container-shell lx-split">
      <div><h2>¿Quieres probar una estrategia con datos reales?</h2><p>El laboratorio del Radar compara reglas de compra y venta contra comprar y mantener, con 10 años de historia semanal.</p></div>
      <div className="lx-hero-actions"><a className="lx-btn" href={learnHref("radar#laboratorio")}>Abrir el laboratorio <ArrowUpRight size={16} aria-hidden="true" /></a></div>
    </div></section>
    <Notice />
  </main>;
}
