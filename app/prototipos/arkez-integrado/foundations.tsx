import { ArrowUpRight, Download } from "lucide-react";
import guide from "@/resources/investment-foundations.json";
import { base } from "./routes";
import { DailyResetExample } from "./foundations-example";
import "./foundations.css";

const pdf = "/recursos/archivos/bases-financieras-arkez.pdf";
const millions = new Intl.NumberFormat("es-CO");

export function InvestmentFoundations() {
  return <main className="arkez-foundations">
    <header className="arkez-foundations-hero">
      <div className="container-shell">
        <p className="eyebrow">Arkez Research · Guía gratuita</p>
        <h1>{guide.title}</h1>
        <p>{guide.intro}</p>
        <a className="ve-cta" href={pdf} download><Download size={18} aria-hidden="true" /> Descargar guía en PDF</a>
      </div>
    </header>
    <div className="container-shell arkez-foundations-layout">
      <nav className="arkez-foundations-index" aria-label="Temas de la guía">
        <h2>En esta guía</h2>
        <ol>{guide.chapters.map(({ id, title }) => <li key={id}><a href={"#" + id}>{title}</a></li>)}</ol>
      </nav>
      <article>
        {guide.chapters.map(({ id, title, intro, points, sources, example }, index) => <section key={id} id={id} aria-labelledby={id + "-title"}>
          <header className="arkez-lesson-title">
            <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <h2 id={id + "-title"}>{title}</h2>
          </header>
          <p className="arkez-lesson-intro">{intro}</p>
          <div className="arkez-lesson-body">
            <figure className="arkez-lesson-case">
              <figcaption>{example.title}</figcaption>
              <table>
                <thead><tr>{example.columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
                <tbody>{example.rows.map(([label, ...values]) => <tr key={label}>
                  <th scope="row">{label}</th>{values.map((value, position) => <td key={example.columns[position + 1]}>{value}</td>)}
                </tr>)}</tbody>
              </table>
              <p>{example.answer}</p>
            </figure>
            <dl className="arkez-foundations-points">{points.map(([label, detail]) => <div key={label}>
              <dt>{label}</dt><dd>{detail}</dd>
            </div>)}</dl>
          </div>
          {id === "valoracion" && <figure className="arkez-fund-figure">
            <figcaption><strong>{guide.valuationChart.title}</strong></figcaption>
            {guide.valuationChart.bars.map(({ label, value }) => <div className="arkez-value-bar" key={label}>
              <span>{label}</span>
              <div className="arkez-fund-scale" aria-hidden="true"><span style={{ width: value / 90 * 100 + "%" }} /></div>
              <strong>{value}</strong>
            </div>)}
          </figure>}
          {id === "etf" && <>
            <DailyResetExample />
            <figure className="arkez-fund-figure">
              <figcaption><strong>Dos ETF de gran tamaño que siguen el S&P 500</strong><br />Cifras publicadas el 27 de noviembre de 2026, en millones de USD.</figcaption>
              {guide.funds.map(([symbol, manager, assets, metric, href]) => <div className="arkez-fund-bar" key={symbol}>
                <a href={String(href)}>{symbol} · {manager}</a>
                <div className="arkez-fund-scale" aria-hidden="true"><span style={{ width: Number(assets) / 9000 + "%" }} /></div>
                <span>{millions.format(Number(assets))} · {metric}</span>
              </div>)}
              <p>Escala común de 0 a 900.000 millones de USD. Los gestores publican las métricas con las etiquetas indicadas. El gráfico muestra dos ejemplos y su tamaño, no un ranking mundial.</p>
            </figure>
          </>}
          {id === "gestoras" && <div className="arkez-foundations-filings">
            <h3>Consulta los documentos del mismo trimestre</h3>
            <ul>{guide.filings.map(([name, href]) => <li key={href}><a href={href}>{name} <ArrowUpRight size={15} aria-hidden="true" /></a></li>)}</ul>
          </div>}
          <ul className="arkez-foundations-sources" aria-label={"Fuentes de " + title}>{sources.map(([label, href]) =>
            <li key={href}><a href={href}>{label} <ArrowUpRight size={13} aria-hidden="true" /></a></li>)}</ul>
        </section>)}
        <section id="profundizar" aria-labelledby="profundizar-titulo">
          <h2 id="profundizar-titulo">Lectura gratuita y recursos de pago</h2>
          <div className="arkez-foundations-points">
            <div><h3>Guía gratuita</h3><p>Lee todos los temas, descarga el PDF y prueba el ejemplo de dos días sin iniciar sesión.</p></div>
            <div><h3>Arkez Research</h3><p>Los planes de prueba ofrecen materiales para practicar, como el taller autoguiado con una hoja Excel. Para investigar una empresa o estructura concreta, puedes solicitar un informe a medida.</p>
            <p><a href={base + "/research/#planes-research"}>Ver planes de Research</a> · <a href={base + "/contacto/"}>Solicitar un informe</a></p></div>
          </div>
        </section>
      </article>
    </div>
  </main>;
}
