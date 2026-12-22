import { TrackCurriculum } from '../../types/game';
import { TRACKS_META } from '../tracksMeta';

export const SEARCH_TRACK: TrackCurriculum = {
  meta: TRACKS_META.search,
  starterSamples: [
    {
      label: 'BM25 Full-Text Search',
      query: `{ "match": "bm25 inverted index postings" }`,
    },
    {
      label: 'Hybrid BM25 + Vector RRF Search',
      query: `{ "hybrid": "semantic rag nearest vector embeddings", "size": 4 }`,
    },
    {
      label: 'Pure HNSW Vector kNN Search',
      query: `{ "knn": { "query": "fast in-memory cache eviction", "k": 3 } }`,
    },
    {
      label: 'Inspect Text Analyzer & Postings',
      query: `{ "analyze": "PostgreSQL MVCC Snapshots and B-Tree Indexes!" }`,
    },
  ],
  worlds: [
    {
      id: 'search-inverted-index',
      trackId: 'search',
      order: 1,
      tier: 1,
      name: 'Inverted Indexes & Text Analyzers',
      subtitle: 'Tokenizers, Lowercasing, Stemming, Postings Lists & text vs keyword fields',
      summary:
        'Why is `LIKE "%index%"` painfully slow in SQL while Elasticsearch searches 100 million documents in 12ms? An **Inverted Index** flips the map from `Doc -> Words` into `Term -> Sorted Postings List of Doc IDs`!',
      archetype3D: 'inverted-index',
      accentColor: '#38bdf8',
      simulatorCode: `// Input: "PostgreSQL MVCC Snapshots and B-Tree Indexes!"
// Analyzer: lowercase -> strip punctuation -> remove stopwords -> stem
// Tokens: ["postgresql", "mvcc", "snapshot", "b-tree", "index"]
// Postings Lookup: "mvcc" -> [doc_1] | "index" -> [doc_1, doc_5]`,
      simulatorSteps: [
        {
          id: 'se1',
          title: '1. Text Analyzer normalizes raw strings into terms',
          activeLines: [1, 2, 3],
          narrative: 'At index time AND query time, `text` fields run through Character Filters → Tokenizer → Token Filters (lowercase, stopwords, stemming).',
          metrics: [
            { label: 'Field: text', value: 'Analyzed (full-text search)', tone: 'cyan' },
            { label: 'Field: keyword', value: 'Exact match / aggs / sort', tone: 'purple' },
          ],
          visualCue: 'idx-analyze',
        },
        {
          id: 'se2',
          title: '2. Postings Lists map each term → matching Doc IDs',
          activeLines: [4],
          narrative: 'Instead of scanning every document, looking up `"mvcc"` jumps directly via an FST term dictionary to `[doc_1]` in microseconds!',
          metrics: [
            { label: 'Lookup Cost', value: 'O(term length + hits)', tone: 'emerald' },
            { label: 'SQL LIKE %x%', value: 'O(N) Full Scan', tone: 'rose' },
          ],
          visualCue: 'idx-postings',
        },
        {
          id: 'se3',
          title: '3. Multi-fields give BOTH full-text AND exact sort',
          activeLines: [3, 4],
          narrative: 'Map `title` as `text` for search AND `title.keyword` for exact aggregations and sorting—never run `terms` aggs on analyzed `text`!',
          metrics: [
            { label: 'Best Practice', value: 'title + title.keyword', tone: 'emerald' },
            { label: 'Memory Trap', value: 'fielddata=true OOMs!', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `{ "analyze": "PostgreSQL MVCC Snapshots and B-Tree Indexes!" }`,
      sandboxGoalTip: 'Run `{ "analyze": "..." }` to inspect exact token normalization and live Inverted Index postings lists!',
      missions: [
        {
          id: 'search-w1-m1',
          kind: 'sandbox-query',
          title: 'Live Search: Inspect the Inverted Index Analyzer',
          prompt: 'Run the live analyzer on `"Distributed LSM-Tree Compaction and Sharding"` to inspect its normalized tokens and document postings.',
          starterQuery: `{ "analyze": "Distributed LSM-Tree Compaction and Sharding" }`,
          solutionQuery: `{ "analyze": "Distributed LSM-Tree Compaction and Sharding" }`,
          hint: 'Execute `{ "analyze": "Distributed LSM-Tree Compaction and Sharding" }`.',
          validation: {
            mustContainQueryTokens: ['analyze', 'compaction'],
            mustContainOutput: ['doc_3', 'compaction', 'sharding'],
            minResultCount: 3,
          },
          explanation: 'Notice how stopwords like `"and"` were stripped, terms lowercased, and `"compaction"` mapped straight to `doc_3`!',
          xp: 90,
        },
        {
          id: 'search-w1-m2',
          kind: 'predict',
          title: 'text vs keyword Field Mapping Trap',
          prompt: 'You store `status: "PAYMENT_FAILED"` as an analyzed `text` field and run `term: { status: "PAYMENT_FAILED" }`. It returns ZERO hits! Why?',
          code: `Indexed as text -> analyzed into ["payment", "failed"] (lowercased!)
term query -> looks up exact unanalyzed "PAYMENT_FAILED" -> 0 hits!`,
          options: [
            'The `text` analyzer lowercased & split `"PAYMENT_FAILED"`, while `term` queries do NOT analyze input—map exact IDs/enums as `keyword`!',
            'Elasticsearch is case-insensitive on `term` queries',
            'Underscores are illegal in JSON',
            'BM25 drops uppercase tokens',
          ],
          correctIndex: 0,
          explanation: 'Use `keyword` mapping for enums, SKUs, statuses, and IDs; use `text` mapping for human prose!',
          xp: 75,
        },
      ],
      boss: {
        id: 'boss-search-1',
        name: 'Analyzer the Casebreaker',
        title: 'Keeper of Postings & Tokens',
        flavor: 'Silently returns 0 hits whenever `term` queries collide with analyzed `text` fields.',
        xpReward: 155,
        shields: [
          {
            id: 'bs-sr1-1',
            name: 'Field Type Shield',
            category: 'Correctness',
            prompt: 'Which field mapping should you choose for `order_status`, `tenant_id`, and `country_code`?',
            options: ['keyword (exact match, bitset filter cache, aggregations & sorting)', 'text (tokenized prose)', 'dense_vector', 'flattened only'],
            correctIndex: 0,
            explanation: '`keyword` fields bypass tokenization and store columnar `doc_values` on disk for fast sorting and aggregations.',
          },
          {
            id: 'bs-sr1-2',
            name: 'Mapping Explosion Shield',
            category: 'Edge Cases',
            prompt: 'An ingestion pipeline dynamically indexes arbitrary user JSON keys (`attr_88231`, `attr_88232`, ...) creating 50,000 distinct fields. What happens?',
            options: [
              'Mapping Explosion bloats Cluster State across every node and crashes the cluster; disable dynamic mapping or use `flattened` / key-value arrays!',
              'Elasticsearch automatically deletes old fields',
              'Search gets faster with more fields',
              'Only disk usage rises slightly',
            ],
            correctIndex: 0,
            explanation: 'Bound your mappings (`dynamic: "strict"` or `flattened`) so unbounded user keys never explode cluster state!',
          },
          {
            id: 'bs-sr1-3',
            name: 'Prefix vs Wildcard Shield',
            category: 'Scale & Internals',
            prompt: 'Why is a leading wildcard query (`*postgres*`) slow even in Elasticsearch unless you use `ngram` or `wildcard` field types?',
            options: [
              'The term dictionary FST is sorted lexicographically from the start, so `*postgres*` must scan every single unique term in the index!',
              'Elasticsearch forbids `*` characters',
              'Wildcards bypass BM25',
              'It runs on the client browser',
            ],
            correctIndex: 0,
            explanation: 'Use `edge_ngram` for autocomplete or the specialized `wildcard` field type for arbitrary substring log search.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sr-1a',
          trackId: 'search',
          worldId: 'search-inverted-index',
          question: 'When should you map a string field as `keyword` vs `text` in Elasticsearch?',
          answer: '`keyword` for exact matches, filters, IDs, statuses, sorting, and aggregations; `text` for analyzed full-text natural language search.',
          memoryHook: 'Prose = `text`; IDs/Enums/Aggs = `keyword`.',
        },
      ],
      codex: [
        {
          heading: 'Inverted Indexes & Mappings',
          summary: 'Tokenization, postings lists & clean schemas.',
          bullets: [
            'Map IDs, statuses, and tags as `keyword`; map descriptions and bodies as `text`.',
            'Avoid Mapping Explosions from dynamic user-defined keys using `flattened` or strict mappings.',
            'Use `edge_ngram` analyzers for instant search-as-you-type autocomplete.',
          ],
        },
      ],
    },
    {
      id: 'search-bm25-bool',
      trackId: 'search',
      order: 2,
      tier: 1,
      name: 'BM25 Relevance & Query vs Filter Context',
      subtitle: 'TF saturation, IDF rarity, document length normalization & bitset filter caching',
      summary:
        'BM25 ranks documents by balancing Term Frequency (with diminishing returns!), Inverse Document Frequency (rare words matter more), and Document Length. Putting exact filters in `filter` skips scoring and caches blazingly fast bitsets!',
      archetype3D: 'inverted-index',
      accentColor: '#0ea5e9',
      simulatorCode: `// Bool Query: Score prose in 'must', cache exact predicates in 'filter'!
{
  "bool": {
    "must": "bm25 inverted index",
    "filter_category": "search"
  }
}`,
      simulatorSteps: [
        {
          id: 'bm1',
          title: '1. Filter Context builds cached Bitsets (0 scoring CPU)',
          activeLines: [5],
          narrative: 'Exact conditions (`category = "search"`, `in_stock = true`) belong in `filter`, NOT `must`—skipping BM25 math and caching reusable bitsets in RAM!',
          metrics: [
            { label: 'Filter Scoring', value: '0.0 (Skipped & Cached!)', tone: 'emerald' },
            { label: 'Cache Reuse', value: 'Bitset across queries', tone: 'cyan' },
          ],
          visualCue: 'idx-analyze',
        },
        {
          id: 'bm2',
          title: '2. BM25 TF saturation stops keyword stuffing',
          activeLines: [4],
          narrative: 'Repeating `"redis"` 50 times in one doc doesn’t score 50x higher—BM25’s `k1=1.2` parameter saturates term frequency smoothly!',
          metrics: [
            { label: 'k1 (TF Saturation)', value: '1.2 (diminishing returns)', tone: 'purple' },
            { label: 'b (Length Norm)', value: '0.75 (favors concise hits)', tone: 'amber' },
          ],
          visualCue: 'idx-postings',
        },
        {
          id: 'bm3',
          title: '3. IDF boosts rare, discriminative terms',
          activeLines: [4],
          narrative: 'A rare term like `"mvcc"` appearing in 1 of 6 docs carries far higher IDF weight than a common word appearing everywhere.',
          metrics: [
            { label: 'Top Hit', value: 'doc_5 (BM25 ranked)', tone: 'emerald' },
            { label: 'Latency', value: '< 5 ms', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `{ "bool": { "must": "inverted index bm25", "filter_category": "search" } }`,
      sandboxGoalTip: 'Run this filtered BM25 query and watch the Bitset Filter Context + BM25 relevance scores!',
      missions: [
        {
          id: 'search-w2-m1',
          kind: 'sandbox-query',
          title: 'Live Search: BM25 With Cached Category Filter',
          prompt: 'Run a `bool` query matching `must: "mvcc b-tree"` with `filter_category: "sql"` to retrieve the exact PostgreSQL doc with BM25 scoring.',
          starterQuery: `{ "bool": { "must": "mvcc b-tree", "filter_category": "sql" } }`,
          solutionQuery: `{ "bool": { "must": "mvcc b-tree", "filter_category": "sql" } }`,
          hint: 'Use `{ "bool": { "must": "mvcc b-tree", "filter_category": "sql" } }`.',
          validation: {
            mustContainQueryTokens: ['bool', 'filter_category', 'sql'],
            mustContainOutput: ['doc_1', 'PostgreSQL B-Tree Index'],
            mustMatchRowCount: 1,
          },
          explanation: 'Filter context pruned the corpus with zero scoring overhead, then BM25 scored `doc_1` cleanly!',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-search-2',
        name: 'Stuffinator BM25',
        title: 'Lord of Relevance Drift',
        flavor: 'Wastes CPU scoring booleans inside `must` and breaks relevance on noisy unnormalized text.',
        xpReward: 175,
        shields: [
          {
            id: 'bs-sr2-1',
            name: 'Filter Context Shield',
            category: 'Correctness',
            prompt: 'Why should `tenant_id = "acme"` and `price <= 500` be placed inside `bool.filter` instead of `bool.must`?',
            options: [
              '`filter` skips relevance score computation AND automatically caches matching doc bitsets for massive speedups',
              '`must` ignores numeric ranges',
              '`filter` sorts results alphabetically',
              'There is no difference',
            ],
            correctIndex: 0,
            explanation: 'Only put relevance-bearing queries in `must`/`should`; put every yes/no constraint in `filter`!',
          },
          {
            id: 'bs-sr2-2',
            name: 'BM25 Saturation Shield',
            category: 'Edge Cases',
            prompt: 'Why did BM25 replace classic TF-IDF in modern search engines?',
            options: [
              'BM25 caps term frequency saturation (`k1`) and normalizes document length (`b`) so long spammy documents don’t dominate rankings',
              'TF-IDF didn’t support inverted indexes',
              'BM25 ignores rare words',
              'BM25 requires GPU embeddings',
            ],
            correctIndex: 0,
            explanation: 'Non-linear TF saturation + length normalization make BM25 remarkably strong out-of-the-box.',
          },
          {
            id: 'bs-sr2-3',
            name: 'Cached Range Shield',
            category: 'Scale & Internals',
            prompt: 'Why does filtering `created_at >= "now-15m"` (unrounded) miss the Elasticsearch filter cache every single millisecond?',
            options: [
              'Each millisecond produces a distinct timestamp value; rounding to `now-15m/m` lets thousands of queries reuse the exact same cached bitset!',
              'Date fields cannot be cached',
              'Filter cache only stores strings',
              'Rounded dates skip segments',
            ],
            correctIndex: 0,
            explanation: 'Rounding date math (`now-15m/m`) turns a 0% cache hit rate into a 99% cache hit rate!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sr-2a',
          trackId: 'search',
          worldId: 'search-bm25-bool',
          question: 'What are the two huge benefits of putting exact predicates in `bool.filter` instead of `bool.must`?',
          answer: '1) Skips BM25 relevance score calculation, and 2) Automatically caches the resulting bitset in memory for reuse.',
          memoryHook: 'Filter = No Score + Cached Bitset!',
        },
      ],
      codex: [
        {
          heading: 'BM25 & Filter Caching',
          summary: 'Fast, crisp lexical relevance.',
          bullets: [
            'Place tenant IDs, statuses, categories, and rounded date ranges (`now-1h/m`) inside `bool.filter`.',
            'Use `should` clauses to boost preferred signals (recency, title matches `title^3`) without excluding hits.',
          ],
        },
      ],
    },
    {
      id: 'search-vector-hnsw',
      trackId: 'search',
      order: 3,
      tier: 2,
      name: 'Dense Vector Embeddings & HNSW Search',
      subtitle: 'Cosine vs Dot Product vs L2, Curse of Dimensionality & HNSW Multi-Layer Graphs',
      summary:
        'Lexical BM25 misses synonyms ("fast memory store" won’t match `"Redis"`!). Dense embeddings map meaning into vector space, and **HNSW** (Hierarchical Navigable Small World) finds top-K nearest neighbors in O(log N) instead of brute-forcing millions of vectors!',
      archetype3D: 'vector-hnsw',
      accentColor: '#6366f1',
      simulatorCode: `// HNSW Approximate Nearest Neighbor Search:
{
  "knn": {
    "query": "fast in-memory cache eviction",
    "k": 3
  }
}
// Layer 2 (expressway) -> Layer 1 -> Layer 0 (fine neighborhood)!`,
      simulatorSteps: [
        {
          id: 'vn1',
          title: '1. Layer 2 Top Expressway jumps across semantic space',
          activeLines: [2, 3, 4],
          narrative: 'HNSW builds a multi-layer skip-list-like proximity graph. Search starts at the sparse top layer to leap rapidly into the right semantic region.',
          metrics: [
            { label: 'Brute Force kNN', value: 'O(N × D) — too slow!', tone: 'rose' },
            { label: 'HNSW ANN', value: 'O(log N × D) — <10ms!', tone: 'emerald' },
          ],
          visualCue: 'hnsw-top',
        },
        {
          id: 'vn2',
          title: '2. Greedy descent down to dense Layer 0',
          activeLines: [4, 5],
          narrative: 'At Layer 0, `efSearch` controls the candidate beam width—higher `efSearch` raises recall toward 99% at modest latency cost.',
          metrics: [
            { label: 'Params', value: 'M (edges), efConstruction, efSearch', tone: 'purple' },
            { label: 'Metric', value: 'Cosine / Dot Product (normalized)', tone: 'cyan' },
          ],
          visualCue: 'hnsw-bottom',
        },
        {
          id: 'vn3',
          title: '3. Quantization (int8 / binary) slashes RAM by 4x–32x',
          activeLines: [6],
          narrative: '10M 1536-dim float32 vectors need ~60 GB RAM! Scalar (`int8`) or Binary quantization + rescoring cuts RAM dramatically with <1% recall loss.',
          metrics: [
            { label: 'float32 (1536d)', value: '6 KB / vector', tone: 'amber' },
            { label: 'int8 Quantized', value: '1.5 KB / vector (4x smaller!)', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `{ "knn": { "query": "fast in-memory cache eviction", "k": 3 } }`,
      sandboxGoalTip: 'Run kNN vector search—even without typing the word "Redis", notice how semantic similarity puts `doc_2 (Redis)` at #1!',
      missions: [
        {
          id: 'search-w3-m1',
          kind: 'sandbox-query',
          title: 'Live Vector: Semantic Retrieval Without Exact Keywords',
          prompt: 'Run a `knn` vector query with `"query": "semantic rag ai embeddings"` and `"k": 2` to retrieve the top 2 vector/AI documents.',
          starterQuery: `{ "knn": { "query": "semantic rag ai embeddings", "k": 2 } }`,
          solutionQuery: `{ "knn": { "query": "semantic rag ai embeddings", "k": 2 } }`,
          hint: 'Run `{ "knn": { "query": "semantic rag ai embeddings", "k": 2 } }`.',
          validation: {
            mustContainQueryTokens: ['knn', 'query'],
            mustContainOutput: ['doc_4', 'doc_6'],
            mustMatchRowCount: 2,
          },
          explanation: 'HNSW cosine search retrieved `doc_4` and `doc_6` at the top with ~0.99 cosine similarity!',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-search-3',
        name: 'Curse of Dimensionalis',
        title: 'Devourer of Vector RAM',
        flavor: 'OOMs clusters with unquantized float32 HNSW graphs and destroys recall with broken post-filtering.',
        xpReward: 195,
        shields: [
          {
            id: 'bs-sr3-1',
            name: 'Pre vs Post-Filter Shield',
            category: 'Correctness',
            prompt: 'You run kNN `topK=10` across 1M docs, then post-filter `tenant_id = "small_tenant"` (100 docs). Result: 0 hits! Why?',
            options: [
              'Post-filtering discarded all 10 global nearest neighbors because none belonged to `small_tenant`; use Pre-Filtered HNSW (filter during graph traversal)!',
              'Cosine similarity cannot filter tenants',
              'HNSW only returns 1 vector',
              'You forgot to lowercase tenant_id',
            ],
            correctIndex: 0,
            explanation: 'Modern engines (Elasticsearch, Qdrant, pgvector iterative scan) evaluate metadata filters DURING HNSW traversal so `topK` always fills cleanly.',
          },
          {
            id: 'bs-sr3-2',
            name: 'RAM Math Shield',
            category: 'Edge Cases',
            prompt: 'Why is HNSW notably RAM-hungry compared to disk-based IVF/DiskANN?',
            options: [
              'HNSW keeps both vectors and multi-layer neighbor adjacency pointers resident in RAM for fast random graph hops',
              'HNSW stores duplicate copies of raw text',
              'HNSW cannot compress integers',
              'HNSW runs only on GPUs',
            ],
            correctIndex: 0,
            explanation: 'Use `int8`/binary quantization + oversample-and-rescore (or DiskANN) when scaling past tens of millions of vectors!',
          },
          {
            id: 'bs-sr3-3',
            name: 'Recall Knob Shield',
            category: 'Scale & Internals',
            prompt: 'Your HNSW search is fast (2ms) but recall@10 is only 82%. Which query-time parameter boosts recall WITHOUT rebuilding the index?',
            options: [
              'Increase `efSearch` / `num_candidates` (widens candidate beam at query time)',
              'Change `M` without reindexing',
              'Shrink embedding dimensions',
              'Disable cosine normalization',
            ],
            correctIndex: 0,
            explanation: '`efSearch` / `num_candidates` tunes the recall-vs-latency frontier live at query time!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sr-3a',
          trackId: 'search',
          worldId: 'search-vector-hnsw',
          question: 'Why does Post-Filtering break kNN vector search on selective metadata filters (like `tenant_id`)?',
          answer: 'Global top-K may contain 0 documents from a small tenant, leaving empty results after post-filtering; use Pre-Filtered / Filtered HNSW instead.',
          memoryHook: 'Filter DURING the HNSW walk, never after top-K is already picked!',
        },
      ],
      codex: [
        {
          heading: 'Vector Search & HNSW Tuning',
          summary: 'High-recall semantic retrieval at low RAM cost.',
          bullets: [
            'Normalize vectors and use Dot Product for fastest cosine similarity.',
            'Use Pre-Filtered HNSW (not post-filtering) for multi-tenant RAG.',
            'Apply `int8` / binary quantization + rescoring to cut RAM 4x–32x.',
          ],
        },
      ],
    },
    {
      id: 'search-hybrid-rag',
      trackId: 'search',
      order: 4,
      tier: 2,
      name: 'Hybrid Search, RRF & Production RAG',
      subtitle: 'Combining BM25 + Vector via Reciprocal Rank Fusion (RRF), Rerankers & Chunking',
      summary:
        'Pure Vector Search fails on exact part numbers (`ERR-5092`, `SKU-991`); pure BM25 fails on conceptual paraphrases. **Hybrid Search with Reciprocal Rank Fusion (RRF)** fuses BOTH ranked lists without fragile score calibration—delivering state-of-the-art RAG accuracy!',
      archetype3D: 'vector-hnsw',
      accentColor: '#0284c7',
      simulatorCode: `// Reciprocal Rank Fusion (RRF):
// score(doc) = 1/(60 + rank_BM25) + 1/(60 + rank_Vector)
{ "hybrid": "hnsw vector bm25 rag search", "size": 4 }
// Optional Stage 4: Cross-Encoder Reranker on top-20 -> top-5!`,
      simulatorSteps: [
        {
          id: 'hy1',
          title: '1. Parallel Lexical (BM25) + Semantic (HNSW) retrieval',
          activeLines: [3],
          narrative: 'Both engines run in parallel: BM25 catches exact terms/SKUs/error codes while HNSW captures semantic meaning.',
          metrics: [
            { label: 'BM25 Range', value: '0 .. unbounded (e.g. 14.2)', tone: 'cyan' },
            { label: 'Cosine Range', value: '-1.0 .. 1.0 (e.g. 0.89)', tone: 'purple' },
          ],
          visualCue: 'hnsw-top',
        },
        {
          id: 'hy2',
          title: '2. RRF fuses RANKS instead of incompatible raw scores',
          activeLines: [2],
          narrative: 'Adding raw BM25 (14.2) + Cosine (0.89) lets BM25 drown out vectors! RRF (`1 / (60 + rank)`) is completely scale-free and hyperparameter-resilient!',
          metrics: [
            { label: 'Formula', value: 'Σ 1 / (k + rank_i), k=60', tone: 'emerald' },
            { label: 'Benefit', value: 'Zero brittle score scaling', tone: 'amber' },
          ],
          visualCue: 'hnsw-bottom',
        },
        {
          id: 'hy3',
          title: '3. Cross-Encoder Reranker polishes final Top-5',
          activeLines: [4],
          narrative: 'Retrieving top-30 via Hybrid RRF (fast, 10ms) and reranking to top-5 with a Cross-Encoder yields the highest production RAG precision!',
          metrics: [
            { label: 'Recall Funnel', value: '10M -> 30 (RRF) -> 5 (Rerank)', tone: 'emerald' },
            { label: 'Hallucination Drop', value: 'Major precision boost', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `{ "hybrid": "hnsw vector bm25 rag search", "size": 4 }`,
      sandboxGoalTip: 'Look at the live table comparing `BM25`, `Cosine`, and combined `RRF Score` for every document!',
      missions: [
        {
          id: 'search-w4-m1',
          kind: 'sandbox-query',
          title: 'Live Hybrid: Fuse BM25 + Vector with RRF',
          prompt: 'Run a `hybrid` RRF search for `"inverted index bm25 vector rag"` returning `size: 3` hits.',
          starterQuery: `{ "hybrid": "inverted index bm25 vector rag", "size": 3 }`,
          solutionQuery: `{ "hybrid": "inverted index bm25 vector rag", "size": 3 }`,
          hint: 'Execute `{ "hybrid": "inverted index bm25 vector rag", "size": 3 }`.',
          validation: {
            mustContainQueryTokens: ['hybrid', 'size'],
            mustContainOutput: ['doc_4', 'doc_5'],
            mustMatchRowCount: 3,
          },
          explanation: 'Hybrid RRF surfaced BOTH the HNSW RAG guide (`doc_4`) and the BM25 Inverted Index guide (`doc_5`) right at the top!',
          xp: 100,
        },
      ],
      boss: {
        id: 'boss-search-4',
        name: 'Hallucinor the Uncalibrated',
        title: 'Corruptor of RAG Pipelines',
        flavor: 'Misses exact error codes with pure vector search and breaks rankings by summing raw BM25 + Cosine.',
        xpReward: 195,
        shields: [
          {
            id: 'bs-sr4-1',
            name: 'RRF Scale Shield',
            category: 'Correctness',
            prompt: 'Why is Reciprocal Rank Fusion (`1/(60+rank)`) safer than naively adding `bm25_score + cosine_score`?',
            options: [
              'BM25 scores are unbounded (0..50+) while cosine scores are in [-1, 1], so raw addition ignores cosine unless carefully normalized; RRF uses pure ranks!',
              'Cosine scores are negative integers',
              'RRF removes the need for an index',
              'BM25 always returns 1',
            ],
            correctIndex: 0,
            explanation: 'Rank-based fusion works cleanly across wildly different score distributions with zero fragile min-max calibration.',
          },
          {
            id: 'bs-sr4-2',
            name: 'Exact-SKU Shield',
            category: 'Edge Cases',
            prompt: 'A user searches for `"error code PG-40001"`. Why does pure dense vector search often rank unrelated docs above the exact troubleshooting guide?',
            options: [
              'Embedding models compress rare alphanumeric codes poorly, whereas BM25 exact token matching nails `"PG-40001"` immediately!',
              'Vector databases cannot index hyphens',
              'BM25 uses embeddings internally',
              'PG-40001 is a stopword',
            ],
            correctIndex: 0,
            explanation: 'Exact identifiers, SKUs, and error codes are why Hybrid Search (BM25 + Vector) beats pure vector search in enterprise RAG.',
          },
          {
            id: 'bs-sr4-3',
            name: 'Two-Stage Retrieval Shield',
            category: 'Scale & Internals',
            prompt: 'Why don’t we run a Cross-Encoder Reranker directly against all 1,000,000 chunks?',
            options: [
              'Cross-Encoders jointly encode `(query, doc)` per pair (O(N) GPU inference—minutes!), so we retrieve top-50 fast via Hybrid and rerank only 50!',
              'Cross-Encoders only accept 10-word docs',
              'Cross-Encoders cannot output scores',
              'They require SQL joins',
            ],
            correctIndex: 0,
            explanation: 'Bi-encoder + BM25 for millisecond recall (1M → 50), Cross-Encoder for razor-sharp precision (50 → 5).',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sr-4a',
          trackId: 'search',
          worldId: 'search-hybrid-rag',
          question: 'What is the Reciprocal Rank Fusion (RRF) formula and why is it standard in Hybrid Search?',
          answer: '`RRF(d) = Σ 1 / (k + rank_i(d))` (typically `k=60`). It merges BM25 and Vector results by rank position without brittle score normalization.',
          memoryHook: 'Fuse ranks (`1/(60+rank)`), not apples-and-oranges raw scores!',
        },
      ],
      codex: [
        {
          heading: 'Hybrid Search & RAG Funnel',
          summary: 'Best-in-class recall + precision.',
          bullets: [
            'Combine BM25 (exact codes/names) + HNSW Vector (semantic intent) via RRF (`k=60`).',
            'Apply Two-Stage Retrieval: Hybrid top-30 → Cross-Encoder Reranker top-5.',
            'Preserve metadata filters (`tenant_id`, ACL permissions) inside Pre-Filtered retrieval.',
          ],
        },
      ],
    },
    {
      id: 'search-segments-refresh',
      trackId: 'search',
      order: 5,
      tier: 3,
      name: 'Lucene Segments, Refresh Interval & Deep Pagination',
      subtitle: 'Near-real-time refresh_interval, segment merges, `search_after` vs `from/size` & PIT',
      summary:
        'Under the hood, every Elasticsearch shard is a Lucene index made of **immutable segments**. Mastering `refresh_interval`, segment merging, and `search_after` prevents cluster meltdowns under heavy indexing and deep pagination!',
      archetype3D: 'inverted-index',
      accentColor: '#3b82f6',
      simulatorCode: `// Lucene Write Path:
1. Write -> Translog (fsync durable) + In-Memory Buffer
2. Every refresh_interval (1s default) -> flush new searchable Segment!
3. Background Merge compacts tiny segments & expunges deleted docs
// Deep Pagination: Use search_after + PIT, NEVER from: 50000!`,
      simulatorSteps: [
        {
          id: 'sg1',
          title: '1. Near-Real-Time (NRT) via `refresh_interval`',
          activeLines: [2, 3],
          narrative: 'Documents become searchable only after a `refresh` builds a new Lucene segment in OS page cache. For bulk loads, set `refresh_interval: "30s"` (or `-1`) to boost indexing speed 5x!',
          metrics: [
            { label: 'Default Refresh', value: '1s (NRT searchable)', tone: 'cyan' },
            { label: 'Bulk Load Tip', value: '30s or -1 during load', tone: 'emerald' },
          ],
          visualCue: 'idx-analyze',
        },
        {
          id: 'sg2',
          title: '2. Why `from: 10000, size: 20` breaks distributed shards',
          activeLines: [5],
          narrative: 'Across 10 shards, `from: 10000, size: 20` forces EVERY shard to fetch and ship 10,020 hits to the coordinator (100,200 docs sorted in RAM!).',
          metrics: [
            { label: 'from/size Cost', value: 'O(shards × (from + size))', tone: 'rose' },
            { label: 'search_after + PIT', value: 'O(shards × size) flat!', tone: 'emerald' },
          ],
          visualCue: 'idx-postings',
        },
        {
          id: 'sg3',
          title: '3. Deletes mark bitsets until Segment Merge',
          activeLines: [4],
          narrative: 'Just like LSM SSTables, Lucene segments are immutable—deletes/updates set a `.del` bitset until background Segment Merges reclaim space.',
          metrics: [
            { label: 'Durability', value: 'Translog WAL on disk', tone: 'purple' },
            { label: 'Cache Rule', value: 'Leave 50% RAM for OS Page Cache!', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `{ "match": "lsm compaction sharding" }`,
      sandboxGoalTip: 'Notice how Lucene immutable segments behave remarkably like LSM-Tree SSTables!',
      missions: [
        {
          id: 'search-w5-m1',
          kind: 'predict',
          title: 'JVM Heap Rule for Elasticsearch',
          prompt: 'You provision a 64 GB RAM server for an Elasticsearch data node. How much RAM should you allocate to the JVM Heap (`-Xmx`)?',
          code: `Host RAM: 64 GB
Option A: 60 GB JVM Heap
Option B: ~30–31 GB JVM Heap (<= 50% RAM & under Compressed OOPs limit)
Option C: 2 GB JVM Heap`,
          options: [
            'Option B (~30 GB) — leaves 50% RAM for OS Filesystem Cache (where Lucene segments live!) and stays below the ~32 GB Compressed OOPs threshold',
            'Option A (60 GB) — JVM needs almost all RAM',
            'Option C (2 GB) — heap doesn’t matter',
            'Set heap to 64 GB exactly',
          ],
          correctIndex: 0,
          explanation: 'Lucene relies heavily on the OS Filesystem Page Cache—never starve the OS or cross the ~32 GB JVM Compressed OOPs pointer boundary!',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-search-5',
        name: 'FromSize the Coordinator Crusher',
        title: 'Exploder of Deep Pages',
        flavor: 'OOMs coordinator nodes with `from: 50000` and swamps disks with 1-second refresh segments.',
        xpReward: 215,
        shields: [
          {
            id: 'bs-sr5-1',
            name: 'Deep Pagination Shield',
            category: 'Correctness',
            prompt: 'What is the modern Elasticsearch pattern for consistent deep pagination past 10,000 hits?',
            options: [
              'Point in Time (PIT) + `search_after` cursor (passing the last hit’s sort tiebreaker values)',
              'Raise `index.max_result_window` to 5,000,000',
              'Run `MATCH *` with `OFFSET`',
              'Use 1,000 shards',
            ],
            correctIndex: 0,
            explanation: 'PIT pins a consistent segment snapshot while `search_after` jumps directly past the previous cursor in constant memory.',
          },
          {
            id: 'bs-sr5-2',
            name: 'Bulk Indexing Shield',
            category: 'Edge Cases',
            prompt: 'You need to reindex 50M documents quickly. Which two settings speed up initial bulk indexing most?',
            options: [
              'Temporarily set `refresh_interval: "-1"` and `number_of_replicas: 0`, then restore them after the load finishes',
              'Set `refresh_interval: "10ms"` and 5 replicas',
              'Disable `_id`',
              'Send 1 document per HTTP request',
            ],
            correctIndex: 0,
            explanation: 'Skipping per-second segment refreshes and duplicate replica indexing during initial bulk backfill boosts throughput 3x–8x!',
          },
          {
            id: 'bs-sr5-3',
            name: 'Oversharding Shield',
            category: 'Scale & Internals',
            prompt: 'Why is creating 500 tiny 10 MB shards a major anti-pattern in Elasticsearch?',
            options: [
              'Every shard consumes JVM heap metadata, file handles, and thread-pool queues; target ~10–50 GB per shard instead!',
              'Small shards cannot be searched',
              'Lucene rejects shards under 1 GB',
              'More shards always means faster search',
            ],
            correctIndex: 0,
            explanation: 'Oversharding wastes heap RAM and degrades BM25 IDF accuracy; aim for 10–50 GB per shard and use ILM rollover!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sr-5a',
          trackId: 'search',
          worldId: 'search-segments-refresh',
          question: 'Why should Elasticsearch JVM heap NEVER exceed ~50% of host RAM (or ~31 GB)?',
          answer: 'Lucene relies on OS Page Cache to keep immutable segments fast in RAM, and crossing ~32 GB disables JVM Compressed OOPs (wasting memory on 64-bit pointers).',
          memoryHook: '50% JVM (max ~31 GB) + 50% OS Page Cache = happy Lucene!',
        },
      ],
      codex: [
        {
          heading: 'Lucene Internals & Cluster Sizing',
          summary: 'Keep heaps healthy and shards right-sized.',
          bullets: [
            'Target 10–50 GB per shard; use ILM Rollover instead of thousands of tiny daily indexes.',
            'Cap JVM heap at 50% of RAM and <= ~31 GB (Compressed OOPs).',
            'Use PIT + `search_after` for deep pagination instead of raising `max_result_window`.',
          ],
        },
      ],
    },
    {
      id: 'search-architecture-scale',
      trackId: 'search',
      order: 6,
      tier: 3,
      name: 'Zero-Downtime Aliases, Sharding & Search Architecture',
      subtitle: 'Blue/Green Reindex Aliases, Routing Keys, CDC Sync & Hot-Warm-Cold Tiering',
      summary:
        'Never treat Search as your sole system of record! Master zero-downtime reindexing with **Aliases**, tenant **Routing Keys** to avoid scatter-gather, and **Hot-Warm-Cold** ILM tiering to cut storage bills by 70%.',
      archetype3D: 'vector-hnsw',
      accentColor: '#818cf8',
      simulatorCode: `// Zero-Downtime Schema Migration with Aliases:
1. App always queries alias "products_live" -> points to "products_v1"
2. Create "products_v2" with updated analyzer / vector dims
3. Reindex v1 -> v2 + catch up CDC stream
4. Atomic alias swap: remove v1, add v2 (ZERO downtime!)`,
      simulatorSteps: [
        {
          id: 'sa1',
          title: '1. Atomic Alias Swap gives zero-downtime mapping changes',
          activeLines: [2, 3, 4, 5],
          narrative: 'You cannot change an existing field’s mapping type in-place in Elasticsearch—Aliases let you swap `products_v1 -> products_v2` atomically in 1 millisecond!',
          metrics: [
            { label: 'Downtime', value: '0 ms (Atomic Swap)', tone: 'emerald' },
            { label: 'Rollback', value: 'Instant alias revert', tone: 'cyan' },
          ],
          visualCue: 'hnsw-top',
        },
        {
          id: 'sa2',
          title: '2. Custom `_routing` isolates multi-tenant queries',
          activeLines: [2],
          narrative: 'Passing `routing: tenantId` hashes all of a tenant’s docs to 1 shard—cutting search fan-out from 20 shards down to 1!',
          metrics: [
            { label: 'Default Fan-Out', value: 'All shards queried', tone: 'amber' },
            { label: 'Routed Query', value: '1 Shard (20x throughput!)', tone: 'emerald' },
          ],
          visualCue: 'hnsw-bottom',
        },
        {
          id: 'sa3',
          title: '3. Hot-Warm-Cold ILM slashes observability cost',
          activeLines: [1],
          narrative: 'Keep last 7 days on fast NVMe Hot nodes, roll to Warm SSD + `forcemerge(1)`, and freeze older logs to S3 Searchable Snapshots!',
          metrics: [
            { label: 'Hot Tier', value: 'NVMe (Writes + Active Queries)', tone: 'rose' },
            { label: 'Cold/Frozen', value: 'S3 Object Store (70% savings)', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `{ "hybrid": "postgresql btree mvcc", "size": 3 }`,
      sandboxGoalTip: 'Remember: Pair a durable primary DB (Postgres/DynamoDB) with CDC into Search/Vector for clean, rebuildable search indexes!',
      missions: [
        {
          id: 'search-w6-m1',
          kind: 'wire-order',
          title: 'Zero-Downtime Mapping Migration',
          prompt: 'You need to change `price` from `text` to `scaled_float` and update embedding dimensions with zero downtime. Order the steps!',
          items: [
            { id: 'create', label: 'Create `products_v2` index', detail: 'Define corrected mappings & HNSW dims' },
            { id: 'reindex', label: 'Reindex + CDC Dual-Sync', detail: 'Backfill v1 -> v2 and stream live updates' },
            { id: 'verify', label: 'Verify counts & canary queries', detail: 'Confirm parity on v2' },
            { id: 'swap', label: 'Atomic `_aliases` Swap', detail: 'Point `products_live` from v1 -> v2 in 1 call' },
          ],
          correctOrder: ['create', 'reindex', 'verify', 'swap'],
          explanation: 'Alias-backed blue/green reindexing is mandatory for zero-downtime search schema evolution!',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-search-6',
        name: 'Overshard Omega',
        title: 'Architect of Cluster State',
        flavor: 'Breaks live apps with in-place mapping errors and bankrupts teams storing 2-year logs on NVMe.',
        xpReward: 245,
        shields: [
          {
            id: 'bs-sr6-1',
            name: 'System-of-Record Shield',
            category: 'Correctness',
            prompt: 'Why do most production architectures keep PostgreSQL/DynamoDB as System of Record and sync to Elasticsearch/Vector DB via CDC?',
            options: [
              'Search indexes are optimized for retrieval & frequently rebuilt (new analyzers/embedding models), not multi-row ACID durability',
              'Elasticsearch cannot persist to disk',
              'Search DBs cannot store JSON',
              'CDC makes queries slower',
            ],
            correctIndex: 0,
            explanation: 'Whenever you upgrade an embedding model (e.g. v2 -> v3) or analyzer, you re-embed and reindex cleanly from your durable primary store!',
          },
          {
            id: 'bs-sr6-2',
            name: 'Routing Skew Shield',
            category: 'Edge Cases',
            prompt: 'You route documents by `tenant_id` across 12 shards, and one giant Enterprise tenant generates 60% of all docs. What happens?',
            options: [
              'That tenant creates a Hot Shard; isolate giant tenants into dedicated indexes or use `routing_partition_size > 1`!',
              'Elasticsearch auto-splits the single tenant across all 12 shards',
              'Routing ignores large tenants',
              'RAM usage drops',
            ],
            correctIndex: 0,
            explanation: 'Small tenants share routed shards; whale tenants belong in their own dedicated index or multi-shard partition!',
          },
          {
            id: 'bs-sr6-3',
            name: 'Forcemerge Rule Shield',
            category: 'Scale & Internals',
            prompt: 'When is it safe and beneficial to run `_forcemerge?max_num_segments=1` on an Elasticsearch index?',
            options: [
              'ONLY on read-only rolled-over Warm/Cold indexes (never on actively written Hot indexes!)',
              'Every 60 seconds on active Hot write indexes',
              'Before creating mappings',
              'Never—forcemerge deletes documents',
            ],
            correctIndex: 0,
            explanation: 'Forcemerging an active write index causes massive I/O thrashing and huge unmergeable segments; run it only once an index becomes read-only.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sr-6a',
          trackId: 'search',
          worldId: 'search-architecture-scale',
          question: 'How do you change an existing Elasticsearch field’s mapping type with ZERO downtime?',
          answer: 'Always address indexes via an Alias (`live`), create a new versioned index (`v2`) with the new mapping, backfill + CDC sync, and atomically swap the alias.',
          memoryHook: 'App talks to Alias -> build v2 -> atomic swap -> zero downtime!',
        },
      ],
      codex: [
        {
          heading: 'Zero-Downtime Search Operations',
          summary: 'Aliases, tenant routing & Hot-Warm-Cold ILM.',
          bullets: [
            'Always read/write through Index Aliases so mapping or embedding-model upgrades swap atomically.',
            'Treat Search/Vector as a rebuildable derived index fed by durable CDC.',
            'Run `_forcemerge` ONLY on read-only rolled-over Warm/Cold shards.',
          ],
        },
      ],
    },
  ],
  crises: [
    {
      id: 'cr-sr-1',
      trackId: 'search',
      severity: 'SEV-1',
      title: 'Elasticsearch Cluster Red: Mapping Explosion!',
      symptom: 'User-submitted custom metadata fields created 28,000 dynamic fields inside `events`.',
      metricAlert: 'Cluster State: 480 MB · Master election timeouts',
      options: [
        'Use a `flattened` field or key/value nested array + set `dynamic: "strict"` and reindex via alias',
        'Double JVM Heap to 60 GB',
        'Set `refresh_interval: "100ms"`',
        'Add 500 more shards',
      ],
      correctIndex: 0,
      resolutionNote: 'Prevent unbounded dynamic field creation with `flattened` or strict mappings.',
    },
    {
      id: 'cr-sr-2',
      trackId: 'search',
      severity: 'SEV-1',
      title: 'RAG Returns 0 Results for Small Enterprise Tenants!',
      symptom: 'Vector search fetches global `topK=10` and post-filters `tenant_id = $1`.',
      metricAlert: 'Empty RAG answers: 34% of requests',
      options: [
        'Switch from post-filtering to Pre-Filtered HNSW (metadata filter applied during graph traversal)',
        'Increase embedding dimensions to 4096',
        'Remove cosine similarity',
        'Set `k=1`',
      ],
      correctIndex: 0,
      resolutionNote: 'Pre-filtering during HNSW traversal ensures small tenants always get full top-K relevant hits.',
    },
    {
      id: 'cr-sr-3',
      trackId: 'search',
      severity: 'SEV-1',
      title: 'Coordinator Nodes Crashing With OutOfMemoryError!',
      symptom: 'A web scraper paginates `from: 80000, size: 50` across a 20-shard index.',
      metricAlert: '1.6M docs buffered per request on coordinator',
      options: [
        'Enforce `max_result_window: 10000` and migrate deep pagination to PIT + `search_after`',
        'Increase `from` limit to 1,000,000',
        'Switch to `text` fields',
        'Run `_forcemerge` on the hot index',
      ],
      correctIndex: 0,
      resolutionNote: '`search_after` + Point-In-Time keeps memory O(size) regardless of page depth.',
    },
    {
      id: 'cr-sr-4',
      trackId: 'search',
      severity: 'SEV-2',
      title: 'Exact SKU Searches (`SKU-9042X`) Missing Top Results!',
      symptom: 'App switched 100% to pure dense vector search and dropped BM25.',
      metricAlert: 'SKU lookup conversion dropped 41%',
      options: [
        'Deploy Hybrid Search combining BM25 lexical + Vector kNN via Reciprocal Rank Fusion (RRF)',
        'Remove all numbers from SKUs',
        'Disable analyzers',
        'Lower `efSearch` to 5',
      ],
      correctIndex: 0,
      resolutionNote: 'Hybrid Search gives both exact alphanumeric SKU precision (BM25) and semantic recall (Vector)!',
    },
    {
      id: 'cr-sr-5',
      trackId: 'search',
      severity: 'SEV-2',
      title: 'Filter Cache Hit Rate Stuck at 0%!',
      symptom: 'Dashboard filters `timestamp >= "now-1h"` with exact millisecond timestamps on every request.',
      metricAlert: 'Filter cache evictions: 100%',
      options: [
        'Round date math (`now-1h/m`) and place it inside `bool.filter`',
        'Move timestamp into `bool.must`',
        'Disable `_routing`',
        'Switch to `dense_vector`',
      ],
      correctIndex: 0,
      resolutionNote: 'Rounding date math to minutes lets thousands of concurrent queries share one cached bitset.',
    },
    {
      id: 'cr-sr-6',
      trackId: 'search',
      severity: 'SEV-1',
      title: 'GC Pause Storms After Raising JVM Heap to 48 GB!',
      symptom: 'Ops raised `-Xmx` from 30 GB to 48 GB on a 64 GB host—latency got WORSE!',
      metricAlert: 'GC pauses: 8s · OS Page Cache starved',
      options: [
        'Lower JVM heap back to ~30–31 GB (below Compressed OOPs ~32 GB threshold, freeing 50% RAM for OS Page Cache)',
        'Raise JVM heap to 62 GB',
        'Delete all aliases',
        'Turn off Translog',
      ],
      correctIndex: 0,
      resolutionNote: 'Crossing ~32 GB disables JVM Compressed OOPs AND starves Lucene’s OS Page Cache!',
    },
  ],
};
