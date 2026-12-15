import test from 'node:test';
import assert from 'node:assert/strict';
import { meanReciprocalRank, ndcgAtK, recallAtK, summarize } from '../dist/metrics.js';

const results = [
  { queryId: 'q0', ranked: ['x', 'y', 'z'], relevant: 'x' },        // rank 1
  { queryId: 'q1', ranked: ['x', 'y', 'z'], relevant: 'z' },        // rank 3
  { queryId: 'q2', ranked: ['x', 'y', 'z'], relevant: 'absent' },   // never found
];

test('recall@k counts queries found inside the cut', () => {
  assert.equal(recallAtK(results, 1), 1 / 3);
  assert.equal(recallAtK(results, 3), 2 / 3);
  assert.equal(recallAtK(results, 5), 2 / 3);
});

test('MRR averages the reciprocal rank', () => {
  assert.equal(meanReciprocalRank(results), (1 + 1 / 3 + 0) / 3);
});

test('nDCG@5 discounts a hit by its rank', () => {
  // rank 1 -> 1, rank 3 -> 1/log2(4) = 0.5, missing -> 0
  assert.equal(ndcgAtK(results, 5), (1 + 0.5) / 3);
});

test('an empty result set scores zero rather than NaN', () => {
  assert.equal(recallAtK([], 5), 0);
  assert.equal(meanReciprocalRank([]), 0);
  assert.equal(ndcgAtK([], 5), 0);
});

test('the summary rounds and names the misses', () => {
  const s = summarize(results);
  assert.equal(s.queries, 3);
  assert.equal(s.recallAt1, 0.333);
  assert.equal(s.recallAt5, 0.667);
  assert.equal(s.mrr, 0.444);
  assert.equal(s.ndcgAt5, 0.5);
  assert.deepEqual(s.missedQueries, ['q2']);
});
