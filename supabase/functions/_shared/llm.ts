// Server-side LLM fallback. Called only for expressions the catalog doesn't have.
// Uses the operator's key (Edge Function secret), never the end user's account.
// Results are written to the shared catalog, so each expression is generated once for everyone.

export type LlmEntry = {
  phrase: string;
  meaning_ko: string;
  nuance_ko: string;
  definition_en: string;
  examples: { en: string; ko: string }[];
};

const PROMPT = `You write entries for an English-expression dictionary for Korean learners.
For each expression, return JSON only, in this exact shape and the same order:
{"items":[{"phrase":string,"meaning_ko":string,"nuance_ko":string,"definition_en":string,"examples":[{"en":string,"ko":string},{"en":string,"ko":string}]}]}
- meaning_ko: short, natural Korean meaning (under 25 characters).
- nuance_ko: one short Korean sentence on register and when people use it.
- definition_en: a one-line plain-English definition.
- examples: two natural everyday sentences using the expression, with natural Korean translations.
If an expression is not real English or is unclear, still return an entry with meaning_ko "".`;

export function llmConfigured(): boolean {
  return Boolean(Deno.env.get("ANTHROPIC_API_KEY"));
}

export async function generateEntries(phrases: string[]): Promise<LlmEntry[]> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key || phrases.length === 0) return [];
  const model = Deno.env.get("LLM_MODEL") ?? "claude-haiku-5-5";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 400 + phrases.length * 350,
      system: PROMPT,
      messages: [{ role: "user", content: phrases.map((p, i) => `${i + 1}. ${p}`).join("\n") }],
    }),
  });
  if (!res.ok) {
    console.error("LLM error", res.status, await res.text());
    return [];
  }
  const body = await res.json();
  const text: string = (body.content ?? []).map((c: { text?: string }) => c.text ?? "").join("");
  const json = text.match(/\{[\s\S]*\}/)?.[0];
  if (!json) return [];
  try {
    const items = JSON.parse(json).items as LlmEntry[];
    return Array.isArray(items) ? items.slice(0, phrases.length) : [];
  } catch {
    return [];
  }
}
