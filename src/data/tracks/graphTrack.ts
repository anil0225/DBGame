import { TrackCurriculum } from '../../types/game';
import { TRACKS_META } from '../tracksMeta';

export const GRAPH_TRACK: TrackCurriculum = {
  meta: TRACKS_META.graph,
  starterSamples: [
    {
      label: 'Find Purchases (1-Hop)',
      query: `MATCH (u:User)-[:PURCHASED]->(p:Product) RETURN u.name, p.name`,
    },
    {
      label: 'Fraud Ring: Shared Device Detection',
      query: `MATCH (a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User) RETURN a.name, d.name, b.name`,
    },
    {
      label: 'Shortest Path Between Users',
      query: `MATCH p = shortestPath((a:User {name:"Ada"})-[:FOLLOWS*..4]->(b:User {name:"Priya"})) RETURN p`,
    },
    {
      label: 'Friends of Friends (2-Hop)',
      query: `MATCH (u:User {name:"Ada"})-[:FOLLOWS*1..2]->(f:User) RETURN u.name, f.name`,
    },
  ],
  worlds: [
    {
      id: 'graph-property-model',
      trackId: 'graph',
      order: 1,
      tier: 1,
      name: 'Property Graphs & Index-Free Adjacency',
      subtitle: 'Nodes, Labels, Directed Relationships, Properties & O(1) pointer-chasing',
      summary:
        'Why do 5-hop relational JOINs explode into seconds while Neo4j traverses 5 hops in 2 milliseconds? **Index-Free Adjacency** stores direct physical pointers between connected nodes—making traversal cost proportional ONLY to local neighborhood size, not total database size!',
      archetype3D: 'graph-mesh',
      accentColor: '#a78bfa',
      simulatorCode: `// Cypher reads like an ASCII diagram of your domain!
MATCH (u:User {name: "Ada"})-[:FOLLOWS]->(friend:User)
RETURN u.name, friend.name;`,
      simulatorSteps: [
        {
          id: 'g1',
          title: '1. Anchor lookup finds starting node',
          activeLines: [2],
          narrative: 'A label index jumps straight to `(:User {name: "Ada"})` in O(log N) once—this is the ONLY index seek needed!',
          metrics: [
            { label: 'Anchor', value: 'User: Ada (1 seek)', tone: 'cyan' },
            { label: 'Model', value: 'Labeled Property Graph', tone: 'purple' },
          ],
          visualCue: 'graph-anchor',
        },
        {
          id: 'g2',
          title: '2. Index-Free Adjacency hops physical pointers',
          activeLines: [2],
          narrative: 'Each node stores a direct pointer to its outgoing `:FOLLOWS` edges—every hop is O(1) pointer chasing regardless of whether the DB has 1K or 1B nodes!',
          metrics: [
            { label: 'SQL 5-Hop JOIN', value: 'O(N log N) index lookups', tone: 'rose' },
            { label: 'Graph 5-Hop', value: 'O(local degree) ~2ms!', tone: 'emerald' },
          ],
          visualCue: 'graph-hop',
        },
        {
          id: 'g3',
          title: '3. Relationships are first-class citizens with properties',
          activeLines: [3],
          narrative: 'Edges carry types (`:PURCHASED`, `:TRANSFERRED`) AND properties (`amount: 9800`, `since: 2022`)—eliminating join tables completely.',
          metrics: [
            { label: 'Join Tables Needed', value: 'ZERO', tone: 'emerald' },
            { label: 'Direction', value: 'Stored directed, traversable both ways', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MATCH (u:User)-[:PURCHASED]->(p:Product) RETURN u.name, p.name`,
      sandboxGoalTip: 'Run Cypher patterns right here in the browser—try `:FOLLOWS`, `:PURCHASED`, or `:TRANSFERRED`!',
      missions: [
        {
          id: 'graph-w1-m1',
          kind: 'sandbox-query',
          title: 'Live Cypher: Trace Product Purchases',
          prompt: 'Write a Cypher query matching `(u:User)-[:PURCHASED]->(p:Product)` to list every user and the products they purchased.',
          starterQuery: `MATCH (u:User)-[:PURCHASED]->(p:Product) RETURN u.name, p.name`,
          solutionQuery: `MATCH (u:User)-[:PURCHASED]->(p:Product) RETURN u.name, p.name`,
          hint: 'Use `MATCH (u:User)-[:PURCHASED]->(p:Product) RETURN u.name, p.name`.',
          validation: {
            mustContainQueryTokens: ['match', ':purchased', 'product'],
            mustContainOutput: ['Ada', 'NVMe Node', 'Marcus', 'Shard Proxy'],
            mustMatchRowCount: 4,
          },
          explanation: 'All 4 purchase edges traversed directly via pointer adjacency!',
          xp: 90,
        },
        {
          id: 'graph-w1-m2',
          kind: 'predict',
          title: 'Why Graph Beats SQL on Deep Hops',
          prompt: 'Your social network grows from 1 million to 1 billion users. How does the latency of a 4-hop `friends-of-friends` traversal change in Neo4j?',
          code: `MATCH (u:User {id: 42})-[:FOLLOWS*1..4]->(peer:User) RETURN peer`,
          options: [
            'Stays nearly constant—traversal cost depends ONLY on the local neighborhood explored, not total graph size!',
            'Slows down 1,000x linearly with total users',
            'Requires 4 full-table scans',
            'Fails past 3 hops',
          ],
          correctIndex: 0,
          explanation: 'Index-free adjacency turns global table size into a non-factor for local traversals.',
          xp: 75,
        },
      ],
      boss: {
        id: 'boss-graph-1',
        name: 'Joinexplosion Rex',
        title: 'Bane of 6-Way Self-Joins',
        flavor: 'Crushes relational engines whenever queries cross 4+ many-to-many hops.',
        xpReward: 155,
        shields: [
          {
            id: 'bs-gr1-1',
            name: 'Adjacency Shield',
            category: 'Correctness',
            prompt: 'What is "Index-Free Adjacency" in native graph databases like Neo4j?',
            options: [
              'Each node stores direct physical pointers to its adjacent relationships/nodes instead of looking them up in a global B-Tree index on every hop',
              'The database has no indexes at all',
              'Nodes are stored alphabetically',
              'Queries cannot filter by node properties',
            ],
            correctIndex: 0,
            explanation: 'You still use an index to find the starting anchor node—then every subsequent hop is O(1) pointer following!',
          },
          {
            id: 'bs-gr1-2',
            name: 'Relationship Type Shield',
            category: 'Edge Cases',
            prompt: 'Why is modeling `[:FOLLOWS]` and `[:PURCHASED]` as distinct relationship types faster than a single generic `[:CONNECTED {kind: "..."}]` edge?',
            options: [
              'Neo4j groups relationships by type and direction, so traversing `:FOLLOWS` skips `:PURCHASED` edges completely without reading properties!',
              'Generic edges cannot hold properties',
              'Cypher forbids string properties on edges',
              'It makes no difference',
            ],
            correctIndex: 0,
            explanation: 'Specific relationship types act as structural partitions on every node’s adjacency list!',
          },
          {
            id: 'bs-gr1-3',
            name: 'Supernode Shield',
            category: 'Scale & Internals',
            prompt: 'What is a "Supernode" problem in graph databases (e.g., a celebrity with 50M incoming `:FOLLOWS` edges)?',
            options: [
              'Expanding through a node with millions of edges explodes traversal fan-out; mitigate via directional filtering, dense-node indexes, or intermediate bucket nodes',
              'A node with too many string properties',
              'A server with too much RAM',
              'A node with 0 edges',
            ],
            correctIndex: 0,
            explanation: 'Always check degree bounds and avoid unbounded traversals that cross celebrity/hub supernodes.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-gr-1a',
          trackId: 'graph',
          worldId: 'graph-property-model',
          question: 'Why are specific relationship types (`:BOUGHT`, `:VIEWED`) vastly faster than one generic `:INTERACTED {type: "bought"}` edge?',
          answer: 'Native graph stores partition adjacency lists by relationship type & direction, skipping irrelevant edge types without touching edge properties.',
          memoryHook: 'Specific edge verbs = instant structural pruning.',
        },
      ],
      codex: [
        {
          heading: 'Property Graph Modeling',
          summary: 'Nouns are Nodes; Verbs are specific Relationship Types.',
          bullets: [
            'Index starting anchor properties (`CREATE INDEX FOR (u:User) ON (u.email)`).',
            'Use specific relationship types (`:PURCHASED`, `:USES_DEVICE`) rather than generic `:RELATED`.',
            'Guard against Supernodes (millions of edges on 1 hub node).',
          ],
        },
      ],
    },
    {
      id: 'graph-cypher-paths',
      trackId: 'graph',
      order: 2,
      tier: 1,
      name: 'Cypher Variable-Length Paths & ShortestPath',
      subtitle: 'Path patterns `*1..3`, BFS shortestPath, cycle guards & anchor selectivity',
      summary:
        'Express multi-hop supply chains, dependency graphs, and degrees-of-separation in one declarative Cypher line—while bounding max depth so traversals never explode exponentially.',
      archetype3D: 'graph-mesh',
      accentColor: '#c084fc',
      simulatorCode: `MATCH p = shortestPath(
  (a:User {name: "Ada"})-[:FOLLOWS*..4]->(b:User {name: "Priya"})
)
RETURN p;
// Ada -> Marcus -> Priya (2 hops via bidirectional BFS!)`,
      simulatorSteps: [
        {
          id: 'cp1',
          title: '1. Bidirectional BFS expands from both endpoints',
          activeLines: [1, 2],
          narrative: 'Instead of exploring `d^4` paths from Ada alone, `shortestPath` expands from BOTH Ada and Priya until frontiers collide at `d^2`!',
          metrics: [
            { label: 'Search Strategy', value: 'Bidirectional BFS', tone: 'emerald' },
            { label: 'Speedup', value: 'O(b^(d/2)) vs O(b^d)', tone: 'cyan' },
          ],
          visualCue: 'graph-anchor',
        },
        {
          id: 'cp2',
          title: '2. Always cap variable-length hops (`*..4`)',
          activeLines: [2],
          narrative: 'Writing unbounded `[:FOLLOWS*]` on a dense graph can explore millions of paths and OOM the server—always set an upper hop bound!',
          metrics: [
            { label: 'Bound', value: '*..4 (Safe)', tone: 'emerald' },
            { label: 'Unbounded *', value: 'Exponential Danger!', tone: 'rose' },
          ],
          visualCue: 'graph-hop',
        },
        {
          id: 'cp3',
          title: '3. Cycle prevention via Relationship Uniqueness',
          activeLines: [4],
          narrative: 'Cypher automatically ensures no single relationship is traversed twice inside a single `MATCH` pattern—preventing infinite loops in cyclic graphs.',
          metrics: [
            { label: 'Shortest Path', value: 'Ada -> Marcus -> Priya', tone: 'purple' },
            { label: 'Hops', value: '2', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MATCH p = shortestPath((a:User {name:"Ada"})-[:FOLLOWS*..4]->(b:User {name:"Priya"})) RETURN p`,
      sandboxGoalTip: 'Run `shortestPath` or try `MATCH (u:User {name:"Ada"})-[:FOLLOWS*1..2]->(f:User) RETURN u.name, f.name`!',
      missions: [
        {
          id: 'graph-w2-m1',
          kind: 'sandbox-query',
          title: 'Live Cypher: Shortest Path Ada → Priya',
          prompt: 'Find the shortest `:FOLLOWS` path from `Ada` to `Priya` within 4 hops using `shortestPath(...)`.',
          starterQuery: `MATCH p = shortestPath((a:User {name:"Ada"})-[:FOLLOWS*..4]->(b:User {name:"Priya"})) RETURN p`,
          solutionQuery: `MATCH p = shortestPath((a:User {name:"Ada"})-[:FOLLOWS*..4]->(b:User {name:"Priya"})) RETURN p`,
          hint: 'Use `shortestPath((a:User {name:"Ada"})-[:FOLLOWS*..4]->(b:User {name:"Priya"}))`.',
          validation: {
            mustContainQueryTokens: ['shortestpath', 'ada', 'priya'],
            mustContainOutput: ['Ada -> Marcus -> Priya', '2'],
          },
          explanation: 'Found the 2-hop shortest path `Ada -> Marcus -> Priya` using index-free adjacency BFS!',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-graph-2',
        name: 'Infiniteloop the Labyrinth',
        title: 'Keeper of Unbounded Paths',
        flavor: 'OOMs graph servers whenever queries omit hop upper bounds or use Cartesian MATCH clauses.',
        xpReward: 175,
        shields: [
          {
            id: 'bs-gr2-1',
            name: 'Depth Bound Shield',
            category: 'Correctness',
            prompt: 'Why is `MATCH (a)-[:LINKS*]->(b)` dangerous in production?',
            options: [
              'Unbounded variable-length matching explores exponentially many paths across the entire connected component',
              'Cypher does not support `*`',
              'It ignores direction',
              'It only traverses 1 hop',
            ],
            correctIndex: 0,
            explanation: 'Always bound traversals (`*1..4`) or use `shortestPath()` for reachability queries.',
          },
          {
            id: 'bs-gr2-2',
            name: 'Cartesian Product Shield',
            category: 'Edge Cases',
            prompt: 'What happens if you write `MATCH (a:User), (b:Product)` with NO relationship connecting `a` and `b`?',
            options: [
              'A full Cartesian Product (`|User| × |Product|`) is generated—1M users × 100K products = 100 billion rows!',
              'Cypher automatically infers `:PURCHASED`',
              'Returns 0 rows',
              'Only returns 1 pair',
            ],
            correctIndex: 0,
            explanation: 'Never write disconnected comma-separated patterns unless intentionally pairing tiny filtered anchors.',
          },
          {
            id: 'bs-gr2-3',
            name: 'Bidirectional BFS Shield',
            category: 'Scale & Internals',
            prompt: 'Why is `shortestPath((a)-[:KNOWS*..6]->(b))` orders of magnitude faster than `MATCH p=(a)-[:KNOWS*..6]->(b) RETURN p ORDER BY length(p) LIMIT 1`?',
            options: [
              '`shortestPath` stops as soon as bidirectional BFS meets, whereas `MATCH ... ORDER BY` enumerates ALL paths up to length 6 first!',
              '`ORDER BY` cannot sort integers',
              'BFS skips indexes',
              'There is no difference',
            ],
            correctIndex: 0,
            explanation: 'Enumerating all 6-hop paths before taking `LIMIT 1` wastes millions of path expansions!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-gr-2a',
          trackId: 'graph',
          worldId: 'graph-cypher-paths',
          question: 'Why should you use `shortestPath()` instead of `MATCH p=(a)-[*..6]->(b) RETURN p ORDER BY length(p) LIMIT 1`?',
          answer: '`shortestPath()` terminates immediately via bidirectional BFS; `MATCH + ORDER BY` exhaustively enumerates every path up to length 6 first.',
          memoryHook: 'shortestPath stops at first handshake; ORDER BY counts every detour first.',
        },
      ],
      codex: [
        {
          heading: 'Safe Cypher Traversals',
          summary: 'Fast pathfinding with zero runaway memory.',
          bullets: [
            'Always specify upper bounds on variable-length traversals (`*1..3`).',
            'Use `shortestPath()` for minimal-hop queries instead of enumerating + sorting.',
            'Avoid disconnected `MATCH (a), (b)` patterns that trigger Cartesian products.',
          ],
        },
      ],
    },
    {
      id: 'graph-fraud-recs',
      trackId: 'graph',
      order: 3,
      tier: 2,
      name: 'Fraud Rings & Real-Time Recommendations',
      subtitle: 'Shared-device synthetic identity rings, circular money laundering & collaborative filtering',
      summary:
        'Graph databases shine where hidden links reveal intent: detect circular money-laundering cycles (`A -> B -> C -> A`), shared-device fraud rings, and real-time "customers who bought X also bought Y" recommendations in milliseconds.',
      archetype3D: 'graph-mesh',
      accentColor: '#e879f9',
      simulatorCode: `// Fraud Ring: Two distinct accounts sharing the exact same Device!
MATCH (a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User)
WHERE a <> b
RETURN a.name, d.name, b.name;`,
      simulatorSteps: [
        {
          id: 'fr1',
          title: '1. Expand User → Shared Device ← Linked User',
          activeLines: [2],
          narrative: 'Walking out from suspicious accounts to `:Device` and back into other `:User` nodes immediately surfaces Viktor & Zara sharing `iPhone-X99`!',
          metrics: [
            { label: 'Pattern', value: '2-Hop Shared Identity', tone: 'rose' },
            { label: 'Ring Detected', value: 'Viktor <-> Zara', tone: 'amber' },
          ],
          visualCue: 'graph-fraud',
        },
        {
          id: 'fr2',
          title: '2. Circular Transfer Cycle Detection',
          activeLines: [3, 4],
          narrative: 'Adding `-[:TRANSFERRED*2..4]->(a)` catches round-trip wash trading (`Viktor -> Zara -> Viktor`) in <5ms at transaction authorization time!',
          metrics: [
            { label: 'Cycle Found', value: '$9,800 <-> $9,750', tone: 'rose' },
            { label: 'SLA', value: 'Real-time checkout (<15ms)', tone: 'emerald' },
          ],
          visualCue: 'graph-hop',
        },
        {
          id: 'fr3',
          title: '3. Same 2-Hop Triadic Closure powers Recommendations',
          activeLines: [4],
          narrative: '`(me)-[:PURCHASED]->(p)<-[:PURCHASED]-(peer)-[:PURCHASED]->(rec)` recommends `Shard Proxy` to Ada because Marcus also bought `NVMe Node`!',
          metrics: [
            { label: 'Rec Engine', value: 'Collaborative Filtering', tone: 'cyan' },
            { label: 'Suggested', value: 'Shard Proxy for Ada', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MATCH (a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User) RETURN a.name, d.name, b.name`,
      sandboxGoalTip: 'Run the fraud ring pattern to uncover which two high-risk traders share the exact same device!',
      missions: [
        {
          id: 'graph-w3-m1',
          kind: 'sandbox-query',
          title: 'Live Cypher: Catch the Shared-Device Fraud Ring',
          prompt: 'Detect users sharing the same device by matching `(a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User)`.',
          starterQuery: `MATCH (a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User) RETURN a.name, d.name, b.name`,
          solutionQuery: `MATCH (a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User) RETURN a.name, d.name, b.name`,
          hint: 'Use `MATCH (a:User)-[:USES_DEVICE]->(d:Device)<-[:USES_DEVICE]-(b:User) RETURN a.name, d.name, b.name`.',
          validation: {
            mustContainQueryTokens: ['uses_device', 'device'],
            mustContainOutput: ['Viktor', 'Zara', 'iPhone-X99'],
            minResultCount: 2,
          },
          explanation: 'Caught red-handed! Viktor and Zara both operate from `iPhone-X99` while wash-transferring ~$9,800 back and forth!',
          xp: 100,
        },
      ],
      boss: {
        id: 'boss-graph-3',
        name: 'Syndicate Phantom',
        title: 'Master of Synthetic Identities',
        flavor: 'Hides fraud rings 3 hops deep behind shared devices, IPs, and circular transfers.',
        xpReward: 190,
        shields: [
          {
            id: 'bs-gr3-1',
            name: 'Self-Match Shield',
            category: 'Correctness',
            prompt: 'In `(a:User)-[:PURCHASED]->(p)<-[:PURCHASED]-(b:User)`, why do we also guard `WHERE NOT (a)-[:PURCHASED]->(rec)` when generating recommendations?',
            options: [
              'So we don’t recommend products the user already bought (and avoid matching `a = b`)',
              'Because Cypher fails without NOT',
              'To sort alphabetically',
              'To delete old edges',
            ],
            correctIndex: 0,
            explanation: 'Excluding already-purchased items ensures recommendations are strictly novel to the target user.',
          },
          {
            id: 'bs-gr3-2',
            name: 'Symmetry Dedup Shield',
            category: 'Edge Cases',
            prompt: 'Query `(a:User)-[:USES_DEVICE]->(d)<-[:USES_DEVICE]-(b:User)` returns BOTH `(Viktor, Zara)` AND `(Zara, Viktor)`. How do you return each pair once?',
            options: ['Add `WHERE elementId(a) < elementId(b)`', 'Add `LIMIT 1`', 'Remove node labels', 'Use `shortestPath`'],
            correctIndex: 0,
            explanation: 'Breaking symmetry with `elementId(a) < elementId(b)` eliminates mirrored duplicate pairs cleanly.',
          },
          {
            id: 'bs-gr3-3',
            name: 'Real-Time Fraud Shield',
            category: 'Scale & Internals',
            prompt: 'Why anchor a real-time fraud check on the incoming transaction’s specific `User` or `Device` node instead of scanning the whole graph?',
            options: [
              'Local k-hop expansion from 1 anchor runs in ~2–10ms (O(local degree)), meeting synchronous payment SLA!',
              'Global scans are illegal in Cypher',
              'Anchoring disables ACID',
              'Only 1 node can be indexed per DB',
            ],
            correctIndex: 0,
            explanation: 'Online OLTP graph queries always start from a selective indexed anchor and expand locally.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-gr-3a',
          trackId: 'graph',
          worldId: 'graph-fraud-recs',
          question: 'How do you eliminate mirrored duplicate pairs `(A, B)` and `(B, A)` in a symmetric Cypher pattern?',
          answer: 'Add a canonical ordering filter like `WHERE elementId(a) < elementId(b)` (or `a.id < b.id`).',
          memoryHook: 'Compare IDs (`a < b`) to cut symmetric duplicates in half!',
        },
      ],
      codex: [
        {
          heading: 'Fraud Detection & Graph Recommendations',
          summary: 'Turn connected signals into real-time intelligence.',
          bullets: [
            'Shared-identifier rings: `(a)-[:USES_DEVICE|:USES_IP]->(x)<-[:USES_DEVICE|:USES_IP]-(b)`.',
            'Break symmetric duplicates with `WHERE a.id < b.id`.',
            'Anchor real-time checks on the incoming actor node for <10ms latency.',
          ],
        },
      ],
    },
    {
      id: 'graph-schema-indexing',
      trackId: 'graph',
      order: 4,
      tier: 2,
      name: 'Schema Constraints, PROFILE & Query Tuning',
      subtitle: 'Unique constraints, MERGE race traps, eager operators & DB-Hit reduction',
      summary:
        'Even native graph engines stall if you accidentally trigger `NodeByLabelScan` or `Eager` operators during bulk ingestion. Master `PROFILE`, `db hits`, Unique Constraints, and safe `MERGE` patterns.',
      archetype3D: 'graph-mesh',
      accentColor: '#9333ea',
      simulatorCode: `CREATE CONSTRAINT user_id_unique IF NOT EXISTS
  FOR (u:User) REQUIRE u.id IS UNIQUE;

// Safe MERGE: match ONLY on the unique key, set props via ON CREATE!
MERGE (u:User {id: $id})
ON CREATE SET u.name = $name, u.createdAt = timestamp();`,
      simulatorSteps: [
        {
          id: 'gi1',
          title: '1. Unique Constraints prevent duplicate nodes AND index lookups',
          activeLines: [1, 2],
          narrative: 'Without a Unique Constraint on `User(id)`, concurrent `MERGE` calls can create duplicate nodes AND force full label scans!',
          metrics: [
            { label: 'Constraint Bonus', value: 'Auto-creates B-Tree Index', tone: 'emerald' },
            { label: 'Concurrency', value: 'Locks key during MERGE', tone: 'cyan' },
          ],
          visualCue: 'graph-anchor',
        },
        {
          id: 'gi2',
          title: '2. Never put mutable attributes inside MERGE!',
          activeLines: [5, 6],
          narrative: '`MERGE (u:User {id: 1, lastSeen: now})` creates a BRAND-NEW duplicate node every second because `lastSeen` never matches!',
          metrics: [
            { label: 'MERGE Rule', value: 'Put ONLY Identity Key in {}', tone: 'amber' },
            { label: 'Mutable Props', value: 'ON CREATE / ON MATCH SET', tone: 'purple' },
          ],
          visualCue: 'graph-hop',
        },
        {
          id: 'gi3',
          title: '3. Watch `db hits` in PROFILE plans',
          activeLines: [5],
          narrative: '`EXPLAIN` estimates the plan without running; `PROFILE` executes and reports exact `db hits` per operator so you can crush scans!',
          metrics: [
            { label: 'PROFILE', value: 'Exact DB Hits per Stage', tone: 'emerald' },
            { label: 'Red Flag', value: 'Eager / CartesianProduct', tone: 'rose' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MATCH (u:User) WHERE u.risk > 50 RETURN u.name, u.risk`,
      sandboxGoalTip: 'Inspect which nodes have `risk > 50` in the live sandbox!',
      missions: [
        {
          id: 'graph-w4-m1',
          kind: 'bug-fix',
          title: 'Fix the Duplicate-Node MERGE Bug',
          prompt: 'This ingestion script accidentally creates a new duplicate `User` node every time a user updates their `lastLogin` timestamp. Fix line 2!',
          codeLines: [
            '// Upsert user on login event:',
            'MERGE (u:User {id: $id, lastLogin: $now})',
            'RETURN u;',
          ],
          bugLineIndex: 1,
          fixes: [
            { code: 'MERGE (u:User {id: $id}) SET u.lastLogin = $now', label: 'MERGE only on immutable unique key `id`, then SET `lastLogin`', isCorrect: true },
            { code: 'CREATE (u:User {id: $id, lastLogin: $now})', label: 'Replace MERGE with CREATE', isCorrect: false },
            { code: 'MATCH (u:User {id: $id, lastLogin: $now})', label: 'Use MATCH instead', isCorrect: false },
          ],
          explanation: '`MERGE` matches the ENTIRE pattern inside `{...}`—if even one property differs, it inserts a brand-new node! Always `MERGE` on the unique ID only.',
          xp: 85,
        },
      ],
      boss: {
        id: 'boss-graph-4',
        name: 'Mergeling the Duplicator',
        title: 'Spawner of Clone Nodes',
        flavor: 'Multiplies your user nodes by 100x whenever mutable properties sneak into MERGE patterns.',
        xpReward: 190,
        shields: [
          {
            id: 'bs-gr4-1',
            name: 'MERGE Atomicity Shield',
            category: 'Correctness',
            prompt: 'Why is `MERGE (a:User {id:1})-[:FOLLOWS]->(b:User {id:2})` dangerous if `a` and `b` already exist?',
            options: [
              'If the `:FOLLOWS` edge does not exist yet, `MERGE` creates BRAND NEW duplicate `a` and `b` nodes too! Always `MERGE` nodes separately, then `MERGE` the edge!',
              'Cypher forbids edges inside MERGE',
              'It deletes existing nodes',
              'Nothing—it automatically reuses existing nodes',
            ],
            correctIndex: 0,
            explanation: 'Full-pattern `MERGE` is all-or-nothing! Always `MERGE (a)` and `MERGE (b)` individually first, then `MERGE (a)-[:FOLLOWS]->(b)`.',
          },
          {
            id: 'bs-gr4-2',
            name: 'Batch Ingestion Shield',
            category: 'Edge Cases',
            prompt: 'You need to load 5 million edges into Neo4j. Why is `UNWIND $batch AS row` (10,000 rows/tx) vastly faster than 5 million single-row transactions?',
            options: [
              'Amortizes network RTT, query parsing, and transaction log commits across batches without overflowing heap memory',
              'UNWIND skips constraints',
              'Single-row transactions don’t save to disk',
              'UNWIND disables ACID',
            ],
            correctIndex: 0,
            explanation: 'Batching 5K–20K rows with `UNWIND` (or `CALL {} IN TRANSACTIONS`) maximizes throughput while keeping transaction RAM bounded.',
          },
          {
            id: 'bs-gr4-3',
            name: 'PROFILE vs EXPLAIN Shield',
            category: 'Scale & Internals',
            prompt: 'Which Cypher prefix inspects the planner WITHOUT modifying the database on a `DELETE` query?',
            options: ['EXPLAIN (plans only, zero execution)', 'PROFILE (executes the query!)', 'ANALYZE', 'DRYRUN'],
            correctIndex: 0,
            explanation: '`PROFILE` actually runs the statement (including writes/deletes!); always use `EXPLAIN` to safely preview write plans.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-gr-4a',
          trackId: 'graph',
          worldId: 'graph-schema-indexing',
          question: 'Why must you NEVER run `MERGE (a:User {id:1})-[:KNOWS]->(b:User {id:2})` in a single MERGE?',
          answer: 'If the entire pattern doesn’t exist yet (e.g. nodes exist, edge doesn’t), `MERGE` creates everything—spawning duplicate nodes unless constrained!',
          memoryHook: 'MERGE nodes solo first, then MERGE the bridge between them.',
        },
      ],
      codex: [
        {
          heading: 'Cypher MERGE & Performance Tuning',
          summary: 'Clean, duplicate-free ingestion and low DB hits.',
          bullets: [
            'Put ONLY the immutable unique key inside `MERGE`; update mutable fields via `ON CREATE / ON MATCH SET`.',
            'Always `MERGE` endpoints separately before `MERGE`-ing the relationship.',
            'Batch bulk loads with `UNWIND` + `CALL {} IN TRANSACTIONS`.',
          ],
        },
      ],
    },
    {
      id: 'graph-algorithms',
      trackId: 'graph',
      order: 5,
      tier: 3,
      name: 'Graph Data Science: PageRank, Louvain & Embeddings',
      subtitle: 'Centrality (PageRank/Betweenness), Community Detection (Louvain/WCC) & GraphRAG',
      summary:
        'Move beyond local pattern matching into global network intelligence: rank influential entities with **PageRank**, uncover hidden clusters with **Louvain**, and power **GraphRAG** for LLM reasoning!',
      archetype3D: 'graph-mesh',
      accentColor: '#ec4899',
      simulatorCode: `// Graph Data Science (GDS) In-Memory Projection:
CALL gds.graph.project('fraudNet', 'User', 'TRANSFERRED');
CALL gds.louvain.stream('fraudNet')
YIELD nodeId, communityId
RETURN gds.util.asNode(nodeId).name, communityId;`,
      simulatorSteps: [
        {
          id: 'ga1',
          title: '1. Project compact in-memory CSR Graph',
          activeLines: [2],
          narrative: 'Analytical algorithms scan the whole graph repeatedly, so GDS projects a compressed in-memory CSR (Compressed Sparse Row) view for 100x faster math.',
          metrics: [
            { label: 'Structure', value: 'Compressed Sparse Row', tone: 'cyan' },
            { label: 'Speed', value: 'Parallel Multi-Core', tone: 'emerald' },
          ],
          visualCue: 'graph-anchor',
        },
        {
          id: 'ga2',
          title: '2. PageRank measures transitive influence',
          activeLines: [3],
          narrative: 'A node’s PageRank rises not just from raw edge count, but from links coming from OTHER high-influence nodes (damping factor `0.85`).',
          metrics: [
            { label: 'Algorithm', value: 'PageRank (Centrality)', tone: 'purple' },
            { label: 'Use Cases', value: 'Key influencers, critical services', tone: 'amber' },
          ],
          visualCue: 'graph-hop',
        },
        {
          id: 'ga3',
          title: '3. Louvain & WCC expose hidden rings & communities',
          activeLines: [3, 4, 5],
          narrative: 'Louvain maximizes modularity to cluster tightly connected fraud rings or customer cohorts—and feeds structured community summaries into GraphRAG!',
          metrics: [
            { label: 'Community', value: 'Louvain Modularity', tone: 'emerald' },
            { label: 'AI Synergy', value: 'GraphRAG Context Retrieval', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MATCH (a:User)-[:TRANSFERRED]->(b:User) RETURN a.name, b.name`,
      sandboxGoalTip: 'Look at the circular transfer community between Viktor and Zara—WCC and Louvain isolate this cluster instantly!',
      missions: [
        {
          id: 'graph-w5-m1',
          kind: 'predict',
          title: 'Choose the Right Graph Algorithm',
          prompt: 'You want to find the single microservice whose failure would disconnect the most shortest communication paths across your architecture dependency graph. Which centrality metric fits?',
          code: `A) Degree Centrality   (raw count of direct neighbors)
B) Betweenness Centrality (how often node sits on shortest paths)
C) Weakly Connected Components (isolated islands)
D) Node Similarity (Jaccard)`,
          options: [
            'B — Betweenness Centrality identifies critical bridge/bottleneck nodes on shortest paths',
            'A — Degree Centrality only counts direct edges',
            'C — WCC finds disconnected islands',
            'D — Node Similarity compares shared neighbors',
          ],
          correctIndex: 0,
          explanation: 'A bridge node can have only 2 edges yet carry 90% of cross-cluster traffic—Betweenness Centrality pinpoints single points of failure!',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-graph-5',
        name: 'Eigenlord Modularis',
        title: 'Architect of Global Centrality',
        flavor: 'Challenges your command of PageRank, Louvain, FastRP embeddings, and GraphRAG.',
        xpReward: 215,
        shields: [
          {
            id: 'bs-gr5-1',
            name: 'Algorithm Fit Shield',
            category: 'Correctness',
            prompt: 'You want to resolve 50M duplicate customer profiles linked by shared emails, phones, and addresses into unified entity clusters. Best starting algorithm?',
            options: [
              'Weakly Connected Components (WCC / Union-Find) — O(V + E) linear time entity resolution!',
              'All-Pairs Shortest Path O(V^3)',
              'Traveling Salesman',
              'Random Walk only',
            ],
            correctIndex: 0,
            explanation: 'WCC partitions graphs into connected components in blazingly fast near-linear time—the workhorse of entity resolution!',
          },
          {
            id: 'bs-gr5-2',
            name: 'GraphRAG Shield',
            category: 'Edge Cases',
            prompt: 'Why does GraphRAG outperform pure Vector RAG on multi-hop questions like "Which suppliers share an executive with companies sanctioned in 2025?"',
            options: [
              'Vector search finds similar chunks independently, whereas GraphRAG traverses explicit multi-hop entity relationships accurately',
              'Vectors cannot store text',
              'Graphs do not need an LLM',
              'GraphRAG skips indexing',
            ],
            correctIndex: 0,
            explanation: 'Combining Vector Search (finding entry nodes) + Graph Traversal (walking verified links) solves multi-hop reasoning cleanly.',
          },
          {
            id: 'bs-gr5-3',
            name: 'Projection Memory Shield',
            category: 'Scale & Internals',
            prompt: 'After running GDS Louvain on a 20M-node projected graph, what housekeeping step prevents RAM leaks?',
            options: [
              'Drop the in-memory graph projection (`gds.graph.drop("fraudNet")`) once results are written back',
              'Restart the OS',
              'Delete the database constraints',
              'Nothing—projections live on disk',
            ],
            correctIndex: 0,
            explanation: 'In-memory GDS projections consume heap RAM until explicitly dropped!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-gr-5a',
          trackId: 'graph',
          worldId: 'graph-algorithms',
          question: 'When do you use WCC vs Louvain vs Betweenness Centrality?',
          answer: 'WCC = entity resolution / disconnected islands; Louvain = dense community clusters; Betweenness = critical bottlenecks / bridges.',
          memoryHook: 'WCC = Islands, Louvain = Neighborhoods, Betweenness = Bridges.',
        },
      ],
      codex: [
        {
          heading: 'Graph Data Science & GraphRAG',
          summary: 'Global network insights at scale.',
          bullets: [
            'WCC (Union-Find) for linear-time entity resolution & fraud island grouping.',
            'Louvain for hierarchical community detection; PageRank for transitive influence; Betweenness for bottlenecks.',
            'Combine Vector Entry Search + Graph Traversal for accurate multi-hop GraphRAG.',
          ],
        },
      ],
    },
    {
      id: 'graph-scale-architecture',
      trackId: 'graph',
      order: 6,
      tier: 3,
      name: 'Scaling Graphs, Fabric & Hybrid Polyglot Design',
      subtitle: 'Page Cache sizing, Causal Clustering, Graph Sharding limits & Polyglot persistence',
      summary:
        'Graphs are famously hard to shard cleanly because cross-shard edge cuts kill Index-Free Adjacency! Learn when to scale vertically (fitting the graph in Page Cache), when to partition by tenant/domain (Fabric), and how to pair Graph with SQL/Search.',
      archetype3D: 'graph-mesh',
      accentColor: '#8b5cf6',
      simulatorCode: `// Polyglot Production Pattern:
// 1. PostgreSQL: System of record for billing/ledger rows
// 2. Kafka CDC -> Neo4j: Connected topology (IDs + lightweight props)
// 3. Keep 100% of Neo4j node/rel store in RAM Page Cache!`,
      simulatorSteps: [
        {
          id: 'gs1',
          title: '1. Keep graph topology lean inside RAM Page Cache',
          activeLines: [3, 4],
          narrative: 'Store heavy blobs (PDFs, descriptions, full order JSON) in S3/Postgres; keep ONLY IDs, edges, and hot filter props in Neo4j so the entire graph stays in RAM!',
          metrics: [
            { label: 'Store Size', value: '10x leaner in RAM', tone: 'emerald' },
            { label: 'Traversal', value: 'Zero disk I/O!', tone: 'cyan' },
          ],
          visualCue: 'graph-anchor',
        },
        {
          id: 'gs2',
          title: '2. Why naive random Graph Sharding hurts',
          activeLines: [1],
          narrative: 'Unlike KV stores, randomly sharding a connected graph turns every 0.001ms pointer chase into a 1ms network RPC across machines (Min-Cut problem)!',
          metrics: [
            { label: 'Local Pointer Hop', value: '~50 nanoseconds', tone: 'emerald' },
            { label: 'Cross-Shard RPC Hop', value: '~1,000,000 ns (20,000x!)', tone: 'rose' },
          ],
          visualCue: 'graph-hop',
        },
        {
          id: 'gs3',
          title: '3. Scale Reads via Read Replicas & Domain Sharding',
          activeLines: [2, 3],
          narrative: 'Use Raft Primary + Read Replicas with Causal Bookmarks for high read QPS, and shard only along natural disconnected boundaries (like per-tenant/region DBs).',
          metrics: [
            { label: 'Read Scale', value: 'Raft Primary + Read Replicas', tone: 'purple' },
            { label: 'Consistency', value: 'Causal Bookmarks', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MATCH (u:User {name:"Ada"})-[:FOLLOWS*1..2]->(f:User) RETURN u.name, f.name`,
      sandboxGoalTip: 'Keeping nodes lean and relationships typed lets 2-hop and 3-hop queries run entirely from RAM Page Cache.',
      missions: [
        {
          id: 'graph-w6-m1',
          kind: 'predict',
          title: 'Why Keep Heavy Blobs Out of Graph Nodes',
          prompt: 'Your Neo4j graph has 50M nodes and each node stores a 50 KB HTML document body. Traversals suddenly thrash disk at 800ms. Best architectural fix?',
          code: `50M nodes × 50 KB = 2.5 TB store -> exceeds 128 GB RAM Page Cache!`,
          options: [
            'Offload 50 KB HTML blobs to S3/Postgres and keep only lightweight IDs + edges in Neo4j so the topology fits in RAM Page Cache',
            'Add 10 more node labels',
            'Convert every property to an array',
            'Remove all constraints',
          ],
          correctIndex: 0,
          explanation: 'Graph engines excel at topology traversal—keeping nodes slim lets hundreds of millions of relationships reside hot in RAM!',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-graph-6',
        name: 'MinCut the Partitioner',
        title: 'Breaker of Cross-Shard Hops',
        flavor: 'Turns nanosecond pointer traversals into distributed network storms.',
        xpReward: 240,
        shields: [
          {
            id: 'bs-gr6-1',
            name: 'Minimum-Cut Shield',
            category: 'Correctness',
            prompt: 'Why is sharding a dense social graph horizontally harder than sharding a DynamoDB key-value table?',
            options: [
              'Arbitrary multi-hop traversals cross shard boundaries, converting nanosecond local pointers into expensive distributed RPCs',
              'Graph nodes cannot have numeric IDs',
              'Cypher doesn’t work over TCP',
              'Graphs cannot be replicated',
            ],
            correctIndex: 0,
            explanation: 'Vertical scaling + Read Replicas + natural tenant partitioning preserve local index-free adjacency.',
          },
          {
            id: 'bs-gr6-2',
            name: 'Causal Bookmark Shield',
            category: 'Edge Cases',
            prompt: 'In a Neo4j cluster with Read Replicas, how do you guarantee Read-Your-Own-Writes immediately after committing on the Leader?',
            options: [
              'Pass the returned transaction Bookmark token to the next read session so the Read Replica waits until it catches up to that tx ID',
              'Sleep 5 seconds in app code',
              'Disable replication',
              'Run `EXPLAIN` first',
            ],
            correctIndex: 0,
            explanation: 'Causal Bookmarks guarantee causal read consistency across asynchronous Read Replicas without pinning all reads to the Leader.',
          },
          {
            id: 'bs-gr6-3',
            name: 'Right-Tool Shield',
            category: 'Scale & Internals',
            prompt: 'Which workload is a POOR fit for a Graph Database (better served by SQL/Columnar or KV)?',
            options: [
              'Scanning & summing 2 billion flat unlinked invoice rows by date (`SUM(amount)`)',
              'Real-time 4-hop fraud ring detection',
              'Bill-of-materials dependency impact analysis',
              'Multi-hop identity & access control (RBAC/ReBAC)',
            ],
            correctIndex: 0,
            explanation: 'Flat full-table aggregations belong in SQL / Columnar analytics (ClickHouse/DuckDB/Postgres), while connected multi-hop traversals belong in Graph!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-gr-6a',
          trackId: 'graph',
          worldId: 'graph-scale-architecture',
          question: 'Why should you keep heavy text/JSON blobs OUT of Neo4j nodes in production?',
          answer: 'Fitting the lean graph topology (nodes + relationships + hot keys) inside RAM Page Cache keeps pointer-chasing traversals sub-millisecond.',
          memoryHook: 'Lean topology in Graph RAM; heavy payloads in Object/Doc/SQL stores.',
        },
      ],
      codex: [
        {
          heading: 'Production Graph Architecture',
          summary: 'Polyglot persistence & Page Cache mastery.',
          bullets: [
            'Keep heavy blobs in S3/Postgres; keep Neo4j focused on lean topology so it fits in Page Cache.',
            'Use Causal Bookmarks for Read-Your-Own-Writes on Read Replicas.',
            'Use Graph for multi-hop connected queries (fraud, ReBAC, recommendations, GraphRAG), not flat BI aggregations.',
          ],
        },
      ],
    },
  ],
  crises: [
    {
      id: 'cr-gr-1',
      trackId: 'graph',
      severity: 'SEV-1',
      title: 'Neo4j Heap OOM During User Recommendation Query!',
      symptom: 'A deploy pushed `MATCH (u:User {id:$1})-[:FOLLOWS*]->(rec)` with no hop bound.',
      metricAlert: 'JVM Heap: 100% · Paths expanded: 42,000,000',
      options: [
        'Bound traversal depth (`*1..3`) and use `shortestPath()` or degree limits',
        'Double node properties',
        'Switch `MATCH` to `CREATE`',
        'Remove all unique constraints',
      ],
      correctIndex: 0,
      resolutionNote: 'Unbounded `*` traversals expand exponentially across connected components.',
    },
    {
      id: 'cr-gr-2',
      trackId: 'graph',
      severity: 'SEV-1',
      title: 'User Count Tripled Overnight With Duplicate Nodes!',
      symptom: 'Login webhook runs `MERGE (u:User {id: $id, lastLogin: $ts})`.',
      metricAlert: '3.4M duplicate :User nodes created',
      options: [
        'Add Unique Constraint on `User(id)` and `MERGE (u:User {id: $id}) SET u.lastLogin = $ts`',
        'Use `CREATE` instead of `MERGE`',
        'Drop all indexes',
        'Increase Page Cache',
      ],
      correctIndex: 0,
      resolutionNote: 'Putting mutable properties inside `MERGE` causes a brand-new node to be created every time the property changes.',
    },
    {
      id: 'cr-gr-3',
      trackId: 'graph',
      severity: 'SEV-2',
      title: 'Supernode Celebrity Froze Feed Queries!',
      symptom: 'A verified account gained 12M incoming `:FOLLOWS` edges and 2-hop traversals stall whenever crossing it.',
      metricAlert: 'p99 latency: 14,500ms',
      options: [
        'Enforce direction, filter/skip high-degree supernodes in traversals, or fan-out via separate cache',
        'Store followers in a string property',
        'Run `MATCH (a), (b)` Cartesian join',
        'Remove edge types',
      ],
      correctIndex: 0,
      resolutionNote: 'Detecting and guarding supernodes prevents traversal fan-out explosions.',
    },
    {
      id: 'cr-gr-4',
      trackId: 'graph',
      severity: 'SEV-2',
      title: 'Cypher Query Took 30s on Two Small Labels!',
      symptom: 'Query wrote `MATCH (u:User), (p:Product) WHERE u.id = $1 AND p.id = $2` without indexes.',
      metricAlert: 'Explain shows `CartesianProduct` (10M × 50K rows)',
      options: [
        'Index `User(id)` and `Product(id)` and connect via pattern or filter selective anchors before pairing',
        'Add `*1..10`',
        'Remove `WHERE`',
        'Increase GDS memory',
      ],
      correctIndex: 0,
      resolutionNote: 'Disconnected patterns without selective index seeks trigger massive Cartesian products.',
    },
    {
      id: 'cr-gr-5',
      trackId: 'graph',
      severity: 'SEV-2',
      title: 'GDS RAM Never Freed After Nightly PageRank!',
      symptom: 'Every night at 2 AM a job runs `gds.graph.project` with a unique timestamp name and never drops it.',
      metricAlert: 'Available RAM dropping 4 GB/day',
      options: [
        'Call `gds.graph.drop(graphName)` in a `finally` cleanup block after writing results',
        'Delete all `:User` nodes',
        'Disable Causal Bookmarks',
        'Switch to `shortestPath`',
      ],
      correctIndex: 0,
      resolutionNote: 'Always drop temporary in-memory GDS projections once analytical computation completes.',
    },
    {
      id: 'cr-gr-6',
      trackId: 'graph',
      severity: 'SEV-2',
      title: 'Bulk Load of 2M Edges Taking 4 Hours!',
      symptom: 'ETL script opens a separate HTTP transaction for each individual edge.',
      metricAlert: 'Throughput: 140 edges/sec',
      options: [
        'Batch 10,000 rows per transaction using `UNWIND $batch AS row`',
        'Remove the unique index on endpoint IDs',
        'Use `shortestPath` during insert',
        'Disable Page Cache',
      ],
      correctIndex: 0,
      resolutionNote: 'Batching with `UNWIND` accelerates graph ingestion by 50x–200x!',
    },
  ],
};
