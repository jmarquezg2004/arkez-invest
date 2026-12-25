import { Hero } from "./learn";
import { FamilyTower } from "./family-tower";
import heroArt from "./illustrations/canastas.webp";
import "./family-tower.css";

export function FamilyPage() {
  return <main className="lx rx">
    <Hero kicker="En familia · Juego en 3D" title="La Torre del Ahorro" image={heroArt}
      lead="Un juego en 3D para jugar con tus hijos en el celular o el computador: llenan la bóveda, compran con cabeza, abren un negocio, cuidan su cuenta y su cartera, y suben de piso en montaña rusa o volando. Sin cuentas ni datos personales.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#torre">Jugar ahora</a><a className="lx-btn lx-btn-ghost" href="#padres">Cómo usarlo con tus hijos</a></div>
    </Hero>

    <section className="lx-band" id="torre"><div className="container-shell">
      <p className="lx-kicker">1 a 4 jugadores · 6 pisos · niños, jóvenes y adultos</p>
      <h2>A jugar</h2>
      <FamilyTower />
    </div></section>

    <section className="lx-band lx-band-paper2" id="padres"><div className="container-shell tw-parents">
      <div>
        <p className="lx-kicker">Para mamá y papá</p>
        <h2>Un piso, una lección</h2>
        <ul>
          <li><strong>Sótano: el colchón.</strong> Primero se llena la bóveda. Cuando llega un imprevisto, el ahorro responde y no una deuda.</li>
          <li><strong>Mercado y taller: gastar y ganar.</strong> Comparar precios, separar necesidad de antojo y entender que en un negocio no todo lo que entra es ganancia.</li>
          <li><strong>Banco: el tiempo ayuda.</strong> Los intereses crecen sobre los intereses. También se practica pagar a tiempo y desconfiar de quien pide la clave.</li>
          <li><strong>Mirador: invertir tiene riesgo.</strong> Repartir los huevos, mantener el equilibrio cuando el mercado se mueve y espantar las promesas de ganar sin riesgo.</li>
          <li><strong>Azotea: meta y cosecha.</strong> Se cumple la meta con un plan y se deja una parte sembrada para la siguiente.</li>
        </ul>
      </div>
      <div>
        <p className="lx-kicker">Cómo sacarle provecho</p>
        <h2>Las reglas de la torre</h2>
        <ol>
          <li>Solo se usan las flechas: ◀ y ▶ mueven, ▲ y ▼ hacen la acción que indica la pantalla.</li>
          <li>Lo bien hecho suma y el error resta, pero solo de lo ganado en ese reto. Saltar un reto vale cero.</li>
          <li>Cada piso tiene tres retos. En los niveles de 13 años en adelante hacen falta 3 de sus 9 estrellas por jugador: con menos, el equipo baja por un tubo al piso anterior y repite. De cada piso se cae una sola vez.</li>
          <li>Si juegan varios, cada uno lleva su avatar, su meta y su dinero, y pasan los controles en cada turno.</li>
          <li>Hay tres niveles: 7 a 12, 13 a 17 y adultos. Cada uno pide más rapidez y cuentas más difíciles.</li>
          <li>La llave dorada es un premio: se gana con 3 estrellas en un reto o atrapándola en un viaje. Sirve una sola vez para saltarse uno de los pisos 1 a 4, pero es un atajo: cuesta 500 puntos, y lo que no se juega no suma.</li>
          <li>Al llegar a cada piso, conversen la pregunta 💬. Vale más que las estrellas.</li>
        </ol>
        <p><a href="?ruta=1">Para mamá, papá o tutor: ver la ruta en la vida real</a></p>
        <p className="lx-fine-inline">Juego educativo. No pide datos personales ni crea cuentas para menores: la partida se guarda solo en este navegador.</p>
      </div>
    </div></section>
  </main>;
}
