# DBGame Architecture

DBGame uses a **Vite Multi-Page Static Architecture (MPA)** powered by one shared React + TypeScript + Three.js engine so that every database has its own standalone landing page URL, `<title>`, metadata, and accent theme — with zero GitHub Pages 404 refresh issues and shared `localStorage` persistence.

```mermaid
flowchart TD
    subgraph Pages["7 Static HTML Entrypoints (GitHub Pages Friendly)"]
      Hub["/ (index.html -> HubApp)"]
      SQL["/sql/ (sql/index.html -> TrackApp('sql'))"]
      Redis["/redis/ (redis/index.html -> TrackApp('redis'))"]
      Mongo["/mongodb/ (mongodb/index.html -> TrackApp('mongodb'))"]
      NoSQL["/nosql/ (nosql/index.html -> TrackApp('nosql'))"]
      Graph["/graph/ (graph/index.html -> TrackApp('graph'))"]
      Search["/search/ (search/index.html -> TrackApp('search'))"]
    end

    Pages --> Shell["Shared UI Shell (TopBar, TrackLandingHero, WorldWorkspace, Modals)"]
    Shell --> Sim["Engine3DStage (Procedural Three.js 3D Internals)"]
    Shell --> Missions["MissionRunner (Predict, Fill-Blank, Bug-Fix, Wire-Order, Live Query)"]
    Shell --> Boss["BossArena (3-Shield Encounters)"]
    Shell --> Sandbox["SandboxPanel -> 6 In-Browser Engines"]

    Sandbox --> S1["sqlSandbox (sql.js WASM)"]
    Sandbox --> S2["redisSandbox (45+ Redis Cmds)"]
    Sandbox --> S3["mongoSandbox (find + aggregate)"]
    Sandbox --> S4["nosqlSandbox (PK/SK + GSI + Ring)"]
    Sandbox --> S5["graphSandbox (Cypher + BFS)"]
    Sandbox --> S6["searchSandbox (BM25 + HNSW + RRF)"]

    Store["useGameStore (Shared localStorage + SM-2 + DBG1 Snapshots)"] -.-> Pages & Shell & Sandbox
```

## Key Design Choices
1. **True Separate URLs via Vite MPA (`base: './'`)**: Vite builds `dist/index.html` and `dist/<db>/index.html` with relative `../assets/...` asset paths, so every URL works identically on `localhost`, custom root domains, and GitHub Pages project subpaths (`/DBGame/sql/`).
2. **Zero-Backend Execution**: SQL executes via bundled `sql.js` WebAssembly (`sql-wasm.wasm?url`), while Redis, MongoDB, DynamoDB/Cassandra, Cypher Graph, and BM25/HNSW Vector Search run deterministic, stateful in-browser TypeScript engines.
3. **Shared Local-First State**: Because all 7 pages share the same origin, `localStorage` automatically unifies XP, levels, streaks, world mastery, and SM-2 schedules across every database realm.
