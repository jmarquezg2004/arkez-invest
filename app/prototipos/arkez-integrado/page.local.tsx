import { HomeSections } from "@/components/home-sections";
import { RevealSections } from "@/components/reveal-sections";
import { NexaExperience } from "../arkez-nexacore/experience";
import { ResearchEntry } from "./shell";
import { PreviewNews } from "./news";
import { base, startRoute } from "./routes";
import { ContextTicker } from "./context-ticker";

export default function Page() {
  return <>
    <ContextTicker />
    <NexaExperience standalone={false} closing={false} learningHref={base + startRoute}><ResearchEntry /></NexaExperience>
    <RevealSections />
    <HomeSections compact news={<PreviewNews directory={base + "/actualidad/"} />} />
  </>;
}
