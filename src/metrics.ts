// Retrieval metrics, each computed from the ranked list a query produced.
//
// All three take per-query ranked id lists and the single relevant id for that
// query (passage retrieval here has exactly one correct passage), so the maths
// stays checkable by hand in the tests.
//
//   recall@k  share of queries whose relevant passage is in the top k
//   MRR       mean of 1/rank of the relevant passage, 0 when it is missing
//   nDCG@k    discounted gain of the relevant hit divided by the ideal, i.e.
//             1/log2(rank+1) when found inside k, 0 otherwise

export interface QueryResult {
  queryId: string;
  ranked: string[];
  relevant: string;
}

export function recallAtK(results: QueryResult[], k: number): number {
  if (!results.length) return 0;
  const hits = results.filter((r) => r.ranked.slice(0, k).includes(r.relevant)).length;
  return hits / results.length;
}

export function meanReciprocalRank(results: QueryResult[]): number {
  if (!results.length) return 0;
  let total = 0;
  for (const r of results) {
    const rank = r.ranked.indexOf(r.relevant);
    if (rank >= 0) total += 1 / (rank + 1);
  }
  return total / results.length;
}

export function ndcgAtK(results: QueryResult[], k: number): number {
  if (!results.length) return 0;
  let total = 0;
  for (const r of results) {
    const rank = r.ranked.slice(0, k).indexOf(r.relevant);
    if (rank >= 0) total += 1 / Math.log2(rank + 2);   // rank is 0-based, so +2
  }
  return total / results.length;
}

export interface MetricSummary {
  queries: number;
  recallAt1: number;
  recallAt5: number;
  mrr: number;
  ndcgAt5: number;
  missedQueries: string[];
}

export function summarize(results: QueryResult[]): MetricSummary {
  return {
    queries: results.length,
    recallAt1: round(recallAtK(results, 1)),
    recallAt5: round(recallAtK(results, 5)),
    mrr: round(meanReciprocalRank(results)),
    ndcgAt5: round(ndcgAtK(results, 5)),
    missedQueries: results.filter((r) => !r.ranked.slice(0, 5).includes(r.relevant)).map((r) => r.queryId),
  };
}

function round(x: number): number {
  return Math.round(x * 1000) / 1000;
}
