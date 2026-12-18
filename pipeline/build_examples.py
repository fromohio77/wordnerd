"""Step 2 - real example sentences (English + Korean) and corpus frequency from Tatoeba.

Source: Tatoeba sentence exports (https://tatoeba.org/en/downloads), licensed CC BY 2.0 FR.
Each example keeps a link to its sentence page so the app can attribute it.

Matching is done on lemmas with spaCy, so "I wouldn't put it past her" matches
"put it past", and placeholder words in idioms ("someone", "something", "one's")
match one to three arbitrary tokens.

Also writes freq.json: matches per million English sentences, used as a difficulty
signal by the recommender (rare expression = harder).

Usage:
  python -m spacy download en_core_web_sm
  python build_examples.py --download
  python build_examples.py --max-sentences 300000     # quicker trial run
"""
from __future__ import annotations

import argparse
import bz2
import csv
import json
import tarfile
import urllib.request
from collections import defaultdict
from pathlib import Path

import spacy
from spacy.matcher import Matcher

from common import DATA, read_jsonl, write_jsonl

# Check https://tatoeba.org/en/downloads for current paths before downloading.
URLS = {
    "eng": "https://downloads.tatoeba.org/exports/per_language/eng/eng_sentences.tsv.bz2",
    "kor": "https://downloads.tatoeba.org/exports/per_language/kor/kor_sentences.tsv.bz2",
    "links": "https://downloads.tatoeba.org/exports/links.tar.bz2",
}
LICENSE = "CC BY 2.0 FR"
SLOTS = {"someone", "somebody", "something", "one's", "someone's", "oneself", "sb", "sth", "anyone", "anything"}
MAX_EXAMPLES = 3


def fetch(name: str) -> Path:
    url = URLS[name]
    path = DATA / url.rsplit("/", 1)[-1]
    if not path.exists():
        print("downloading", url)
        urllib.request.urlretrieve(url, path)
    return path


def read_sentences(path: Path) -> dict[int, str]:
    out = {}
    with bz2.open(path, "rt", encoding="utf-8") as f:
        for row in csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE):
            if len(row) >= 3:
                out[int(row[0])] = row[2]
    return out


def read_links(path: Path, eng: dict[int, str], kor: dict[int, str]) -> dict[int, int]:
    """english sentence id -> one korean translation id"""
    out: dict[int, int] = {}
    with tarfile.open(path, "r:bz2") as tar:
        member = next(m for m in tar.getmembers() if m.name.endswith(".csv"))
        f = tar.extractfile(member)
        assert f is not None
        for line in f:
            a, b = line.decode().rstrip("\n").split("\t")[:2]
            a, b = int(a), int(b)
            if a in eng and b in kor and a not in out:
                out[a] = b
    return out


def pattern_for(nlp, phrase: str) -> list[dict] | None:
    doc = nlp(phrase)
    pat: list[dict] = []
    for t in doc:
        low = t.text.lower()
        if low in SLOTS:
            pat.append({"OP": "{1,3}"})
        elif low == "'s" and pat and pat[-1] == {"OP": "{1,3}"}:
            continue  # "someone's" is tokenized as "someone" + "'s": the slot already covers "your", "his", ...
        elif t.is_punct:
            continue
        else:
            pat.append({"LEMMA": t.lemma_.lower()})
    # skip patterns that are too short or are only slots: they match far too much
    concrete = [p for p in pat if "LEMMA" in p]
    return pat if len(concrete) >= 2 else None


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--download", action="store_true")
    ap.add_argument("--catalog", type=Path, default=DATA / "catalog.jsonl")
    ap.add_argument("--seeds", type=Path, default=Path(__file__).parent / "seeds" / "manual.jsonl")
    ap.add_argument("--max-sentences", type=int, default=0, help="0 = all English sentences")
    a = ap.parse_args()

    if a.download:
        for k in URLS:
            fetch(k)
    eng = read_sentences(DATA / URLS["eng"].rsplit("/", 1)[-1])
    kor = read_sentences(DATA / URLS["kor"].rsplit("/", 1)[-1])
    pairs = read_links(DATA / URLS["links"].rsplit("/", 1)[-1], eng, kor)
    print(f"{len(eng)} English, {len(kor)} Korean, {len(pairs)} English sentences with a Korean translation")

    nlp = spacy.load("en_core_web_sm", disable=["ner", "parser"])
    matcher = Matcher(nlp.vocab)
    norms = {}
    for row in list(read_jsonl(a.catalog)) + list(read_jsonl(a.seeds)):
        pat = pattern_for(nlp, row["phrase"])
        if pat:
            key = f"e{len(norms)}"
            norms[key] = row["norm"]
            matcher.add(key, [pat])
    print(f"{len(norms)} patterns")

    ids = list(eng.keys())
    if a.max_sentences:
        # always include the sentences that have Korean translations
        ids = list(pairs.keys()) + [i for i in ids if i not in pairs][: max(0, a.max_sentences - len(pairs))]

    counts: dict[str, int] = defaultdict(int)
    examples: dict[str, list[tuple[int, str, str]]] = defaultdict(list)
    texts = (eng[i] for i in ids)
    for sid, doc in zip(ids, nlp.pipe(texts, batch_size=2000)):
        hit = {norms[nlp.vocab.strings[m_id]] for m_id, _, _ in matcher(doc)}
        for norm in hit:
            counts[norm] += 1
            if sid in pairs and len(examples[norm]) < 20:
                examples[norm].append((sid, eng[sid], kor[pairs[sid]]))

    rows = []
    for norm, xs in examples.items():
        # prefer short, everyday sentences
        for sid, en, ko in sorted(xs, key=lambda x: len(x[1]))[:MAX_EXAMPLES]:
            rows.append({"norm": norm, "en": en, "ko": ko, "source": "tatoeba",
                         "source_ref": f"https://tatoeba.org/en/sentences/show/{sid}", "license": LICENSE})
    n = write_jsonl(DATA / "examples.jsonl", rows)

    total = len(ids)
    freq = {k: round(v / total * 1_000_000, 3) for k, v in counts.items()}
    (DATA / "freq.json").write_text(json.dumps(freq, ensure_ascii=False))
    print(f"wrote {n} examples for {len(examples)} expressions; frequencies for {len(freq)} expressions over {total} sentences")


if __name__ == "__main__":
    main()
