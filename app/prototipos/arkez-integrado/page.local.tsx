import { HomeSections } from "@/components/home-sections";
import { RevealSections } from "@/components/reveal-sections";
import { NexaExperience } from "../arkez-nexacore/experience";
import { ResearchEntry } from "./shell";
import { PreviewNews } from "./news";
import { base, startRoute } from "./routes";

export default function Page() {
  return <>
    <NexaExperience standalone={false} closing={false} learningHref={base + startRoute}><ResearchEntry /></NexaExperience>
    <RevealSections />
    <HomeSections compact news={<PreviewNews directory={base + "/actualidad/"} />} />
  </>;
}
