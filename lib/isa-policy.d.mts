export function asksIsaForTradeAdvice(question: string): boolean;
export function isaTradeBoundary(locale: "es" | "en"): string;
export function isaSystemPrompt(locale: "es" | "en"): string;
export function screenIsaAnswer(answer: unknown, locale: "es" | "en"): string | undefined;
export function isaVerifiedIssuerAnswer(question: string, locale: "es" | "en"): {
  message: string;
  sources: { label: string; href: string }[];
} | undefined;
export function isaLinkSections(answer: string): { message: string; href?: string };
