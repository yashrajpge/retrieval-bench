import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDataset } from '../dist/dataset.js';

const good = {
  source: 'fixture',
  passages: [{ id: 'p0', title: 'T', text: 'text' }],
  questions: [{ id: 'q0', question: 'why', answer: 'because', passageId: 'p0' }],
};

test('a well-formed dataset loads', () => {
  const d = parseDataset(good);
  assert.equal(d.passages.length, 1);
  assert.equal(d.questions[0].passageId, 'p0');
});

test('a question pointing at a missing passage is refused', () => {
  const bad = { ...good, questions: [{ ...good.questions[0], passageId: 'p9' }] };
  assert.throws(() => parseDataset(bad), /passage that is not in the dataset/);
});

test('duplicate passage ids are refused', () => {
  const bad = { ...good, passages: [...good.passages, { ...good.passages[0] }] };
  assert.throws(() => parseDataset(bad), /unique/);
});

test('a missing source is refused', () => {
  const { source, ...rest } = good;
  assert.throws(() => parseDataset(rest), /source/);
});
