// Run the retrieval benchmark: one ranked list per question, then the metrics.
import { BM25Index, type Passage } from './bm25.js';
import type { Dataset } from './dataset.js';
import { summarize, type MetricSummary, type QueryResult } from './metrics.js';

export interface EvaluationReport extends MetricSummary {
  k: number;
  passages: number;
  source: string;
  perQuery: Array<{ queryId: string; question: string; rank: number | null; top: string }>;
}

export function evaluate(dataset: Dataset, k = 5, passages?: Passage[]): EvaluationReport {
  const docs = passages ?? dataset.passages;
  const index = new BM25Index(docs);
  const results: QueryResult[] = [];
  const perQuery: EvaluationReport['perQuery'] = [];
  for (const q of dataset.questions) {
    const ranked = index.search(q.question, Math.max(k, 10));
    const ids = ranked.map((r) => r.id);
    results.push({ queryId: q.id, ranked: ids, relevant: q.passageId });
    const rank = ids.indexOf(q.passageId);
    perQuery.push({
      queryId: q.id,
      question: q.question,
      rank: rank >= 0 ? rank + 1 : null,
      top: ids[0] ?? '',
    });
  }
  return {
    ...summarize(results),
    k,
    passages: docs.length,
    source: dataset.source,
    perQuery,
  };
}
