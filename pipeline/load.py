"""Step 4 - merge everything, embed with gte-small, upsert into Supabase Postgres.

Merges, in priority order for meanings: seeds/manual.jsonl > ko_backfill.jsonl > Wiktionary translations.
Embeds "phrase: definition" with Supabase/gte-small (same model the edge functions run),
mean-pooled and normalized, 384 dims.

Usage:
  export DATABASE_URL="postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres"
  python load.py
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path

import psycopg
from sentence_transformers import SentenceTransformer

from common import DATA, embedding_text, normalize_phrase, read_jsonl

SEEDS = Path(__file__).parent / "seeds" / "manual.jsonl"


def vec_literal(v) -> str:
    return "[" + ",".join(f"{x:.6f}" for x in v) + "]"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--batch", type=int, default=256)
    ap.add_argument("--skip-embed", action="store_true")
    a = ap.parse_args()

    rows: dict[str, dict] = {r["norm"]: r for r in read_jsonl(DATA / "catalog.jsonl")}
    for b in read_jsonl(DATA / "ko_backfill.jsonl"):
        if b["norm"] in rows:
            rows[b["norm"]].update(meaning_ko=b["meaning_ko"], nuance_ko=b.get("nuance_ko"))
    seed_examples = []
    for s in read_jsonl(SEEDS):
        s["norm"] = normalize_phrase(s["phrase"])
        base = rows.get(s["norm"], {})
        rows[s["norm"]] = {**base, **{k: v for k, v in s.items() if k != "examples"}, "source": "manual"}
        seed_examples += [{"norm": s["norm"], **e, "source": "manual"} for e in s.get("examples", [])]

    freq = json.loads((DATA / "freq.json").read_text()) if (DATA / "freq.json").exists() else {}
    items = list(rows.values())
    print(f"{len(items)} expressions")

    model = None if a.skip_embed else SentenceTransformer("Supabase/gte-small")

    with psycopg.connect(os.environ["DATABASE_URL"]) as conn, conn.cursor() as cur:
        for i in range(0, len(items), a.batch):
            batch = items[i:i + a.batch]
            embs = model.encode([embedding_text(r["phrase"], r.get("definition_en")) for r in batch],
                                normalize_embeddings=True) if model else [None] * len(batch)
            cur.executemany(
                """insert into public.expressions
                     (phrase, norm, meaning_ko, nuance_ko, definition_en, freq_per_million, source, source_url, embedding)
                   values (%s,%s,%s,%s,%s,%s,%s,%s,%s::extensions.vector)
                   on conflict (norm) do update set
                     phrase = excluded.phrase,
                     meaning_ko = coalesce(excluded.meaning_ko, expressions.meaning_ko),
                     nuance_ko = coalesce(excluded.nuance_ko, expressions.nuance_ko),
                     definition_en = coalesce(excluded.definition_en, expressions.definition_en),
                     freq_per_million = excluded.freq_per_million,
                     source = excluded.source,
                     source_url = excluded.source_url,
                     embedding = coalesce(excluded.embedding, expressions.embedding),
                     updated_at = now()""",
                [(r["phrase"], r["norm"], r.get("meaning_ko"), r.get("nuance_ko"), r.get("definition_en"),
                  freq.get(r["norm"]), r["source"], r.get("source_url"),
                  vec_literal(e) if e is not None else None) for r, e in zip(batch, embs)])
            conn.commit()
            print(f"expressions {min(i + a.batch, len(items))}/{len(items)}")

        examples = list(read_jsonl(DATA / "examples.jsonl")) + seed_examples
        cur.executemany(
            """insert into public.examples (expression_id, en, ko, source, source_ref, license)
               select id, %s, %s, %s, %s, %s from public.expressions where norm = %s
               on conflict (expression_id, en) do nothing""",
            [(e["en"], e.get("ko"), e["source"], e.get("source_ref"), e.get("license"), e["norm"]) for e in examples])
        conn.commit()
        print(f"{len(examples)} examples loaded")


if __name__ == "__main__":
    main()
