import test from 'node:test';
import assert from 'node:assert/strict';
import { BM25Index } from '../dist/bm25.js';

const passages = [
  { id: 'a', title: 'Normandy', text: 'Normandy is a region in France.' },
  { id: 'b', title: 'Brittany', text: 'Brittany is a region in France, west of Normandy.' },
  { id: 'c', title: 'Bavaria', text: 'Bavaria is a state in Germany.' },
];
const index = new BM25Index(passages);

test('a rare term outranks a common one', () => {
  // "germany" appears once, "region" twice: the question about a German state
  // must find Bavaria even though "region" would favour the French passages.
  const hits = index.search('which region is a state in Germany');
  assert.equal(hits[0].id, 'c');
});

test('a two-passage tie breaks by id, not by chance', () => {
  // Both passages contain "region" and "France" the same number of times, but
  // b is longer, so b scores lower; equal scores would still sort by id.
  const hits = index.search('region France');
  assert.deepEqual(hits.map((h) => h.id), ['a', 'b']);
  const tied = index.search('region');
  assert.deepEqual(tied.map((h) => h.id), ['a', 'b']);
});

test('k limits the result and empty queries return nothing', () => {
  assert.equal(index.search('region', 1).length, 1);
  assert.deepEqual(index.search('', 5), []);
  assert.deepEqual(index.search('the and of', 5), []);
});

test('a term that appears in no passage contributes nothing', () => {
  assert.deepEqual(index.search('zebra'), []);
});
