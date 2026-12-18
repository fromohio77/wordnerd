"""Step 3 (optional, one-time cost) - Korean meanings for catalog entries Wiktionary doesn't translate.

Wiktionary rarely has Korean translations for idioms, and recommendations only use entries
with a Korean meaning. This fills meaning_ko / nuance_ko for the N most frequent entries
that lack one, with the operator's API key, once, offline. Nothing here runs per user.

Every generated row is marked source_ko = "llm" so it can be reviewed or replaced later.

Usage:
  export ANTHROPIC_API_KEY=...
  python backfill_korean.py --top 3000
"""
from __future__ import annotations

import argparse
import json
import os
import time
import urllib.request

from common import DATA, read_jsonl, write_jsonl

PROMPT = """You write short Korean glosses for English expressions, for Korean learners.
For each numbered expression (with its English definition), return JSON only:
{"items":[{"i":number,"meaning_ko":string,"nuance_ko":string}]}
- meaning_ko: short natural Korean meaning, under 25 characters
- nuance_ko: one short Korean sentence about register and when it is used"""


def call(batch: list[dict], model: str) -> list[dict]:
    body = {
        "model": model,
        "max_tokens": 200 + 120 * len(batch),
        "system": PROMPT,
        "messages": [{"role": "user", "content": "\n".join(
            f'{i}. {r["phrase"]} - {r.get("definition_en") or ""}' for i, r in enumerate(batch))}],
    }
    req = urllib.request.Request(
        "https://api.anthropic.com/v1/messages", data=json.dumps(body).encode(),
        headers={"content-type": "application/json", "x-api-key": os.environ["ANTHROPIC_API_KEY"],
                 "anthropic-version": "2023-06-01"})
    with urllib.request.urlopen(req, timeout=120) as res:
        data = json.loads(res.read())
    text = "".join(c.get("text", "") for c in data.get("content", []))
    start, end = text.find("{"), text.rfind("}")
    return json.loads(text[start:end + 1]).get("items", []) if start >= 0 else []


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--top", type=int, default=3000)
    ap.add_argument("--batch", type=int, default=25)
    ap.add_argument("--model", default=os.environ.get("LLM_MODEL", "claude-haiku-5-5"))
    a = ap.parse_args()

    freq = json.loads((DATA / "freq.json").read_text()) if (DATA / "freq.json").exists() else {}
    done = {r["norm"] for r in read_jsonl(DATA / "ko_backfill.jsonl")}
    todo = [r for r in read_jsonl(DATA / "catalog.jsonl") if not r.get("meaning_ko") and r["norm"] not in done]
    todo.sort(key=lambda r: freq.get(r["norm"], 0), reverse=True)
    todo = todo[: a.top]
    print(f"{len(todo)} entries to fill")

    out = list(read_jsonl(DATA / "ko_backfill.jsonl"))
    for s in range(0, len(todo), a.batch):
        batch = todo[s:s + a.batch]
        try:
            items = call(batch, a.model)
        except Exception as e:  # keep going; rerun picks up what's missing
            print("batch failed:", e)
            time.sleep(5)
            continue
        for it in items:
            i = it.get("i")
            if isinstance(i, int) and 0 <= i < len(batch) and it.get("meaning_ko"):
                out.append({"norm": batch[i]["norm"], "meaning_ko": it["meaning_ko"],
                            "nuance_ko": it.get("nuance_ko", ""), "source_ko": "llm"})
        write_jsonl(DATA / "ko_backfill.jsonl", out)
        print(f"{min(s + a.batch, len(todo))}/{len(todo)}")


if __name__ == "__main__":
    main()
