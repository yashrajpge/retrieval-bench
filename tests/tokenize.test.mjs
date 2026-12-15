import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenize } from '../dist/tokenize.js';

test('lowercases, strips punctuation and splits on it', () => {
  assert.deepEqual(tokenize('Where is Normandy?'), ['normandy']);
  assert.deepEqual(tokenize('France, officially the French Republic.'),
    ['france', 'officially', 'french', 'republic']);
});

test('drops stopwords and one-character tokens', () => {
  assert.deepEqual(tokenize('the a of to in it'), []);
  assert.deepEqual(tokenize('a b c x y z'), []);
});

test('keeps alphanumerics and drops the lone digit of PM2.5', () => {
  // "PM2.5" indexes as pm2: the single "5" is dropped by the same rule that
  // drops any one-character token, which keeps PM2.5 and PM10 distinct terms.
  assert.deepEqual(tokenize('PM2.5 in 2025'), ['pm2', '2025']);
});

test('an empty or punctuation-only string yields no terms', () => {
  assert.deepEqual(tokenize(''), []);
  assert.deepEqual(tokenize('--- ... !!!'), []);
});
