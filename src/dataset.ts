// Loading and validating the retrieval dataset.
//
// The file is committed and small, but it is still external data: a missing
// field or a question pointing at a passage that is not there must fail loudly
// at load time, not turn into a silently lower score.
import { readFileSync } from 'node:fs';
import type { Passage } from './bm25.js';

export interface Question {
  id: string;
  question: string;
  answer: string;
  passageId: string;
}

export interface Dataset {
  source: string;
  passages: Passage[];
  questions: Question[];
}

export function parseDataset(raw: unknown): Dataset {
  if (typeof raw !== 'object' || raw === null) throw new Error('dataset must be an object');
  const obj = raw as Record<string, unknown>;
  if (typeof obj.source !== 'string') throw new Error('dataset.source must be a string');
  if (!Array.isArray(obj.passages)) throw new Error('dataset.passages must be an array');
  if (!Array.isArray(obj.questions)) throw new Error('dataset.questions must be an array');

  const passages: Passage[] = obj.passages.map((p, i) => {
    const rec = p as Record<string, unknown>;
    if (typeof rec?.id !== 'string' || typeof rec?.text !== 'string') {
      throw new Error(`passage ${i} needs string id and text`);
    }
    return { id: rec.id, title: typeof rec.title === 'string' ? rec.title : '', text: rec.text };
  });
  const ids = new Set(passages.map((p) => p.id));
  if (ids.size !== passages.length) throw new Error('passage ids must be unique');

  const questions: Question[] = obj.questions.map((q, i) => {
    const rec = q as Record<string, unknown>;
    if (typeof rec?.id !== 'string' || typeof rec?.question !== 'string') {
      throw new Error(`question ${i} needs string id and question`);
    }
    if (typeof rec.passageId !== 'string' || !ids.has(rec.passageId)) {
      throw new Error(`question ${rec.id} points at a passage that is not in the dataset`);
    }
    return {
      id: rec.id,
      question: rec.question,
      answer: typeof rec.answer === 'string' ? rec.answer : '',
      passageId: rec.passageId,
    };
  });
  return { source: obj.source, passages, questions };
}

export function loadDataset(path: string): Dataset {
  return parseDataset(JSON.parse(readFileSync(path, 'utf8')));
}
