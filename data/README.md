# The committed dataset

`squad-mini.json` is a subset of the SQuAD v2.0 development set.

- Source: <https://rajpurkar.github.io/SQuAD-explorer/> (`dev-v2.0.json`)
- Citation: Rajpurkar, Jia and Liang, "Know What You Don't Know: Unanswerable Questions for
  SQuAD", ACL 2018.
- Licence: CC BY-SA 4.0, as published by the SQuAD authors. The subset keeps that licence;
  the surrounding code is MIT.
- Selection: answerable questions only (`is_impossible` false), taken in article order,
  paragraphs deduplicated by text, first 80 questions. Deterministic, so the file can be
  regenerated and diffed.

Regenerate it (the download is not committed):

```bash
curl -sLO https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json
node bin/make-subset.mjs --in dev-v2.0.json --out data/squad-mini.json
```

Shape:

```json
{
  "source": "...",
  "passages": [{ "id": "p0", "title": "Normandy", "text": "..." }],
  "questions": [{ "id": "q0", "question": "...", "answer": "...", "passageId": "p0" }]
}
```
