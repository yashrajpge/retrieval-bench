#!/usr/bin/env node
// Run the benchmark from the command line.
//
//   node dist/cli.js --data data/squad-mini.json --k 5 [--json]
//
// The text output is for a person reading a terminal; --json is for anything
// that wants to compare two runs.
import { loadDataset } from './dataset.js';
import { evaluate } from './evaluate.js';

function main(argv: string[]): void {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    if (!key?.startsWith('--')) throw new Error(`unexpected argument: ${key}`);
    args[key.slice(2)] = argv[i + 1] ?? '';
  }
  if (!args.data) throw new Error('usage: cli.js --data <dataset.json> [--k 5] [--json]');
  const k = args.k ? Number(args.k) : 5;
  if (!Number.isInteger(k) || k < 1) throw new Error('--k must be a positive integer');

  const dataset = loadDataset(args.data);
  const report = evaluate(dataset, k);

  if (args.json !== undefined) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  console.log(`${report.queries} questions over ${report.passages} passages`);
  console.log(`source: ${report.source}`);
  console.log(`recall@1 ${report.recallAt1}  recall@${report.k} ${report.recallAt5}  MRR ${report.mrr}  nDCG@5 ${report.ndcgAt5}`);
  const missed = report.perQuery.filter((q) => q.rank === null || q.rank > report.k);
  if (missed.length) {
    console.log(`\nmissed in the top ${report.k}:`);
    for (const q of missed) console.log(`  ${q.queryId} rank=${q.rank ?? 'none'}  ${q.question}`);
  }
}

try {
  main(process.argv.slice(2));
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
}
