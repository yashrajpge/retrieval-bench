# retrieval-bench

BM25 passage retrieval with an evaluation harness, in TypeScript.

A retrieval-augmented pipeline is only as good as the passages it retrieves, and "it feels
better" is not a measurement. This repository is the retrieval half of that pipeline with
the measurement attached: a BM25 index over a public question-answering corpus, the three
metrics that decide whether a retriever is any good (recall@k, MRR, nDCG@k), and every miss
listed by name so a failure can be read rather than guessed at.

No model weights, no API keys, no network at test time. TypeScript, Node's standard library,
and a committed dataset.

## Measured result

SQuAD v2 development set, the first 80 answerable questions in article order (32 passages,
one relevant passage per question):

| metric | value |
| --- | --- |
| recall@1 | 0.788 |
| recall@5 | 0.925 |
| MRR | 0.853 |
| nDCG@5 | 0.868 |

Six questions miss the top five, and the tool prints them with the rank they landed at, for
example `q0 rank=9 "In what country is Normandy located?"`. A benchmark that reports only a
score hides exactly the cases worth looking at.

```console
$ npm run eval
80 questions over 32 passages
source: SQuAD v2.0 development set (rajpurkar.github.io/SQuAD-explorer), CC BY-SA 4.0; ...
recall@1 0.788  recall@5 0.925  MRR 0.853  nDCG@5 0.868

missed in the top 5:
  q0 rank=9  In what country is Normandy located?
  ...
```

## What is in here

- **BM25**, the standard ranking function (k1 = 1.2, b = 0.75), with the idf form that stays
  positive for a term that appears in most documents. Equal scores break by document id, so
  two runs of the same benchmark are comparable.
- **An evaluation harness**: recall@k, MRR and nDCG@k, computed from the ranked list each
  query produced. The tests check the maths by hand on three queries with known ranks.
- **A search API**: `GET /search?q=...&k=...` over the same index, with a snippet per hit, so
  another process can use the retriever without importing it. Bad input answers 400 with a
  reason, never a stack trace.
- **A committed dataset with a regeneration script**, so the benchmark cannot drift silently.

## Run it

```bash
npm install
npm test            # builds, then runs the suite: 24 tests, no network
npm run eval        # the numbers above
npm run serve       # then: curl 'localhost:8080/search?q=where%20is%20normandy&k=3'
```

`npm run serve` also answers `GET /health` with the corpus size. `--k` is capped at 20: a
retriever that returns everything has not ranked anything.

## Design decisions worth knowing

- **No stemming and no synonyms.** A stemmer makes a retrieval failure much harder to
  attribute; every change here should be explainable by one thing at a time.
- **One-character tokens are dropped**, so `PM2.5` indexes as `pm2`. That keeps `PM2.5` and
  `PM10` distinct terms and keeps noise out of the index.
- **The dataset selection is deterministic**: answerable questions only, in article order,
  paragraphs deduplicated by text. `npm run subset` regenerates the committed file from the
  SQuAD download, so the benchmark can be rebuilt and diffed rather than trusted.
- **The metrics are computed from the ranked list, not from the index internals**, so they
  can be reused with any retriever that returns ids.

## What this does not do

- It is lexical retrieval. A question phrased with different words than the passage will
  miss, and the misses above show that: "What religion were the Normans" finds nothing
  because the passage talks about the Normans adopting Christianity. Embeddings are the
  answer to that, and they are not in this repository.
- The subset is small on purpose (32 passages, 80 questions) so it can live in the
  repository and run in a second. It is a benchmark for regressions and for reading
  failures, not a claim about state-of-the-art retrieval.
- One relevant passage per question. Real retrieval often has several, which needs a graded
  relevance metric rather than the binary nDCG computed here.

## Layout

```
src/tokenize.ts   lowercase, punctuation split, stopwords
src/bm25.ts       the index and the ranking function
src/metrics.ts    recall@k, MRR, nDCG@k, and the summary
src/dataset.ts    load and validate the committed dataset
src/evaluate.ts   one ranked list per question, then the metrics
src/cli.ts        the command-line benchmark
src/server.ts     the HTTP search surface
bin/make-subset.mjs  regenerate data/squad-mini.json from the SQuAD download
tests/            node:test suites over the built output
```

## Dataset and licence

`data/squad-mini.json` is a subset of the SQuAD v2.0 development set, published by the
Stanford NLP group at <https://rajpurkar.github.io/SQuAD-explorer/> under CC BY-SA 4.0; see
`data/README.md` for the exact selection. The code is MIT licensed.
