import { Hero } from "./learn";
import { Brujula } from "./brujula-client";
import { IndexCards, IndexComics, IndexFeature, IndexStory } from "./indices-client";
import { brujulaRoute, indicesRoute, learnHref } from "./routes";
import { base } from "./routes";
import stormArt from "./illustrations/tormenta.webp";
import basketArt from "./illustrations/canastas.webp";
import "./brujula.css";

export function BrujulaPage() {
  return <main className="lx bj-page">
    <Hero kicker="Herramientas · Brújula histórica" title={<>Cuando el mundo se sacude, <em>¿qué hizo la bolsa?</em></>} image={stormArt}
      lead="Guerras, elecciones, pandemias, desastres, crisis, inventos y hallazgos: elige un evento del pasado y mira, en puntos reales del índice, qué pasó en los días y meses siguientes. Es una brújula del pasado, no una bola de cristal.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#brujula">Abrir la brújula</a><a className="lx-btn lx-btn-ghost" href={base + indicesRoute}>¿Qué es un índice?</a></div>
    </Hero>
    <section className="lx-band" id="brujula"><div className="container-shell">
      <p className="lx-kicker">40 eventos · 8 tipos · 6 índices</p>
      <h2>Elige un tipo de evento y un caso</h2>
      <p className="lx-sub">Todo se mide contra el punto base: el último cierre del índice antes de que el mercado conociera la noticia. Así cada porcentaje dice contra qué cae o sube.</p>
      <Brujula />
    </div></section>
    <section className="lx-band lx-band-paper2"><div className="container-shell bj-how">
      <div><p className="lx-kicker">Cómo leerla</p><h2>Tres reglas antes de sacar conclusiones</h2></div>
      <ol>
        <li><b>Pocos casos.</b> Hay unas pocas guerras o pandemias comparables. Con tan pocos casos, el rango dice más que el promedio.</li>
        <li><b>Coincidir no es causar.</b> En 1969 o en 2000 la bolsa ya caía por otras razones. Lee la nota de cada evento.</li>
        <li><b>Cada vez es distinta.</b> Tasas, inflación y valoraciones cambian el resultado. Úsala para entender, no para adivinar. Para practicar con tu plan, ve a <a href={learnHref("calculadoras")}>las calculadoras</a>.</li>
      </ol>
    </div></section>
  </main>;
}

export function IndicesPage() {
  return <main className="lx bj-page">
    <Hero kicker="Explora · Índices del mundo" title={<>¿Qué es un <em>índice</em> y cuáles mueven el mundo?</>} image={basketArt}
      lead="Cuando dicen que «la bolsa subió», casi siempre hablan de un índice. Aquí te explicamos qué es en tres viñetas y te mostramos los principales del mundo, del MSCI World al COLCAP.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#indices">Ver los índices</a><a className="lx-btn lx-btn-ghost" href="#historias">Historias por índice</a><a className="lx-btn lx-btn-ghost" href={base + brujulaRoute}>Brújula histórica</a></div>
    </Hero>
    <section className="lx-band lx-band-teal ix-feature-band" id="msci-world"><div className="container-shell"><IndexFeature /></div></section>
    <section className="lx-band" id="que-es"><div className="container-shell">
      <p className="lx-kicker">Visual Story · en tres viñetas</p>
      <h2>¿Qué es un índice bursátil?</h2>
      <IndexStory />
    </div></section>
    <section className="lx-band lx-band-paper2" id="indices"><div className="container-shell">
      <p className="lx-kicker">Los principales del mundo</p>
      <h2>19 índices para seguir el mercado</h2>
      <p className="lx-sub">Estados Unidos, Europa, Asia y América Latina, cada uno con el enlace a quien lo calcula. Seis de ellos también están en la <a href={base + brujulaRoute}>Brújula histórica</a>, para ver qué hicieron después de guerras, elecciones o pandemias.</p>
      <IndexCards />
    </div></section>
    <section className="lx-band" id="historias"><div className="container-shell">
      <p className="lx-kicker">Visual Stories · un índice, cuatro viñetas</p>
      <h2>La historia de cada índice</h2>
      <p className="lx-sub">Qué empresas tiene, cómo pesan, qué lo mueve y cómo se sigue con un fondo. Elige uno.</p>
      <IndexComics />
    </div></section>
  </main>;
}
