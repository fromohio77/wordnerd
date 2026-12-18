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
    const item = splitMeaning(line);
    const k = normalizePhrase(item.phrase);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(item);
  }
  return out;
}

const HANGUL = /[\uac00-\ud7a3]/;

/** "phrase: 뜻", "phrase (뜻)", "phrase - 뜻" / "phrase — 뜻" (the last three only when the meaning part has Korean). */
export function splitMeaning(line: string): ParsedLine {
  const colon = line.match(/^(.+?)\s*[:：]\s*(.+)$/);
  if (colon && !/^https?$/i.test(colon[1])) return { phrase: colon[1].trim(), meaning: colon[2].trim() };
  const paren = line.match(/^(.+?)\s*[(（]([^()（）]+)[)）]\s*$/);
  if (paren && HANGUL.test(paren[2]) && !HANGUL.test(paren[1])) return { phrase: paren[1].trim(), meaning: paren[2].trim() };
  const dash = line.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dash && HANGUL.test(dash[2]) && !HANGUL.test(dash[1])) return { phrase: dash[1].trim(), meaning: dash[2].trim() };
  return { phrase: line, meaning: "" };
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
