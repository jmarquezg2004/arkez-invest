import { isaSystemPrompt, screenIsaAnswer } from "@/lib/isa-policy.mjs";
import type { IsaLanguage } from "./isa-knowledge";

type PromptOptions = {
  expectedInputs: { type: "text"; languages: IsaLanguage[] }[];
  expectedOutputs: { type: "text"; languages: IsaLanguage[] }[];
};
type Session = {
  prompt(input: string, options: { signal: AbortSignal }): Promise<string>;
  destroy(): void;
};
type LanguageModel = {
  availability(options: PromptOptions): Promise<string>;
  create(options: PromptOptions & {
    signal: AbortSignal;
    initialPrompts: { role: "system"; content: string }[];
  }): Promise<Session>;
};

function getModel(locale: IsaLanguage) {
  const model = (globalThis as typeof globalThis & { LanguageModel?: LanguageModel }).LanguageModel;
  const options: PromptOptions = {
    expectedInputs: [{ type: "text", languages: ["es", "en"] }],
    expectedOutputs: [{ type: "text", languages: [locale] }],
  };
  return { model, options };
}

export async function isaLocalAvailability(locale: IsaLanguage) {
  const { model, options } = getModel(locale);
  return await model?.availability(options).catch(() => "unavailable") ?? "unavailable";
}

export async function answerOnDevice(
  question: string, locale: IsaLanguage, context: { heading: string; excerpt: string }, signal: AbortSignal, allowDownload: boolean,
) {
  const { model, options } = getModel(locale);
  if (!model || signal.aborted) return;
  if (!allowDownload && await isaLocalAvailability(locale) !== "available") return;

  const session = await model.create({
    ...options, signal,
    initialPrompts: [{ role: "system", content: isaSystemPrompt(locale) }],
  });
  try {
    return screenIsaAnswer(await session.prompt(JSON.stringify({ question, ...context }), { signal }), locale);
  } finally {
    session.destroy();
  }
}
