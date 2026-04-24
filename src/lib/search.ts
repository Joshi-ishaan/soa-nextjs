import chunksData from './chunks.json';

export interface Chunk {
  id: number;
  page: number;
  has_table: boolean;
  text: string;
}

const CHUNKS = chunksData as Chunk[];

const STOPWORDS = new Set([
  'the','a','an','and','or','but','in','on','at','to','for','of','with',
  'by','from','is','are','was','were','be','been','that','this','it','its',
  'as','not','no','can','will','may','shall','such','any','all','each','per',
  'into','upon','which','have','has','had','also','only','used','where',
  'when','than','more','less','above','below','their','they','them','these',
  'those','what','who','how','if','then','so','do','did','does','would',
  'could','should','about','after','before','between','during','under','over'
]);

function tokenize(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1 && !STOPWORDS.has(t));
}

// Build TF-IDF index once at module load (cached in Node.js module cache)
function buildIndex() {
  const tf: Record<string, number>[] = [];
  const df: Record<string, number> = {};
  const N = CHUNKS.length;

  for (const chunk of CHUNKS) {
    const tokens = tokenize(chunk.text);
    const freq: Record<string, number> = {};
    for (const t of tokens) {
      freq[t] = (freq[t] || 0) + 1;
    }
    tf.push(freq);
    for (const t of Object.keys(freq)) {
      df[t] = (df[t] || 0) + 1;
    }
  }
  return { tf, df, N };
}

const INDEX = buildIndex();

function scoreChunk(query: string, idx: number): number {
  const tokens = tokenize(query);
  let s = 0;
  for (const t of tokens) {
    const tf_val = INDEX.tf[idx][t] || 0;
    if (tf_val === 0) continue;
    const idf = Math.log((INDEX.N + 1) / ((INDEX.df[t] || 0) + 1)) + 1;
    s += tf_val * idf;
  }
  return s;
}

export function searchChunks(query: string, topK = 8): Chunk[] {
  const scores = CHUNKS.map((_, i) => ({ i, s: scoreChunk(query, i) }));
  scores.sort((a, b) => b.s - a.s);
  return scores
    .slice(0, topK)
    .filter(x => x.s > 0)
    .map(x => CHUNKS[x.i]);
}

export function searchChunksForUI(query: string, topK = 10): Array<Chunk & { score: number }> {
  const scores = CHUNKS.map((_, i) => ({ i, s: scoreChunk(query, i) }));
  scores.sort((a, b) => b.s - a.s);
  return scores
    .slice(0, topK)
    .filter(x => x.s > 0)
    .map(x => ({ ...CHUNKS[x.i], score: x.s }));
}

export { CHUNKS };
