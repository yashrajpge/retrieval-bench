import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createRetrievalServer } from '../dist/server.js';

const DATASET = new URL('../data/squad-mini.json', import.meta.url).pathname;

async function withServer(fn) {
  const server = createRetrievalServer(DATASET);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
    await once(server, 'close');
  }
}

test('health reports the corpus size', async () => {
  await withServer(async (base) => {
    const r = await fetch(`${base}/health`);
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.deepEqual(body, { ok: true, passages: 32, queries: 80 });
  });
});

test('search returns ranked passages with snippets', async () => {
  await withServer(async (base) => {
    const r = await fetch(`${base}/search?q=${encodeURIComponent('in what country is normandy')}&k=3`);
    assert.equal(r.status, 200);
    const body = await r.json();
    assert.equal(body.k, 3);
    assert.ok(body.results.length >= 1 && body.results.length <= 3);
    const top = body.results[0];
    assert.equal(typeof top.id, 'string');
    assert.ok(top.score > 0);
    assert.ok(top.snippet.length > 0 && top.snippet.length <= 240);
  });
});

test('bad input is a 400 with a reason, not a stack trace', async () => {
  await withServer(async (base) => {
    for (const path of ['/search', '/search?q=normandy&k=0', '/search?q=normandy&k=99', '/search?q=normandy&k=x']) {
      const r = await fetch(base + path);
      assert.equal(r.status, 400, path);
      assert.ok((await r.json()).error);
    }
    const missing = await fetch(`${base}/nope`);
    assert.equal(missing.status, 404);
  });
});
