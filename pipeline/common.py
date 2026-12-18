"""Shared helpers for the catalog pipeline."""
from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Iterable, Iterator

DATA = Path(os.environ.get("WORDNERD_DATA", Path(__file__).parent / "data"))
DATA.mkdir(parents=True, exist_ok=True)

# Same rules as public.normalize_phrase() in SQL and normalizePhrase() in TypeScript.
_QUOTES = str.maketrans({"‘": "'", "’": "'", "“": '"', "”": '"'})


def normalize_phrase(p: str) -> str:
    p = p.strip().translate(_QUOTES).lower()
    p = re.sub(r"\s+", " ", p)
    return re.sub(r"[\s.!?,;:]+$", "", p)


def read_jsonl(path: Path) -> Iterator[dict]:
    if not path.exists():
        return
    with path.open(encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                yield json.loads(line)


def write_jsonl(path: Path, rows: Iterable[dict]) -> int:
    n = 0
    with path.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
            n += 1
    return n


def embedding_text(phrase: str, definition_en: str | None) -> str:
    """Same format as embeddingText() in supabase/functions/_shared/clients.ts."""
    return f"{phrase}: {definition_en}" if definition_en else phrase
