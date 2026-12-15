#!/usr/bin/env node
// A small HTTP surface over the index: enough to call the retriever from
// another process or a browser tab, with no framework and no dependencies.
//
//   node dist/server.js --data data/squad-mini.json --port 8080
//   curl 'localhost:8080/search?q=where%20is%20normandy&k=3'
//
// Endpoints:
//   GET /health           -> { ok, passages, queries }
//   GET /search?q=&k=     -> { query, k, results: [{ id, title, score, snippet }] }
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { BM25Index } from './bm25.js';
import { loadDataset } from './dataset.js';

const MAX_K = 20;
const SNIPPET_CHARS = 240;

export interface SearchResponse {
  query: string;
  k: number;
  results: Array<{ id: string; title: string; score: number; snippet: string }>;
}

export function createRetrievalServer(datasetPath: string) {
  const dataset = loadDataset(datasetPath);
  const index = new BM25Index(dataset.passages);
  const byId = new Map(dataset.passages.map((p) => [p.id, p]));

  return createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const send = (status: number, body: unknown): void => {
      const text = JSON.stringify(body);
      res.writeHead(status, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(text) });
      res.end(text);
    };
    if (req.method !== 'GET') return send(405, { error: 'only GET is supported' });
    if (url.pathname === '/health') {
      return send(200, { ok: true, passages: index.size, queries: dataset.questions.length });
    }
    if (url.pathname === '/search') {
      const q = (url.searchParams.get('q') ?? '').trim();
      if (!q) return send(400, { error: 'q is required' });
      const rawK = url.searchParams.get('k');
      const k = rawK === null ? 5 : Number(rawK);
      if (!Number.isInteger(k) || k < 1 || k > MAX_K) {
        return send(400, { error: `k must be an integer from 1 to ${MAX_K}` });
      }
      const body: SearchResponse = {
        query: q,
        k,
        results: index.search(q, k).map((hit) => {
          const p = byId.get(hit.id);
          return {
            id: hit.id,
            title: p?.title ?? '',
            score: Math.round(hit.score * 1000) / 1000,
            snippet: (p?.text ?? '').slice(0, SNIPPET_CHARS),
          };
        }),
      };
      return send(200, body);
    }
    send(404, { error: 'not found' });
  });
}

function main(argv: string[]): void {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) args[argv[i]?.replace(/^--/, '') ?? ''] = argv[i + 1] ?? '';
  const data = args.data;
  if (!data) throw new Error('usage: server.js --data <dataset.json> [--port 8080]');
  const port = Number(args.port ?? 8080);
  const server = createRetrievalServer(data);
  server.listen(port, '127.0.0.1', () => {
    console.log(JSON.stringify({ listening: `http://127.0.0.1:${port}`, data }));
  });
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
