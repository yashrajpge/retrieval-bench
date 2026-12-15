// Tokenization for the retrieval index.
//
// Deliberately simple and explainable: lowercase, keep letters and digits, drop
// one-character tokens (so PM2.5 indexes as pm2) and a short stopword list. No stemming and no synonyms,
// because every ranking change should be attributable to one thing at a time,
// and a stemmer makes a retrieval failure much harder to read.

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have',
  'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'to', 'was', 'were',
  'what', 'when', 'where', 'which', 'who', 'whom', 'why', 'how', 'did', 'do',
  'does', 'with', 'this', 'these', 'those', 'there', 'their', 'they', 'he',
  'she', 'his', 'her', 'had', 'been', 'but', 'not', 'no', 'into', 'than',
]);

/** Split text into indexable terms. */
export function tokenize(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}
