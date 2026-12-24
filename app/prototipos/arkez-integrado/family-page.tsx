import { Hero } from "./learn";
import { FamilyGame } from "./family-game";
import { FamilyTower } from "./family-tower";
import heroArt from "./illustrations/canastas.webp";
import "./family-game.css";
import "./family-tower.css";

export function FamilyPage() {
  return <main className="lx rx">
    <Hero kicker="En familia · Juego de mesa" title="La Ciudad del Ahorro" image={heroArt}
      lead="Un juego para jugar con tus hijos en el celular o el computador: reciben mesada, deciden si guardan, invierten en un negocio o se dan un antojo, y llegan primero a su meta. Sin cuentas ni datos: solo la mesa y una buena conversación.">
      <div className="lx-hero-actions"><a className="lx-btn" href="#jugar">Jugar ahora</a><a className="lx-btn lx-btn-ghost" href="#padres">Cómo usarlo con tus hijos</a></div>
    </Hero>

    <section className="lx-band lx-band-paper2" id="torre"><div className="container-shell">
      <h2>La Torre del Ahorro</h2>
      <p className="lx-sub">El juego nuevo en 3D: llenen la bóveda, hagan la compra sin caer en trucos, abran un negocio, hagan crecer su cuenta y suban de piso en montaña rusa o volando. De 1 a 4 jugadores, sin cuentas ni nombres reales.</p>
      <FamilyTower />
    </div></section>

    <section className="lx-band" id="jugar"><div className="container-shell">
      <p className="lx-kicker">2 a 4 jugadores · 20 minutos · de 7 a 17 años</p>
      <h2>A jugar</h2>
      <FamilyGame />
    </div></section>

    <section className="lx-band lx-band-paper2" id="padres"><div className="container-shell fg-parents">
      <div>
        <p className="lx-kicker">Para mamá y papá</p>
        <h2>Lo que aprenden sin darse cuenta</h2>
        <ul>
          <li><strong>Interés compuesto.</strong> Lo que se queda en el banco crece un 10 % en cada día de pago; cuanto antes guardan, más crece.</li>
          <li><strong>Colchón para emergencias.</strong> Las sorpresas caras se pagan con efectivo y luego con el banco. Sin ahorro, duelen más.</li>
          <li><strong>Necesidad contra deseo.</strong> Los antojos dan una estrella de diversión, pero alejan la meta. No están prohibidos: se eligen.</li>
          <li><strong>Invertir tiene riesgo.</strong> Un negocio paga cada vuelta, pero a veces tiene un mal mes. Tener varios reparte el riesgo.</li>
          <li><strong>Modo jóvenes.</strong> Un fondo que sube o baja con el dado del mercado, estafas en redes y compras a cuotas que cuestan más.</li>
        </ul>
      </div>
      <div>
        <p className="lx-kicker">Cómo sacarle provecho</p>
        <h2>Tres reglas de casa</h2>
        <ol>
          <li>Lean en voz alta cada carta y la pregunta 💬 que trae. Esa conversación vale más que ganar.</li>
          <li>Al final, comparen quién ahorró, quién invirtió y quién gastó en antojos. No hay respuestas malas.</li>
          <li>Lleven la meta del juego a la vida real: una meta, un monto por semana y un frasco o una cuenta para verla crecer.</li>
        </ol>
        <p className="lx-fine-inline">Juego educativo. No pide datos personales ni crea cuentas para menores: la partida se guarda solo en este navegador.</p>
      </div>
    </div></section>
  </main>;
}
