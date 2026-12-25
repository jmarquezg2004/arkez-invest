import type { Metadata } from "next";
import localFont from "next/font/local";
import "@xyflow/react/dist/style.css";
import "../arkez-nexacore/experience.css";
import "../arkez-nexacore/v2.css";
import "@/arkez-visual-engine/design.css";
import "./integrated.css";
import "./learning-quiz.css";
import "./lesson.css";
import "./visual-stories/stories.css";
import "./monitor.css";
import "./learn.css";
import "./edition.css";
import { IntegratedShell } from "./shell";

export const metadata: Metadata = {
  title: { default: "Entiende tu dinero, decide con criterio", template: "%s · Arkez Invest" },
  description: "Educación financiera clara para invertir con criterio: Visual Stories de empresas, calculadoras, radar de sectores y guías paso a paso.",
  robots: { index: false, follow: false },
};

// "La edición Arkez": printed financial graphic novel. Fonts are self-hosted so the CSP stays 'self'.
const display = localFont({
  src: [
    { path: "../../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2", style: "normal" },
    { path: "../../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2", style: "italic" },
  ],
  variable: "--ed-display", display: "swap", weight: "100 900",
});
const text = localFont({
  src: "../../../node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  variable: "--ed-text", display: "swap", weight: "300 700",
});
const mono = localFont({
  src: "../../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2",
  variable: "--ed-mono", display: "swap", weight: "500",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={`ai-edition ${display.variable} ${text.variable} ${mono.variable}`}><IntegratedShell>{children}</IntegratedShell></div>;
}
