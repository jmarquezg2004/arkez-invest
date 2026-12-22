import type { Art } from "../catalog";
import chip from "../assets/chip.webp";
import bank from "../assets/bank.webp";
import security from "../assets/security.webp";
import energy from "../assets/energy.webp";
import report from "../assets/report.webp";
import globe from "../assets/globe.webp";
import study from "../assets/study.webp";
import chain from "../assets/chain.webp";
import stage2 from "../assets/stage-2.webp";
import stage3 from "../assets/stage-3.webp";
import stage4 from "../assets/stage-4.webp";
import stage5 from "../assets/stage-5.webp";
import stage6 from "../assets/stage-6.webp";
import stage7 from "../assets/stage-7.webp";

const images = { chip, bank, security, energy, report, globe, study, chain,
  "stage-2": stage2, "stage-3": stage3, "stage-4": stage4, "stage-5": stage5, "stage-6": stage6, "stage-7": stage7 };

export function ArtImage({ art, eager = false }: { art: Art; eager?: boolean }) {
  const image = images[art];
  return <img src={image.src} width={image.width} height={image.height} alt="" loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />;
}
