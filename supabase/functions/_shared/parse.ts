// Parsing and normalization shared by the edge functions and the app.
// Keep in sync with app/lib/parse.ts, pipeline/common.py and public.normalize_phrase() in SQL.

export type ParsedLine = { phrase: string; meaning: string };

/** Split pasted notes into expressions.
 *  - one expression per line
 *  - leading "예)", "-", "•", "*" and numbering are dropped
 *  - "phrase: meaning" (also full-width "：") gives a user meaning */
export function parseLines(text: string): ParsedLine[] {
  const seen = new Set<string>();
  const out: ParsedLine[] = [];
  for (const raw of text.split(/\r?\n+/)) {
    const line = raw.replace(/^\s*(예\)|[-–•*]|\d+[.)])\s*/, "").trim();
    if (!line) continue;
    const m = line.match(/^(.+?)\s*[:：]\s*(.+)$/);
    const item = m ? { phrase: m[1].trim(), meaning: m[2].trim() } : { phrase: line, meaning: "" };
    const k = normalizePhrase(item.phrase);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

export function normalizePhrase(p: string): string {
  return p
    .trim()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s.!?,;:]+$/, "");
}
