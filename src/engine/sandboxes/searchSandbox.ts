import { SandboxExecutionResult } from '../../types/game';

interface IndexedDoc {
  id: string;
  title: string;
  category: string;
  body: string;
  /** 4D conceptual semantic embedding: [relational/sql, caching/memory, distributed/scale, vector/ai] */
  embedding: [number, number, number, number];
}

const STOPWORDS = new Set(['the', 'a', 'an', 'and', 'or', 'for', 'of', 'in', 'to', 'with', 'on', 'is', 'by']);

const SEED_DOCS: IndexedDoc[] = [
  {
    id: 'doc_1',
    title: 'PostgreSQL B-Tree Index & MVCC Tuning',
    category: 'sql',
    body: 'PostgreSQL uses MVCC snapshots and B-Tree indexes to avoid read locks while scaling transactional workloads and vacuuming dead tuples.',
    embedding: [0.96, 0.12, 0.48, 0.1],
  },
  {
    id: 'doc_2',
    title: 'Redis In-Memory Caching & Eviction Policies',
    category: 'redis',
    body: 'Redis delivers sub-millisecond latency with single-threaded event loop execution, TTL expiration, LRU eviction, and sorted set leaderboards.',
    embedding: [0.15, 0.98, 0.52, 0.14],
  },
  {
    id: 'doc_3',
    title: 'Distributed LSM-Tree Compaction & Sharding',
    category: 'nosql',
    body: 'Wide-column engines like Cassandra and DynamoDB use consistent hashing, write-ahead commit logs, memtables, and SSTable compaction for high write throughput.',
    embedding: [0.22, 0.35, 0.97, 0.18],
  },
  {
    id: 'doc_4',
    title: 'HNSW Vector Search & Hybrid RAG Retrieval',
    category: 'vector',
    body: 'Hierarchical Navigable Small World graphs accelerate approximate nearest neighbor cosine similarity search and combine with BM25 via Reciprocal Rank Fusion.',
    embedding: [0.1, 0.25, 0.45, 0.99],
  },
  {
    id: 'doc_5',
    title: 'Elasticsearch Inverted Index & BM25 Scoring',
    category: 'search',
    body: 'Full-text search tokenizes text into normalized terms stored in postings lists and ranks relevance using term frequency and inverse document frequency BM25.',
    embedding: [0.28, 0.2, 0.72, 0.78],
  },
  {
    id: 'doc_6',
    title: 'Semantic Embeddings for Production AI Agents',
    category: 'vector',
    body: 'Dense neural embeddings map user intent into high-dimensional space so hybrid search retrieves relevant context even when exact keywords differ.',
    embedding: [0.08, 0.18, 0.42, 0.97],
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map((t) => (t.endsWith('s') && t.length > 4 ? t.slice(0, -1) : t));
}

function cosineSim(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  return dot / (Math.sqrt(magA) * Math.sqrt(magB) || 1);
}

function inferQueryVector(text: string): [number, number, number, number] {
  const lower = text.toLowerCase();
  const sql = /sql|postgres|btree|mvcc|transaction|acid|vacuum/.test(lower) ? 0.95 : 0.15;
  const cache = /redis|cache|memory|ttl|lru|latency|fast/.test(lower) ? 0.95 : 0.15;
  const dist = /shard|distributed|scale|lsm|cassandra|dynamo|replica|cluster/.test(lower) ? 0.95 : 0.25;
  const ai = /vector|semantic|rag|ai|hnsw|embedding|nearest|hybrid|search|bm25/.test(lower) ? 0.96 : 0.15;
  return [sql, cache, dist, ai];
}

export class InBrowserSearchEngine {
  private docs: IndexedDoc[] = [...SEED_DOCS];
  private invertedIndex = new Map<string, Map<string, number>>();
  private avgDocLen = 0;

  constructor() {
    this.rebuildIndex();
  }

  public reset() {
    this.docs = [...SEED_DOCS];
    this.rebuildIndex();
  }

  private rebuildIndex() {
    this.invertedIndex.clear();
    let totalLen = 0;
    for (const d of this.docs) {
      const tokens = tokenize(`${d.title} ${d.body} ${d.category}`);
      totalLen += tokens.length;
      const tf = new Map<string, number>();
      tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
      for (const [term, count] of tf.entries()) {
        if (!this.invertedIndex.has(term)) this.invertedIndex.set(term, new Map());
        this.invertedIndex.get(term)!.set(d.id, count);
      }
    }
    this.avgDocLen = totalLen / Math.max(1, this.docs.length);
  }

  private bm25Score(doc: IndexedDoc, queryTokens: string[]): number {
    const k1 = 1.2;
    const b = 0.75;
    const docTokens = tokenize(`${doc.title} ${doc.body} ${doc.category}`);
    const dl = docTokens.length;
    const N = this.docs.length;
    let score = 0;
    for (const qTerm of queryTokens) {
      const postings = this.invertedIndex.get(qTerm);
      if (!postings) continue;
      const tf = postings.get(doc.id) || 0;
      if (tf === 0) continue;
      const df = postings.size;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      score += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * dl) / this.avgDocLen)));
    }
    return Number(score.toFixed(3));
  }

  public execute(rawQuery: string): SandboxExecutionResult {
    const start = performance.now();
    const cleaned = rawQuery.trim();
    if (!cleaned) {
      return { ok: false, error: 'Enter a JSON search DSL query (e.g. { "match": "bm25 inverted index" }).', durationMs: 0 };
    }

    try {
      const parsed = new Function(`return (${cleaned})`)() as Record<string, unknown>;

      // 1. Analyzer inspection
      if (typeof parsed.analyze === 'string') {
        const tokens = tokenize(parsed.analyze);
        return {
          ok: true,
          columns: ['Token', 'DocFrequency', 'Postings'],
          rows: tokens.map((t) => {
            const p = this.invertedIndex.get(t);
            return [t, p ? p.size : 0, p ? Array.from(p.keys()).join(', ') : '(new term)'];
          }),
          planLines: [
            `Analyzer Pipeline: lowercase -> punctuation_strip -> stopword_filter -> light_stemmer`,
            `Produced ${tokens.length} normalized tokens`,
          ],
          meta: { engine: 'Inverted Index Analyzer', tokens: tokens.length },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      // 2. Hybrid RRF search
      if (typeof parsed.hybrid === 'string') {
        const qTokens = tokenize(parsed.hybrid);
        const qVec = inferQueryVector(parsed.hybrid);
        const k = 60;

        const bm25Ranked = [...this.docs]
          .map((d) => ({ d, score: this.bm25Score(d, qTokens) }))
          .sort((a, b) => b.score - a.score);
        const vecRanked = [...this.docs]
          .map((d) => ({ d, score: Number(cosineSim(qVec, d.embedding).toFixed(3)) }))
          .sort((a, b) => b.score - a.score);

        const bm25RankMap = new Map(bm25Ranked.map((x, idx) => [x.d.id, idx + 1]));
        const vecRankMap = new Map(vecRanked.map((x, idx) => [x.d.id, idx + 1]));

        const fused = this.docs
          .map((d) => {
            const rLex = bm25RankMap.get(d.id) || 99;
            const rVec = vecRankMap.get(d.id) || 99;
            const rrf = Number((1 / (k + rLex) + 1 / (k + rVec)).toFixed(4));
            return {
              id: d.id,
              title: d.title,
              category: d.category,
              bm25: bm25Ranked.find((x) => x.d.id === d.id)?.score || 0,
              cosine: vecRanked.find((x) => x.d.id === d.id)?.score || 0,
              rrf,
            };
          })
          .sort((a, b) => b.rrf - a.rrf)
          .slice(0, Number(parsed.size || 4));

        return {
          ok: true,
          columns: ['ID', 'Title', 'BM25', 'Cosine', 'RRF Score'],
          rows: fused.map((f) => [f.id, f.title, f.bm25, f.cosine, f.rrf]),
          planLines: [
            `Stage 1: Lexical Inverted Index BM25 on tokens [${qTokens.join(', ')}]`,
            `Stage 2: HNSW Vector kNN Cosine Similarity against 4D embedding [${qVec.join(', ')}]`,
            `Stage 3: Reciprocal Rank Fusion (k=${k}) combining lexical precision + semantic recall`,
          ],
          meta: { engine: 'Hybrid BM25 + HNSW Vector Engine', hits: fused.length },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      // 3. Pure Vector kNN search
      if (parsed.knn) {
        const knn = parsed.knn as { query?: string; vector?: number[]; k?: number };
        const qVec = knn.vector || inferQueryVector(knn.query || 'vector rag');
        const topK = knn.k || 3;
        const ranked = this.docs
          .map((d) => ({
            id: d.id,
            title: d.title,
            category: d.category,
            cosine: Number(cosineSim(qVec, d.embedding).toFixed(3)),
          }))
          .sort((a, b) => b.cosine - a.cosine)
          .slice(0, topK);

        return {
          ok: true,
          columns: ['ID', 'Title', 'Category', 'Cosine Similarity'],
          rows: ranked.map((r) => [r.id, r.title, r.category, r.cosine]),
          planLines: [
            `HNSW Entry Layer 2 -> Greedy Descent -> Layer 0 efSearch beam`,
            `Returned top-${topK} nearest vectors by cosine similarity`,
          ],
          meta: { engine: 'HNSW Vector Search Engine', topK },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      // 4. Match / Bool / Filter query
      const queryText =
        (typeof parsed.match === 'string' && parsed.match) ||
        (typeof (parsed.bool as Record<string, unknown> | undefined)?.must === 'string'
          ? String((parsed.bool as Record<string, unknown>).must)
          : '');
      const filterCat =
        (typeof parsed.filter_category === 'string' && parsed.filter_category) ||
        (typeof (parsed.bool as Record<string, unknown> | undefined)?.filter_category === 'string'
          ? String((parsed.bool as Record<string, unknown>).filter_category)
          : undefined);

      const qTokens = tokenize(queryText);
      let candidates = this.docs;
      if (filterCat) {
        candidates = candidates.filter((d) => d.category === filterCat);
      }
      const hits = candidates
        .map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          score: qTokens.length > 0 ? this.bm25Score(d, qTokens) : 1.0,
        }))
        .filter((h) => h.score > 0)
        .sort((a, b) => b.score - a.score);

      return {
        ok: true,
        columns: ['ID', 'Title', 'Category', 'BM25 Score'],
        rows: hits.map((h) => [h.id, h.title, h.category, h.score]),
        planLines: [
          filterCat
            ? `Filter Context (Bitset Cached, 0 scoring cost): category = "${filterCat}"`
            : `No filter bitset applied (scoring across all ${this.docs.length} docs)`,
          `Inverted Index Postings Lookup: [${qTokens.join(', ') || '*'}] -> ${hits.length} scored hits`,
        ],
        meta: { engine: 'Elasticsearch BM25 Engine', hits: hits.length },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    } catch (err) {
      return {
        ok: false,
        error: `Invalid JSON Search DSL: ${err instanceof Error ? err.message : String(err)}`,
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }
  }
}

export const searchSandbox = new InBrowserSearchEngine();
