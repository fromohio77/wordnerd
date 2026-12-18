"""Step 1 - English idioms and multi-word expressions from Wiktionary.

Source: the Wiktextract dump of English Wiktionary published at kaikki.org
(machine-readable JSON lines, one entry per word/part of speech). Wiktionary text is
CC BY-SA, so the catalog keeps a source_url per entry and the app shows attribution.

Keeps an entry when it is multi-word and is a phrase / proverb / idiom, or any multi-word
entry whose senses are tagged idiomatic. Korean translations, when Wiktionary has them,
become meaning_ko; the rest are filled later by backfill_korean.py.

Usage:
  python build_catalog.py --dump data/kaikki-english.jsonl
  python build_catalog.py --download          # fetch the dump first (large file)
"""
from __future__ import annotations

import argparse
import json
import urllib.request
from pathlib import Path

from common import DATA, normalize_phrase, write_jsonl

# Check https://kaikki.org/dictionary/English/ for the current file name before downloading.
DUMP_URL = "https://kaikki.org/dictionary/English/kaikki.org-dictionary-English.jsonl"
PHRASE_POS = {"phrase", "prep_phrase", "proverb", "idiom"}
OTHER_POS = {"verb", "adj", "adv", "intj", "noun"}


def is_idiomatic(sense: dict) -> bool:
    tags = set(sense.get("tags") or [])
    cats = sense.get("categories") or []
    names = [c.get("name", "") if isinstance(c, dict) else str(c) for c in cats]
    return "idiomatic" in tags or any("idiom" in n.lower() for n in names)


def korean(entry: dict) -> list[str]:
    out: list[str] = []
    pools = [entry.get("translations") or []] + [s.get("translations") or [] for s in entry.get("senses") or []]
    for pool in pools:
        for t in pool:
            if (t.get("code") or t.get("lang_code")) == "ko" and t.get("word"):
                w = t["word"].strip()
                if w and w not in out:
                    out.append(w)
    return out[:3]


def first_gloss(entry: dict, idiomatic_only: bool) -> str | None:
    for s in entry.get("senses") or []:
        if "form-of" in (s.get("tags") or []) or "alt-of" in (s.get("tags") or []):
            continue
        if idiomatic_only and not is_idiomatic(s):
            continue
        gl = s.get("glosses") or s.get("raw_glosses") or []
        if gl:
            return gl[-1].strip()
    return None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dump", type=Path, default=DATA / "kaikki-english.jsonl")
    ap.add_argument("--download", action="store_true")
    ap.add_argument("--out", type=Path, default=DATA / "catalog.jsonl")
    a = ap.parse_args()

    if a.download and not a.dump.exists():
        print("downloading", DUMP_URL)
        urllib.request.urlretrieve(DUMP_URL, a.dump)

    best: dict[str, dict] = {}
    with a.dump.open(encoding="utf-8") as f:
        for line in f:
            e = json.loads(line)
            word = (e.get("word") or "").strip()
            pos = e.get("pos") or ""
            if " " not in word or len(word) > 60:
                continue
            if pos in PHRASE_POS:
                gloss = first_gloss(e, idiomatic_only=False)
            elif pos in OTHER_POS:
                gloss = first_gloss(e, idiomatic_only=True)
            else:
                continue
            if not gloss:
                continue
            norm = normalize_phrase(word)
            ko = korean(e)
            row = {
                "phrase": word,
                "norm": norm,
                "definition_en": gloss,
                "meaning_ko": ", ".join(ko) if ko else None,
                "source": "wiktionary",
                "source_url": "https://en.wiktionary.org/wiki/" + word.replace(" ", "_"),
            }
            # keep the entry that has a Korean meaning, if several parts of speech exist
            if norm not in best or (row["meaning_ko"] and not best[norm]["meaning_ko"]):
                best[norm] = row

    n = write_jsonl(a.out, best.values())
    with_ko = sum(1 for r in best.values() if r["meaning_ko"])
    print(f"wrote {n} expressions to {a.out} ({with_ko} with a Korean translation)")


if __name__ == "__main__":
    main()
