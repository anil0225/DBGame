import { TrackId } from '../types/game';

export interface RealmStoryChapter {
  trackId: TrackId;
  chapterBadge: string;
  chapterTitle: string;
  citadelName: string;
  crisisThreat: string;
  bannerArtFile: string;
  narratorName: string;
  narratorTitle: string;
  openingBeats: string[];
  companionQuip: string;
  missionObjective: string;
  bossBanter: {
    intro: string;
    onCrack: string;
    onDeflect: string;
    onDefeat: string;
  };
}

export function resolveArtUrl(fileName: string, isNestedPage: boolean): string {
  return `${isNestedPage ? '../' : './'}art/${fileName}`;
}

export const REALM_STORIES: Record<TrackId, RealmStoryChapter> = {
  sql: {
    trackId: 'sql',
    chapterBadge: 'Chronicle I · The Relational Forge',
    chapterTitle: 'The Fracture of the B-Tree Vaults',
    citadelName: 'Citadel of Relational Order',
    crisisThreat: 'Rogue sequential scans and idle-in-transaction ghosts are starving the ledger vaults.',
    bannerArtFile: 'realm-sql.jpg',
    narratorName: 'Kael',
    narratorTitle: 'The Data Sovereign',
    openingBeats: [
      'Every bank ledger, checkout flow, and enterprise truth rests on the obsidian pillars of the Relational Forge. Yet the Entropy Cascade has poisoned its planners with unindexed full-table scans and NULL-blind filters.',
      'We descend from declarative SQL foundations through Window Analytics and B-Tree indexing, all the way into MVCC snapshot timelines and billion-row partitioning. Restore every vault and shatter the guardians blocking production.',
    ],
    companionQuip:
      'Schema-7 online! Watch closely when we run real SQLite WASM queries—I’ll flash the live EXPLAIN QUERY PLAN beneath every result so you can catch SeqScans red-handed!',
    missionObjective: 'Re-forge B-Tree precision, master MVCC concurrency, and defeat Monolith Prime.',
    bossBanter: {
      intro: 'Step forward, Sovereign! Let us see if your queries survive three-valued logic and 50 million unindexed rows.',
      onCrack: 'Impossible! A sargable index seek sliced straight through my outer barrier!',
      onDeflect: 'Hah! Your query fell into my sequential scan trap—watch your IOPS burn!',
      onDefeat: 'My locks... shattered. The Relational Forge belongs to you, Sovereign!',
    },
  },
  redis: {
    trackId: 'redis',
    chapterBadge: 'Chronicle II · The Plasma Citadel',
    chapterTitle: 'Storm Over the Sub-Millisecond Ring',
    citadelName: 'The Velocity Citadel of Redis',
    crisisThreat: 'Blocking KEYS * storms and synchronized TTL avalanches threaten to melt the origin core.',
    bannerArtFile: 'realm-redis.jpg',
    narratorName: 'Kael',
    narratorTitle: 'The Data Sovereign',
    openingBeats: [
      'Speed is life inside the Redis Citadel—every command races through a single razor-sharp event loop at microsecond velocity. One careless O(N) command freezes an entire civilization of microservices.',
      'Wield compact Hashes, Skiplist Sorted Sets, 12 KB HyperLogLogs, durable Streams, atomic Lua scripts, and 16,384-slot Cluster hash tags to keep the plasma conduits surging.',
    ],
    companionQuip:
      'Heads up! Every command you type in my live Redis CLI mutates the real keyspace in memory—watch TTLs tick and test `SET ... NX EX` locks firsthand!',
    missionObjective: 'Defend the event loop, stop the Cache Stampede, and conquer Splitbrain the Shard Lord.',
    bossBanter: {
      intro: 'One slow command and your single-threaded lane freezes solid. Dare to challenge microsecond physics?',
      onCrack: 'Argh! Atomic Lua and O(1) structures tore right through my cache barrier!',
      onDeflect: 'Thundering Herd unleashed! Every miss slams your origin database!',
      onDefeat: 'Latency restored to 0.2ms... the Plasma Citadel hums in your command!',
    },
  },
  mongodb: {
    trackId: 'mongodb',
    chapterBadge: 'Chronicle III · The Emerald Vault',
    chapterTitle: 'Labyrinth of Shifting Documents',
    citadelName: 'The WiredTiger Emerald Vault',
    crisisThreat: '16 MB unbounded arrays and blocking memory sorts are tearing the sharded chunks apart.',
    bannerArtFile: 'realm-mongodb.jpg',
    narratorName: 'Kael',
    narratorTitle: 'The Data Sovereign',
    openingBeats: [
      'Deep beneath the Emerald Vault, nested JSON aggregates flow through glowing hexagonal pipelines. Flexibility is a double-edged blade: embed wisely and reads complete in one atomic disk seek; embed carelessly and 16 MB BSON ceilings shatter your writes.',
      'Command the ESR compound index law, sculpt multi-stage Aggregation Pipelines, lock in `w: "majority"` durability, and defeat Scatter-Gather Colossus.',
    ],
    companionQuip:
      'Remember the golden chant in the Emerald Vault: Equality → Sort → Range! Run live `aggregate()` pipelines anytime to inspect every transformation stage!',
    missionObjective: 'Balance embedding vs referencing, enforce ESR indexes, and shatter Scatter-Gather Colossus.',
    bossBanter: {
      intro: 'Unbounded arrays and unindexed $lookups will drown your WiredTiger RAM in seconds!',
      onCrack: 'No! An ESR compound index bypassed my blocking SORT dome!',
      onDeflect: 'COLLSCAN triggered! Your working set is evicted from memory!',
      onDefeat: 'Chunks balanced, oplog majority confirmed... the Emerald Vault bows to you!',
    },
  },
  nosql: {
    trackId: 'nosql',
    chapterBadge: 'Chronicle IV · The Orbital Foundry',
    chapterTitle: 'Fury of the Molten Hash Ring',
    citadelName: 'The Petabyte Scale Foundry',
    crisisThreat: 'Hot partition keys and tombstone avalanches are throttling the planetary token ring.',
    bannerArtFile: 'realm-nosql.jpg',
    narratorName: 'Kael',
    narratorTitle: 'The Data Sovereign',
    openingBeats: [
      'When tables stretch across continents and petabytes, ad-hoc joins vanish. Here in the Scale Foundry, access patterns are carved into Partition and Sort Keys before the first byte is written.',
      'Master Single-Table Item Collections, salt hot write keys across virtual shards, peer inside blazing LSM-Tree Memtables and SSTables, and balance `R + W > N` Quorum math.',
    ],
    companionQuip:
      'Try running a `SCAN` vs a `QUERY PK=...` in our live Partition Ring sandbox—watch my telemetry flag the exact hash token, shard node, and RCU bill!',
    missionObjective: 'Eliminate hot partitions, master LSM-Tree compaction, and defeat Dualwrite the Desynced.',
    bossBanter: {
      intro: 'Every unkeyed scan feeds my RCU furnace! Let us see your single partition survive 50,000 writes/sec!',
      onCrack: 'Salted write sharding?! My hot-partition shield fractured instantly!',
      onDeflect: 'ProvisionedThroughputExceeded! Your retries are amplifying the storm!',
      onDefeat: 'Quorum overlap achieved... the planetary hash ring spins in perfect equilibrium!',
    },
  },
  graph: {
    trackId: 'graph',
    chapterBadge: 'Chronicle V · The Astral Nexus',
    chapterTitle: 'Web of Hidden Syndicates',
    citadelName: 'The Celestial Graph Nexus',
    crisisThreat: 'Synthetic fraud rings and unbounded supernode storms lurk 4 hops deep in the constellation.',
    bannerArtFile: 'realm-graph.jpg',
    narratorName: 'Kael',
    narratorTitle: 'The Data Sovereign',
    openingBeats: [
      'In the Astral Nexus, relationships are not slow join tables—they are living light bridges wired directly between nodes via Index-Free Adjacency. Hidden fraud syndicates and multi-hop truths reveal themselves in milliseconds to those who speak Cypher.',
      'Trace bidirectional `shortestPath` beams, expose shared-device wash traders, harness PageRank & Louvain communities, and architect GraphRAG.',
    ],
    companionQuip:
      'Psst—Viktor and Zara are moving $9,800 in a circle right inside our live Cypher graph! Run a 2-hop `:USES_DEVICE` pattern in the sandbox to catch them red-handed!',
    missionObjective: 'Expose the fraud syndicate, guard against supernodes, and vanquish MinCut the Partitioner.',
    bossBanter: {
      intro: 'Follow one unbounded `*` path into my supernode labyrinth and your heap will never return!',
      onCrack: 'Bidirectional BFS?! You sliced straight across my constellation in 2 hops!',
      onDeflect: 'Cartesian product unleashed! Billions of disconnected pairs overwhelm your planner!',
      onDefeat: 'Every hidden edge illuminated... you command the Celestial Graph Nexus!',
    },
  },
  search: {
    trackId: 'search',
    chapterBadge: 'Chronicle VI · The Prism Observatory',
    chapterTitle: 'Convergence of Lexicon & Vector Space',
    citadelName: 'The Search & Vector Observatory',
    crisisThreat: 'Mapping explosions, post-filtering voids, and uncalibrated RAG scores blind the observatory.',
    bannerArtFile: 'realm-search.jpg',
    narratorName: 'Kael',
    narratorTitle: 'The Data Sovereign',
    openingBeats: [
      'High above the Dataverse stands the Prism Observatory, where raw human language fractures through Text Analyzers into Inverted Index postings—and dense neural vectors chart invisible continents of meaning across multi-layer HNSW graphs.',
      'Master BM25 relevance, cached Filter bitsets, quantized HNSW traversal, Reciprocal Rank Fusion (RRF) Hybrid RAG, and zero-downtime Alias swaps.',
    ],
    companionQuip:
      'Try querying `"fast in-memory cache eviction"` in kNN mode WITHOUT even typing the word "Redis"—watch our live Vector engine nail the Redis doc at #1!',
    missionObjective: 'Fuse BM25 precision with HNSW semantic recall and defeat Overshard Omega.',
    bossBanter: {
      intro: 'Pure keywords miss meaning; pure vectors miss exact SKUs! Can your retrieval funnel survive both?',
      onCrack: 'Reciprocal Rank Fusion! Lexical and semantic beams shattered my relevance barrier!',
      onDeflect: 'Post-filtering void! Zero hits returned for your tenant!',
      onDefeat: 'Aliases swapped with zero downtime... the Prism Observatory shines crystal clear!',
    },
  },
};
