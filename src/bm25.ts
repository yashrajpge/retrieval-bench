// A BM25 index over passages, small enough to read in one sitting.
//
// The ranking function is the standard one (k1 = 1.2, b = 0.75), with the
// Robertson/Sparck-Jones idf form that stays positive for a term appearing in
// most documents. Ties are broken by document id so results are stable across
// runs: a retrieval benchmark that reshuffles equal scores cannot be compared
// against itself.
import { tokenize } from './tokenize.js';

export interface Passage {
  id: string;
  title: string;
  text: string;
}

export interface ScoredPassage {
  id: string;
  score: number;
}

export interface BM25Options {
  k1?: number;
  b?: number;
}

export class BM25Index {
  private readonly passages: Passage[];
  private readonly termFreqs: Map<string, Map<string, number>> = new Map();
  private readonly docLengths: Map<string, number> = new Map();
  private readonly docFreqs: Map<string, number> = new Map();
  private readonly avgLength: number;
  private readonly k1: number;
  private readonly b: number;

  constructor(passages: Passage[], options: BM25Options = {}) {
    this.passages = passages;
    this.k1 = options.k1 ?? 1.2;
    this.b = options.b ?? 0.75;
    let total = 0;
    for (const p of passages) {
      const terms = tokenize(`${p.title} ${p.text}`);
      const tf = new Map<string, number>();
      for (const term of terms) tf.set(term, (tf.get(term) ?? 0) + 1);
      this.termFreqs.set(p.id, tf);
      this.docLengths.set(p.id, terms.length);
      total += terms.length;
      for (const term of tf.keys()) this.docFreqs.set(term, (this.docFreqs.get(term) ?? 0) + 1);
    }
    this.avgLength = passages.length ? total / passages.length : 0;
  }

  get size(): number {
    return this.passages.length;
  }

  private idf(term: string): number {
    const n = this.passages.length;
    const df = this.docFreqs.get(term) ?? 0;
    // Positive idf even for a term in every document: the +0.5 form can go
    // negative there, which would reward a match by pushing the score down.
    return Math.log(1 + (n - df + 0.5) / (df + 0.5));
  }

  /** Rank passages for a query; only passages matching at least one term. */
  search(query: string, k = 5): ScoredPassage[] {
    const terms = tokenize(query);
    if (!terms.length || !this.passages.length) return [];
    const scores = new Map<string, number>();
    for (const term of terms) {
      const idf = this.idf(term);
      if (idf === 0) continue;
      for (const p of this.passages) {
        const tf = this.termFreqs.get(p.id)?.get(term) ?? 0;
        if (tf === 0) continue;
        const dl = this.docLengths.get(p.id) ?? 0;
        const denom = tf + this.k1 * (1 - this.b + (this.b * dl) / (this.avgLength || 1));
        const gain = idf * ((tf * (this.k1 + 1)) / denom);
        scores.set(p.id, (scores.get(p.id) ?? 0) + gain);
      }
    }
    return [...scores.entries()]
      .map(([id, score]) => ({ id, score }))
      .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))
      .slice(0, Math.max(0, k));
  }
}
