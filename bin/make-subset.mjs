#!/usr/bin/env node
// Build the committed dataset from the SQuAD v2 development file.
//
//   node bin/make-subset.mjs --in dev-v2.0.json --out data/squad-mini.json
//
// Selection is deterministic so the committed file can be regenerated and
// compared: answerable questions only (the unanswerable ones belong to a
// different task), taken in article order, one paragraph per question, and
// paragraphs deduplicated by text. Nothing is shuffled: a retrieval benchmark
// whose dataset moves under it cannot be compared against its own history.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const MAX_QUESTIONS = 80;

export function buildSubset(squad, maxQuestions = MAX_QUESTIONS) {
  const passages = [];
  const questions = [];
  const byText = new Map();
  for (const article of squad.data ?? []) {
    for (const paragraph of article.paragraphs ?? []) {
      for (const qa of paragraph.qas ?? []) {
        if (questions.length >= maxQuestions) break;
        if (qa.is_impossible) continue;
        const answer = qa.answers?.[0];
        if (!answer) continue;
        let id = byText.get(paragraph.context);
        if (!id) {
          id = `p${passages.length}`;
          byText.set(paragraph.context, id);
          passages.push({ id, title: article.title, text: paragraph.context });
        }
        questions.push({ id: `q${questions.length}`, question: qa.question, answer: answer.text, passageId: id });
      }
    }
  }
  return {
    source: 'SQuAD v2.0 development set (rajpurkar.github.io/SQuAD-explorer), CC BY-SA 4.0; ' +
      `subset of the first ${questions.length} answerable questions in article order`,
    passages,
    questions,
  };
}

function main(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) args[argv[i].replace(/^--/, '')] = argv[i + 1];
  if (!args.in || !args.out) throw new Error('usage: make-subset.mjs --in <dev-v2.0.json> --out <subset.json>');
  const subset = buildSubset(JSON.parse(readFileSync(args.in, 'utf8')));
  mkdirSync(dirname(args.out), { recursive: true });
  writeFileSync(args.out, JSON.stringify(subset, null, 1) + '\n');
  console.log(JSON.stringify({ out: args.out, passages: subset.passages.length, questions: subset.questions.length }));
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  try { main(process.argv.slice(2)); } catch (err) { console.error(err.message); process.exit(1); }
}
