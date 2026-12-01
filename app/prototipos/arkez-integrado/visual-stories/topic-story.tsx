import { beginnerTopics, type BeginnerTopic } from "../learning-path";
import consumoPago from "./escenas/consumo-pago.webp";
import { topicArt } from "./topic-art";

export function TopicStory({ topic }: { topic: BeginnerTopic }) {
  const { label, panels } = beginnerTopics[topic];
  const image = topicArt[topic];
  return <figure className="avs" data-panels="4" id={`historia-tema-${topic}`} aria-labelledby={`tema-${topic}-titulo`}>
    <header><div><p className="avs-series">Arkez Visual Stories</p><h3 id={`tema-${topic}-titulo`}>{label}</h3></div></header>
    <ol className="avs-panels" aria-label="Historieta en cuatro viñetas">
      {panels.map((caption, index) => {
        const paymentScene = topic === "consumo" && index === 1;
        const art = paymentScene ? consumoPago : image;
        return <li key={caption} data-panel={index + 1}>
          <div className="avs-art" data-single-panel={paymentScene || undefined}>
            <img src={art.src} width={art.width} height={art.height}
              alt={paymentScene ? "Isa confirma en su portátil el pedido del cuaderno de cubierta terracota." : ""}
              loading="lazy" decoding="async" />
            <span className="avs-panel-number" aria-hidden="true">{index + 1}</span>
          </div>
          <p>{caption}</p>
        </li>;
      })}
    </ol>
  </figure>;
}
