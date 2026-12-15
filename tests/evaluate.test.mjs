// End-to-end: the committed dataset, the real index, the published numbers.
//
// These values are the ones in the README. If a ranking change moves them, this
// test fails and the README has to be updated with it - which is the point.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDataset } from '../dist/dataset.js';
import { evaluate } from '../dist/evaluate.js';

const DATASET = new URL('../data/squad-mini.json', import.meta.url).pathname;
const dataset = loadDataset(DATASET);
const report = evaluate(dataset, 5);

test('the dataset is the committed SQuAD subset', () => {
  assert.equal(report.queries, 80);
  assert.equal(report.passages, 32);
  assert.match(report.source, /SQuAD v2\.0/);
});

test('the benchmark scores match the README', () => {
  assert.equal(report.recallAt1, 0.788);
  assert.equal(report.recallAt5, 0.925);
  assert.equal(report.mrr, 0.853);
  assert.equal(report.ndcgAt5, 0.868);
});

test('every miss is reported with its rank, never silently dropped', () => {
  const missed = report.perQuery.filter((q) => q.rank === null || q.rank > 5);
  assert.equal(missed.length, report.queries - Math.round(report.recallAt5 * report.queries));
  assert.ok(missed.every((q) => typeof q.question === 'string' && q.question.length > 0));
});

test('ranking is deterministic across runs', () => {
  const again = evaluate(dataset, 5);
  assert.deepEqual(again.perQuery, report.perQuery);
});
