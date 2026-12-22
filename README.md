# DBGame — Multi-Database Mastery Arcade

A 3D-visualized, 100% static, local-first gamified learning platform covering **6 major database paradigms** from foundational syntax to senior storage-engine internals and distributed scale — with **dedicated standalone landing pages and direct shareable links for every database**.

## Separate Landing Pages (Direct Links)

Once deployed to GitHub Pages (`https://anil0225.github.io/DBGame/`), every database has its own clean, bookmarkable landing page and theme while sharing unified local-first XP, streaks, SM-2 recall, and cross-device snapshots:

| Database Realm | Direct Path | Live In-Browser Sandbox | Core Mastery Arc (Tier 1 → Tier 3) |
| :--- | :--- | :--- | :--- |
| **DBGame Hub** | `/` | Overview & Polyglot Compass | Global XP, Rank, Recall Deck & Direct Links |
| **SQL & Relational Forge** | `/sql/` | Real **SQLite WASM (`sql.js`)** + Auto `EXPLAIN QUERY PLAN` | Execution Order, Joins, Window Functions/CTEs, B-Tree Indexes, MVCC/VACUUM, Partitioning & Cursor Pagination |
| **Redis Citadel** | `/redis/` | **In-Browser Redis 7 CLI** (45+ commands + live Keyspace & TTLs) | Core Structures, Sorted Sets/HyperLogLog, Caching Patterns & Eviction, Streams & Consumer Groups, Pipelines/MULTI/Lua, Persistence & 16,384-Slot Cluster |
| **MongoDB Document Vault** | `/mongodb/` | **In-Browser MongoDB Query & Aggregation Pipeline Engine** | Embed vs Reference, Multikey & `$elemMatch`, Aggregation Pipelines, ESR Compound Indexes, Replica Sets (`w:"majority"`), Sharding & Targeted Routing |
| **NoSQL Scale Foundry** | `/nosql/` | **Single-Table + Partition Ring & RCU/WCU Engine** | PK/SK Access Patterns, Single-Table & Sparse GSIs, Consistent Hashing & Write Sharding, LSM-Tree/SSTables/Tombstones, Quorum Math (`R+W>N`), CDC Streams & Global Tables |
| **Graph Nexus** | `/graph/` | **In-Browser Property Graph & Cypher Engine** | Index-Free Adjacency, Variable Paths & `shortestPath`, Fraud Rings & Recs, Safe `MERGE` & `PROFILE`, PageRank/Louvain/GraphRAG, Page Cache & Causal Scaling |
| **Search & Vector Observatory** | `/search/` | **Inverted Index + Analyzer + BM25 + HNSW Vector & Hybrid RRF** | Text Analyzers & `text` vs `keyword`, BM25 & Filter Caching, HNSW Vector Search & Quantization, Hybrid RRF RAG, Lucene Segments & `search_after`, Zero-Downtime Aliases |

## Gamified Mastery Loop (Per Database)
- **36 Playable Worlds** (6 per database across Tier 1 Foundations, Tier 2 Production Mastery, Tier 3 Internals & Scale).
- **Procedural 3D Engine Visualizers (Three.js)**: Interactive orbitable 3D B-Trees, MVCC Snapshot timelines, Redis memory rings, Consistent Hash Rings, MongoDB Pipelines, LSM-Tree SSTable pyramids, Graph adjacency constellations, Inverted Index postings beams, and multi-layer HNSW Vector planes (with `3D: ULTRA / LITE` toggle).
- **5 Interactive Mission Types**: Live Sandbox Query Verification, Predict Output, Fill-in-the-Blank, Bug-Fix, and Pipeline Wire-Order.
- **36 Three-Shield Boss Arenas**: Shatter *Correctness*, *Edge Cases*, and *Scale & Internals* shields to master each world.
- **60s Production Crisis Blitz**: Rapid-fire SEV-1 / SEV-2 outage triage per database with combo multipliers.
- **SM-2 Spaced Repetition + Cheat Codex**: Memory hooks, due review badges, Mastery Radar, and 1-click Markdown Cheat Codex export.
- **Portable Cross-Device Sync**: Shared `localStorage` across all 7 pages plus checksum-verified `.json` export and compact `DBG1:...` sync codes with **Smart Merge**.

## Local Development

```bash
npm install
npm run dev
```

Open:
- Hub: `http://localhost:5173/`
- SQL: `http://localhost:5173/sql/`
- Redis: `http://localhost:5173/redis/`
- MongoDB: `http://localhost:5173/mongodb/`
- NoSQL (DynamoDB / Cassandra): `http://localhost:5173/nosql/`
- Graph (Neo4j / Cypher): `http://localhost:5173/graph/`
- Search & Vector: `http://localhost:5173/search/`

## Tests & Production Build

```bash
npm test
npm run build
```

## Deploy to GitHub Pages
1. Push to `main`.
2. In **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**.
3. `.github/workflows/deploy.yml` runs all tests, builds the multi-page static bundle into `dist/`, and publishes all 7 entrypoints cleanly to GitHub Pages.
