import { Hero } from "./learn";
import { TradeRadar } from "./trade-radar";
import { StraitsRadar } from "./straits-radar";
import { TradeScenarios } from "./trade-scenarios";
import { consultPath } from "./routes";
import heroArt from "./illustrations/barcos.webp";
import "./trade-radar.css";

export function TradePage() {
  return <main className="lx rx">
    <Hero kicker="Herramientas · Radar de comercio" title={<>¿A quién le <em>vendes</em> y a quién le <em>compras</em>?</>} image={heroArt}
      lead="Elige un producto y mira en el mapa qué países lo compran y lo venden en el mundo, cuánto creció cada uno desde 2019 y qué arancel general cobra quien compra. Para exportadores, importadores y emprendedores que buscan dónde está la oportunidad.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#radar">Abrir el radar</a><a className="lx-btn lx-btn-ghost" href="#escenarios">Escenarios</a><a className="lx-btn lx-btn-ghost" href="#estrechos">Barcos por estrecho</a><a className="lx-btn lx-btn-ghost" href="#como-leer">Cómo leerlo</a></div>
    </Hero>

    <section className="lx-band tr-band" id="radar"><div className="container-shell">
      <p className="lx-kicker">Datos oficiales 2025 · 26 productos</p>
      <h2>Radar de comercio mundial</h2>
      <TradeRadar />
    </div></section>

    <section className="lx-band tr-band ts-band" id="escenarios"><div className="container-shell">
      <p className="lx-kicker">Escenarios · ¿Y si…?</p>
      <h2>¿Qué pasa si sube un arancel?</h2>
      <p className="st-lede">Elige un producto, un país comprador y un cambio: arancel, moneda o flete. Arkez calcula cuánto se encarece el producto al llegar con los datos oficiales del radar, e Isa te lo explica en palabras.</p>
      <TradeScenarios />
    </div></section>

    <section className="lx-band tr-band st-band" id="estrechos"><div className="container-shell">
      <p className="lx-kicker">FMI PortWatch · se actualiza cada semana</p>
      <h2>¿Por dónde pasan hoy los barcos?</h2>
      <p className="st-lede">Cada punto es un estrecho, un canal o un puerto. Su tamaño son los barcos que pasan al día y su color, cuánto cambió frente a hace un año. Pasa el cursor para ver qué tipo de barcos son, qué carga mueven y quién compra y vende esos productos.</p>
      <StraitsRadar />
      <div className="tr-cta st-cta">
        <div>
          <h3>¿Un estrecho cerrado cambia tu negocio?</h3>
          <p>Si importas, exportas o inviertes en energía, navieras o alimentos, pide un análisis de rutas, costos y proveedores alternativos para tu caso.</p>
        </div>
        <a className="lx-btn" href={consultPath}>Pedir análisis</a>
      </div>
    </div></section>

    <section className="lx-band lx-band-paper2" id="como-leer"><div className="container-shell tr-read">
      <h2>Cómo leerlo antes de decidir</h2>
      <ul>
        <li><b>Crecimiento alto no es lo mismo que oportunidad fácil.</b> Un comprador que crece rápido atrae a todos los vendedores; mira también quién ya le vende.</li>
        <li><b>El arancel general es un piso de referencia.</b> Si tu país tiene tratado de libre comercio con el comprador, puedes pagar menos o nada. Hay que revisar el tratado y las normas de origen.</li>
        <li><b>Los aranceles no son la única barrera.</b> Permisos sanitarios, certificaciones, cuotas, etiquetas y logística pueden pesar más que el impuesto.</li>
        <li><b>Algunos países son puertos de paso.</b> Hong Kong, Singapur y Países Bajos compran para revender a otros: su cifra no es consumo propio.</li>
        <li><b>Son datos del año completo más reciente.</b> Sirven para ver la tendencia desde 2019, no el precio de hoy.</li>
      </ul>
    </div></section>
  </main>;
}
