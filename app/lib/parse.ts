// Same rules as supabase/functions/_shared/parse.ts (the server parses again; this is for previews).
export type ParsedLine = { phrase: string; meaning: string };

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
  return p.trim().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase().replace(/\s+/g, " ").replace(/[\s.!?,;:]+$/, "");
}
