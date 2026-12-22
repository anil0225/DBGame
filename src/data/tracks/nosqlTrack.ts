import { TrackCurriculum } from '../../types/game';
import { TRACKS_META } from '../tracksMeta';

export const NOSQL_TRACK: TrackCurriculum = {
  meta: TRACKS_META.nosql,
  starterSamples: [
    {
      label: 'Single-Table Query: All Acme Orders',
      query: `QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#"`,
    },
    {
      label: 'O(1) Point Lookup (GetItem)',
      query: `GET_ITEM PK="ORG#acme" SK="META"`,
    },
    {
      label: 'GSI1 Inverted Index Query',
      query: `QUERY INDEX=GSI1 GSI1PK="STATUS#paid"`,
    },
    {
      label: 'Compare Costly Full Table SCAN',
      query: `SCAN FILTER EntityType="Order"`,
    },
  ],
  worlds: [
    {
      id: 'nosql-access-patterns',
      trackId: 'nosql',
      order: 1,
      tier: 1,
      name: 'Access-Pattern First & Partition/Sort Keys',
      subtitle: 'PK + SK composite keys, O(1) GetItem, Query vs Scan & RCU/WCU economics',
      summary:
        'In SQL you model entities first and write ad-hoc joins later. In DynamoDB and Cassandra, you list your **access patterns first** and design Partition Keys (`PK`) and Sort/Clustering Keys (`SK`) so every hot read hits ONE partition in O(1) + O(log K).',
      archetype3D: 'hash-ring',
      accentColor: '#f59e0b',
      simulatorCode: `-- Partition Key routes to 1 shard; Sort Key orders items on disk!
QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#"
-- Touches 1 partition, 0 scatter-gather, ~1.5 RCU!
-- Compare: SCAN touches EVERY shard and bills for EVERY skipped item!`,
      simulatorSteps: [
        {
          id: 'ns1',
          title: '1. Hash(PK) routes straight to 1 Partition',
          activeLines: [1, 2],
          narrative: 'Consistent hashing maps `PK="ORG#acme"` directly to a single storage node—whether the table has 10 MB or 100 TB!',
          metrics: [
            { label: 'Routing', value: 'O(1) Hash(PK)', tone: 'emerald' },
            { label: 'Partitions Hit', value: '1 of 1,000', tone: 'cyan' },
          ],
          visualCue: 'ring-route',
        },
        {
          id: 'ns2',
          title: '2. Sort Key (SK) enables prefix & range slices',
          activeLines: [2],
          narrative: 'Items sharing `PK="ORG#acme"` are physically sorted by `SK`, making `SK BEGINS_WITH "ORDER#2025-02"` a contiguous disk read.',
          metrics: [
            { label: 'SK Ordering', value: 'Lexicographical B-Tree/SSTable', tone: 'purple' },
            { label: 'Range Ops', value: 'BEGINS_WITH, BETWEEN, >, <', tone: 'amber' },
          ],
          visualCue: 'ring-slice',
        },
        {
          id: 'ns3',
          title: '3. FilterExpression does NOT save RCU!',
          activeLines: [4],
          narrative: 'A `SCAN` or overly broad `QUERY` with `FilterExpression` reads and bills you for ALL items BEFORE discarding non-matches.',
          metrics: [
            { label: 'Query Cost', value: '1.5 RCU', tone: 'emerald' },
            { label: 'Scan Cost', value: '11.0+ RCU (Warning!)', tone: 'rose' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#"`,
      sandboxGoalTip: 'Run this `QUERY`, then try `SCAN` and compare the RCU cost and Shard Plan!',
      missions: [
        {
          id: 'nosql-w1-m1',
          kind: 'sandbox-query',
          title: 'Live NoSQL: Single-Partition Order Slice',
          prompt: 'Query all orders for `ORG#acme` using `PK="ORG#acme"` and `SK BEGINS_WITH "ORDER#"` without triggering a full table SCAN.',
          starterQuery: `QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#"`,
          solutionQuery: `QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#"`,
          hint: 'Use `QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#"`.',
          validation: {
            mustContainQueryTokens: ['query', 'org#acme', 'begins_with'],
            mustContainOutput: ['ORDER#2025-01-05#1001', 'ORDER#2025-03-17#1008'],
            mustMatchRowCount: 3,
          },
          explanation: 'Single partition touched, zero scatter-gather, predictable sub-5ms latency at any table size!',
          xp: 90,
        },
        {
          id: 'nosql-w1-m2',
          kind: 'predict',
          title: 'The FilterExpression Billing Myth',
          prompt: 'A DynamoDB `SCAN` reads 10,000 items (40 MB) and applies `FilterExpression: status = "VIP"` which returns only 2 items. How much RCU are you billed?',
          code: `SCAN Table -> reads 40 MB -> FilterExpression returns 2 items (8 KB)`,
          options: [
            'Billed for all 40 MB read BEFORE FilterExpression ran (~5,000 RCU)!',
            'Billed only for the 2 returned items (1 RCU)',
            'Billed 0 RCU because it is a filter',
            'DynamoDB rejects FilterExpression on Scan',
          ],
          correctIndex: 0,
          explanation: 'FilterExpression only reduces network bytes sent back—you ALWAYS pay RCU for the full data scanned on disk.',
          xp: 75,
        },
      ],
      boss: {
        id: 'boss-nosql-1',
        name: 'Scannor the Budget Burner',
        title: 'Devourer of Provisioned RCU',
        flavor: 'Turns innocent FilterExpressions into $50,000/month full-table scans.',
        xpReward: 155,
        shields: [
          {
            id: 'bs-ns1-1',
            name: 'Key Condition Shield',
            category: 'Correctness',
            prompt: 'In DynamoDB, which part of the key MUST always use an exact equality (`=`) predicate in a `Query`?',
            options: ['Partition Key (PK)', 'Sort Key (SK)', 'Any non-key attribute', 'Only GSI2'],
            correctIndex: 0,
            explanation: 'DynamoDB hashes the exact `PK` to locate the single storage partition; range operators (`BEGINS_WITH`, `BETWEEN`) apply only to `SK`.',
          },
          {
            id: 'bs-ns1-2',
            name: 'Cassandra ALLOW FILTERING Shield',
            category: 'Edge Cases',
            prompt: 'Why is `ALLOW FILTERING` considered a red flag in production Apache Cassandra CQL?',
            options: [
              'It triggers full-cluster scatter-gather scans across partitions, causing timeouts and coordinator OOMs',
              'It deletes filtered rows',
              'It disables replication',
              'It only works on integers',
            ],
            correctIndex: 0,
            explanation: 'In Cassandra, design a dedicated table or materialized access key per query pattern rather than slapping `ALLOW FILTERING` on a query.',
          },
          {
            id: 'bs-ns1-3',
            name: 'Item Size Shield',
            category: 'Scale & Internals',
            prompt: 'What is the maximum item size in DynamoDB (and why does keeping items small matter for WCU)?',
            options: [
              '400 KB max; each WCU writes up to 1 KB, so updating 1 field on a 200 KB item still costs 200 WCU!',
              '16 MB max; updates only bill changed bytes',
              'Unlimited size; 1 WCU per item',
              '10 KB max',
            ],
            correctIndex: 0,
            explanation: 'DynamoDB bills WCU based on the entire item size (1 KB increments), so split hot counters or big blobs into separate items.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-ns-1a',
          trackId: 'nosql',
          worldId: 'nosql-access-patterns',
          question: 'Does a DynamoDB `FilterExpression` reduce the RCU consumed by a `Scan` or `Query`?',
          answer: 'No! DynamoDB reads and charges RCU for every item matching the KeyCondition BEFORE applying `FilterExpression`.',
          memoryHook: 'Filter trims the wire, NOT the bill!',
        },
      ],
      codex: [
        {
          heading: 'Partition Keys, Sort Keys & RCU Math',
          summary: 'Predictable single-digit millisecond reads at petabyte scale.',
          bullets: [
            '1 RCU = 4 KB strongly consistent read (or 8 KB eventually consistent). 1 WCU = 1 KB write.',
            'Always route reads via `PK = ...` + `SK` range conditions; avoid `SCAN` and Cassandra `ALLOW FILTERING`.',
            'Format composite Sort Keys hierarchically (`ORDER#2025-03-01#1006`) for ISO-sortable `BEGINS_WITH` queries.',
          ],
        },
      ],
    },
    {
      id: 'nosql-single-table',
      trackId: 'nosql',
      order: 2,
      tier: 1,
      name: 'Single-Table Design & GSI Overloading',
      subtitle: 'Item Collections, Inverted Indexes, Sparse GSIs & 1-query pre-joined reads',
      summary:
        'Why do DynamoDB experts store Organizations, Users, and Orders in ONE table? By sharing `PK="ORG#acme"` across entity types, a single `Query` returns pre-joined heterogeneous data in 1 network round trip!',
      archetype3D: 'hash-ring',
      accentColor: '#fbbf24',
      simulatorCode: `-- One Partition ("Item Collection") holds Org + Users + Orders:
PK="ORG#acme" | SK="META"                  (Organization)
PK="ORG#acme" | SK="USER#u1"               (User)
PK="ORG#acme" | SK="ORDER#2025-03-17#1008" (Order)
-- Secondary access pattern via GSI1:
QUERY INDEX=GSI1 GSI1PK="STATUS#paid"`,
      simulatorSteps: [
        {
          id: 'st1',
          title: '1. Item Collection pre-joins related entities',
          activeLines: [2, 3, 4],
          narrative: 'Fetching `PK="ORG#acme"` returns the Organization profile AND its Users/Orders in ONE contiguous disk read—no JOIN required!',
          metrics: [
            { label: 'Round Trips', value: '1 Query (Pre-Joined)', tone: 'emerald' },
            { label: 'Latency', value: '< 5 ms at 100 TB', tone: 'cyan' },
          ],
          visualCue: 'ring-route',
        },
        {
          id: 'st2',
          title: '2. GSI Overloading unlocks alternate lookups',
          activeLines: [6],
          narrative: 'Generic attributes `GSI1PK` / `GSI1SK` let Orders index by `STATUS#paid` while Users index by `ROLE#admin` on the exact same Global Secondary Index!',
          metrics: [
            { label: 'Pattern', value: 'GSI Overloading', tone: 'purple' },
            { label: 'Sparse Index', value: 'Items without GSI1PK excluded!', tone: 'amber' },
          ],
          visualCue: 'ring-slice',
        },
        {
          id: 'st3',
          title: '3. Inverted Index solves Many-to-Many',
          activeLines: [1, 6],
          narrative: 'Swapping `PK` and `SK` in a GSI (`GSI1PK = SK, GSI1SK = PK`) lets you traverse relationships in BOTH directions in O(1)!',
          metrics: [
            { label: 'Forward', value: 'User -> Projects (Base)', tone: 'cyan' },
            { label: 'Reverse', value: 'Project -> Users (GSI)', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `QUERY INDEX=GSI1 GSI1PK="STATUS#paid"`,
      sandboxGoalTip: 'Try querying `GSI1` by `GSI1PK="ROLE#admin"` or `GSI1PK="STATUS#paid"`, or fetch all entities in `PK="ORG#acme"`!',
      missions: [
        {
          id: 'nosql-w2-m1',
          kind: 'sandbox-query',
          title: 'Live NoSQL: Query Overloaded GSI1',
          prompt: 'Use `QUERY INDEX=GSI1` to fetch all paid orders (`GSI1PK="STATUS#paid"`).',
          starterQuery: `QUERY INDEX=GSI1 GSI1PK="STATUS#paid"`,
          solutionQuery: `QUERY INDEX=GSI1 GSI1PK="STATUS#paid"`,
          hint: 'Run `QUERY INDEX=GSI1 GSI1PK="STATUS#paid"`.',
          validation: {
            mustContainQueryTokens: ['gsi1', 'status#paid'],
            mustContainOutput: ['ORG#acme', 'ORG#nordic'],
            mustMatchRowCount: 4,
          },
          explanation: 'All 4 paid orders across organizations retrieved in one single-partition GSI lookup!',
          xp: 95,
        },
        {
          id: 'nosql-w2-m2',
          kind: 'predict',
          title: 'Sparse GSI Magic',
          prompt: 'Out of 50M orders, only 5,000 are currently `"OPEN_DISPUTE"`. How do you build a tiny, ultra-cheap index of only disputed orders in DynamoDB?',
          code: `Write attribute \`DisputePK = "DISPUTE"\` ONLY on disputed orders;
remove \`DisputePK\` once resolved!`,
          options: [
            'Sparse GSI — DynamoDB ONLY projects items that actually contain the GSI key attribute!',
            'Use a Full Table Scan every minute',
            'Store null in `DisputePK` on all 50M items',
            'Create 50 separate tables',
          ],
          correctIndex: 0,
          explanation: 'Omitting the GSI key attribute on non-disputed items keeps the Sparse GSI at 5,000 items instead of 50 million!',
          xp: 80,
        },
      ],
      boss: {
        id: 'boss-nosql-2',
        name: 'Polyjoin the Table Splitter',
        title: 'Breaker of Access Patterns',
        flavor: 'Forces 7 sequential round-trips by normalizing NoSQL tables like 3NF SQL.',
        xpReward: 175,
        shields: [
          {
            id: 'bs-ns2-1',
            name: 'GSI Consistency Shield',
            category: 'Correctness',
            prompt: 'Can you perform a Strongly Consistent read against a DynamoDB Global Secondary Index (GSI)?',
            options: [
              'No — GSIs replicate asynchronously and ONLY support Eventually Consistent reads',
              'Yes, always',
              'Only if SK is numeric',
              'Only inside transactions',
            ],
            correctIndex: 0,
            explanation: 'GSIs live on independent partitions updated asynchronously; only Base Table reads and LSIs support Strong Consistency.',
          },
          {
            id: 'bs-ns2-2',
            name: 'LSI 10GB Limit Shield',
            category: 'Edge Cases',
            prompt: 'Why must you be careful before adding a Local Secondary Index (LSI) to a high-growth tenant partition?',
            options: [
              'Any table with an LSI enforces a hard 10 GB max limit per single Partition Key item collection!',
              'LSIs cannot be queried',
              'LSIs cost 100x more per read',
              'LSIs expire after 24 hours',
            ],
            correctIndex: 0,
            explanation: 'Without an LSI, a Partition Key has no 10 GB cap; adding an LSI imposes the 10 GB item-collection ceiling.',
          },
          {
            id: 'bs-ns2-3',
            name: 'GSI Backpressure Shield',
            category: 'Scale & Internals',
            prompt: 'What happens to Base Table writes if a GSI runs out of provisioned WCU and gets throttled?',
            options: [
              'Backpressure propagates and throttles writes on the Base Table itself!',
              'GSI silently drops updates forever',
              'Base Table writes speed up',
              'DynamoDB auto-deletes the GSI',
            ],
            correctIndex: 0,
            explanation: 'Always provision GSI WCU >= Base Table WCU (or use On-Demand mode) so GSI throttling never stalls primary writes.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-ns-2a',
          trackId: 'nosql',
          worldId: 'nosql-single-table',
          question: 'How does a Sparse Index work in DynamoDB?',
          answer: 'An item only appears in a GSI if it contains the GSI’s partition key attribute—making Sparse GSIs ideal for tracking tiny active subsets (e.g. open disputes).',
          memoryHook: 'No GSI attribute = invisible to the GSI = tiny, cheap index.',
        },
      ],
      codex: [
        {
          heading: 'Single-Table Design & GSIs',
          summary: 'Pre-joined item collections & sparse indexes.',
          bullets: [
            'Prefix keys with entity namespaces (`ORG#1`, `ORDER#2025-03#9`) to co-locate related entities.',
            'GSIs are always Eventually Consistent; provision GSI WCU generously to avoid base-table backpressure.',
            'Use Sparse GSIs (only set the key attribute when active) for tiny hot-subset indexes.',
          ],
        },
      ],
    },
    {
      id: 'nosql-hot-partitions',
      trackId: 'nosql',
      order: 3,
      tier: 2,
      name: 'Consistent Hashing & Hot Partition Defense',
      subtitle: 'Virtual nodes (vnodes), write sharding (salted PKs) & burst capacity traps',
      summary:
        'A single DynamoDB partition caps at 1,000 WCU / 3,000 RCU. If 50,000 fans vote for the same celebrity (`PK="CANDIDATE#1"`), one partition throttles while the rest sit idle—unless you use **Write Sharding**!',
      archetype3D: 'hash-ring',
      accentColor: '#d97706',
      simulatorCode: `// Hot Partition Disaster:
PUT_ITEM { PK: "VOTE#celebrity_1", SK: "u999" } // 1 partition -> THROTTLED!

// Write Sharding Fix (10 random buckets 0..9):
const shard = Math.floor(Math.random() * 10);
PUT_ITEM { PK: \`VOTE#celebrity_1#\${shard}\`, SK: "u999" }
// 10x write throughput! Reads scatter across 10 known buckets & sum!`,
      simulatorSteps: [
        {
          id: 'hp1',
          title: '1. Consistent Hash Ring with Virtual Nodes',
          activeLines: [1, 2],
          narrative: 'Cassandra & DynamoDB assign each physical node hundreds of virtual token ranges around a 0..2^64 hash ring so adding/removing a node only moves 1/N of keys.',
          metrics: [
            { label: 'Naive Hash % N', value: 'Remaps ~90% keys on resize', tone: 'rose' },
            { label: 'Consistent Ring', value: 'Moves only 1/N keys', tone: 'emerald' },
          ],
          visualCue: 'ring-route',
        },
        {
          id: 'hp2',
          title: '2. Hot Key melts 1 partition despite spare cluster capacity',
          activeLines: [2],
          narrative: 'Even if your table is provisioned for 100,000 WCU, ONE partition key (`PK="DATE#2025-03-01"`) hits the 1,000 WCU per-partition wall!',
          metrics: [
            { label: 'Per-Partition Cap', value: '1,000 WCU / 3,000 RCU', tone: 'amber' },
            { label: 'Status', value: 'ProvisionedThroughputExceeded', tone: 'rose' },
          ],
          visualCue: 'ring-hot',
        },
        {
          id: 'hp3',
          title: '3. Salted Write Sharding fans writes across K partitions',
          activeLines: [5, 6, 7],
          narrative: 'Appending `#0`..`#9` spreads writes across 10 partitions (10,000 WCU!); reads issue 10 parallel `Query` calls and aggregate.',
          metrics: [
            { label: 'Throughput Gain', value: '10x linear write scale', tone: 'emerald' },
            { label: 'Tradeoff', value: 'Scatter-read across 10 buckets', tone: 'purple' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `PUT_ITEM { PK: "ORG#acme", SK: "ORDER#2025-04-01#1099", EntityType: "Order", GSI1PK: "STATUS#paid", GSI1SK: "2025-04-01", attributes: { total: 4200, status: "paid" } }`,
      sandboxGoalTip: 'Watch the Hash Token and Shard Node assignment in the execution plan when inserting different `PK` values!',
      missions: [
        {
          id: 'nosql-w3-m1',
          kind: 'bug-fix',
          title: 'Defuse the Daily Hot-Partition Key',
          prompt: 'An ingestion pipeline writes 15,000 events/sec using `PK = "DAY#2025-03-01"`, throttling constantly. Fix the partition key design.',
          codeLines: [
            '// Ingestion event key design:',
            'const PK = `DAY#${event.isoDate}`;',
            'const SK = `${event.timestamp}#${event.id}`;',
          ],
          bugLineIndex: 1,
          fixes: [
            { code: 'const PK = `DAY#${event.isoDate}#SHARD_${hash(event.id) % 32}`;', label: 'Salt PK across 32 deterministic write shards', isCorrect: true },
            { code: 'const PK = "ALL_EVENTS";', label: 'Use a single global partition key', isCorrect: false },
            { code: 'const PK = `${event.isoDate.slice(0, 7)}`;', label: 'Group by entire month instead', isCorrect: false },
          ],
          explanation: 'Adding a 0..31 shard suffix splits the 15,000 writes/sec cleanly across 32 partitions (~470 WCU each—well under 1,000 WCU)!',
          xp: 85,
        },
      ],
      boss: {
        id: 'boss-nosql-3',
        name: 'Hotshard the Throttler',
        title: 'Lord of 400 ProvisionedThroughputExceeded',
        flavor: 'Concentrates flash-sale traffic onto a single partition token until retries cascade.',
        xpReward: 185,
        shields: [
          {
            id: 'bs-ns3-1',
            name: 'Vnodes Shield',
            category: 'Correctness',
            prompt: 'Why do DynamoDB and Cassandra use Virtual Nodes (vnodes) on the consistent hash ring?',
            options: [
              'Evenly balances data across heterogeneous hardware and speeds up recovery by streaming small ranges from many peers',
              'Eliminates the need for replication',
              'Compresses strings into integers',
              'Disables partition keys',
            ],
            correctIndex: 0,
            explanation: 'Without vnodes, random node placement creates uneven ring arcs and slow single-peer recovery.',
          },
          {
            id: 'bs-ns3-2',
            name: 'Hot Read Shield',
            category: 'Edge Cases',
            prompt: 'A single product page `PK="PROD#iphone"` receives 25,000 reads/sec (exceeding 3,000 RCU/partition). What is the cleanest fix?',
            options: [
              'Place a read-through cache (DAX or Redis) in front of DynamoDB—or replicate across read-sharded keys',
              'Switch to `SCAN`',
              'Disable Sort Keys',
              'Increase item size to 400 KB',
            ],
            correctIndex: 0,
            explanation: 'In-memory caching (DAX/Redis) absorbs hot-read skew effortlessly with microsecond latency.',
          },
          {
            id: 'bs-ns3-3',
            name: 'Adaptive Capacity Shield',
            category: 'Scale & Internals',
            prompt: 'Does DynamoDB Adaptive Capacity let a SINGLE Partition Key exceed the physical 1,000 WCU / 3,000 RCU single-partition hard ceiling?',
            options: [
              'No! Adaptive Capacity borrows unused table capacity across partitions, but a single item/PK cannot exceed one partition’s physical ceiling—you still need Write Sharding',
              'Yes, up to 1,000,000 WCU on 1 key',
              'Only on Sundays',
              'Yes, if you enable TTL',
            ],
            correctIndex: 0,
            explanation: 'Even with Adaptive Capacity and On-Demand mode, single-key write spikes > 1,000 WCU require write sharding.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-ns-3a',
          trackId: 'nosql',
          worldId: 'nosql-hot-partitions',
          question: 'How do you scale writes past 1,000 WCU on a single logical hot key (like today’s date or a viral vote counter)?',
          answer: 'Write Sharding: append a random or hash-derived suffix `#0..#K` to the Partition Key and scatter-gather/aggregate across those K buckets on read.',
          memoryHook: 'Salt hot writes (`#0..#K`); cache hot reads (Redis/DAX)!',
        },
      ],
      codex: [
        {
          heading: 'Consistent Hashing & Hot Key Mitigation',
          summary: 'Eliminate skew across distributed storage nodes.',
          bullets: [
            'Never use low-cardinality or current-date values as a bare Partition Key on high-throughput writes.',
            'Salt hot write keys across `0..K-1` buckets (Write Sharding).',
            'Absorb hot read keys with DAX / Redis caching.',
          ],
        },
      ],
    },
    {
      id: 'nosql-lsm-compaction',
      trackId: 'nosql',
      order: 4,
      tier: 2,
      name: 'LSM-Trees, Memtables, SSTables & Tombstones',
      subtitle: 'Sequential write speeds, Bloom Filters, Leveled vs Size-Tiered Compaction & delete traps',
      summary:
        'Why can Cassandra and RocksDB ingest millions of writes/sec where B-Trees stall on random disk seeks? **LSM-Trees** turn random writes into sequential CommitLog + in-memory Memtable appends, flushed as immutable SSTables!',
      archetype3D: 'lsm-tree',
      accentColor: '#ea580c',
      simulatorCode: `// LSM-Tree Write Path (O(1) Sequential!):
1. Append to CommitLog (WAL) on disk
2. Insert into sorted in-memory Memtable
3. When Memtable full -> flush immutable SSTable (L0) + Bloom Filter
4. Background Compaction merges L0 -> L1 -> L2 & purges Tombstones!`,
      simulatorSteps: [
        {
          id: 'lsm1',
          title: '1. Append-only WAL + RAM Memtable = blazing writes',
          activeLines: [2, 3],
          narrative: 'Zero random disk seeks on write! Every PUT/UPDATE/DELETE appends sequentially to CommitLog and mutates a sorted in-RAM Memtable.',
          metrics: [
            { label: 'Write Pattern', value: '100% Sequential I/O', tone: 'emerald' },
            { label: 'Random Disk Seeks', value: 'ZERO on write!', tone: 'cyan' },
          ],
          visualCue: 'lsm-memtable',
        },
        {
          id: 'lsm2',
          title: '2. Immutable SSTables + Bloom Filters speed up reads',
          activeLines: [4],
          narrative: 'Reads check Memtable then L0/L1/L2 SSTables. Per-SSTable **Bloom Filters** skip 99% of SSTables that definitely do NOT contain the key!',
          metrics: [
            { label: 'Bloom Filter', value: '0 false negatives', tone: 'purple' },
            { label: 'Disk I/O Saved', value: '95%+ skipped SSTables', tone: 'emerald' },
          ],
          visualCue: 'lsm-sstable',
        },
        {
          id: 'lsm3',
          title: '3. Deletes write Tombstones until Compaction purges them',
          activeLines: [5],
          narrative: 'Because SSTables are immutable, `DELETE` actually WRITES a Tombstone marker! Using Cassandra as a FIFO queue creates millions of tombstones and stalls reads!',
          metrics: [
            { label: 'Queue Anti-Pattern', value: 'Tombstone OOM/Timeouts!', tone: 'rose' },
            { label: 'Compaction', value: 'Merges & reclaims space', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `GET_ITEM PK="SENSOR#s99" SK="TS#2025-03-01T00:05Z"`,
      sandboxGoalTip: 'Point lookups check Memtable -> Bloom Filters -> SSTable key index to return a single row in milliseconds.',
      missions: [
        {
          id: 'nosql-w4-m1',
          kind: 'wire-order',
          title: 'Trace the LSM-Tree Write Lifecycle',
          prompt: 'Order the exact steps an LSM-Tree engine (Cassandra / RocksDB) performs from write arrival to disk reclamation.',
          items: [
            { id: 'wal', label: '1. CommitLog (WAL) Append', detail: 'Sequential durable disk append' },
            { id: 'mem', label: '2. Memtable Insert', detail: 'Sorted in-memory Red-Black/Skiplist' },
            { id: 'flush', label: '3. SSTable Flush (L0)', detail: 'Write immutable sorted file + Bloom Filter' },
            { id: 'compact', label: '4. Compaction (L0 -> L1+)', detail: 'Merge duplicates & drop expired tombstones' },
          ],
          correctOrder: ['wal', 'mem', 'flush', 'compact'],
          explanation: 'Sequential WAL + RAM Memtable gives unbeatable write throughput; background Compaction keeps reads & disk space clean.',
          xp: 80,
        },
        {
          id: 'nosql-w4-m2',
          kind: 'predict',
          title: 'Why Cassandra Hates FIFO Job Queues',
          prompt: 'A team builds a high-churn job queue in Cassandra (`INSERT` job -> process -> `DELETE` job). Within days, reads time out even though only 50 live jobs remain. Why?',
          code: `Live jobs: 50 | Deleted jobs in last 24h: 4,000,000
SELECT * FROM jobs LIMIT 10 -> ReadFailure: scanned 100,000 tombstones!`,
          options: [
            'Deletes write Tombstone markers in immutable SSTables; range scans must wade through millions of tombstones until `gc_grace_seconds` + Compaction purge them',
            'Cassandra loses indexes after 1000 deletes',
            'Memtable refuses DELETE statements',
            'CommitLog ran out of integers',
          ],
          correctIndex: 0,
          explanation: 'LSM-Trees are append-only—never use Cassandra as a high-churn delete queue! Use Kafka, SQS, or Redis Streams instead.',
          xp: 85,
        },
      ],
      boss: {
        id: 'boss-nosql-4',
        name: 'Tombstoner the Compacted',
        title: 'Warden of Immutable SSTables',
        flavor: 'Drowns range queries in deleted markers and spikes write amplification during compaction.',
        xpReward: 195,
        shields: [
          {
            id: 'bs-ns4-1',
            name: 'Bloom Filter Shield',
            category: 'Correctness',
            prompt: 'A Bloom Filter says "Key K is NOT in SSTable #4". What is guaranteed?',
            options: [
              'Key K is 100% definitely NOT in SSTable #4 (zero false negatives; skip reading disk!)',
              'Key K might still be in SSTable #4',
              'SSTable #4 is empty',
              'Bloom Filter returns the exact row value',
            ],
            correctIndex: 0,
            explanation: 'Bloom Filters have zero false negatives and a tiny tunable false-positive rate—preventing wasted disk seeks on non-existent keys.',
          },
          {
            id: 'bs-ns4-2',
            name: 'B-Tree vs LSM Shield',
            category: 'Edge Cases',
            prompt: 'Compared to a B-Tree, what is the primary advantage and primary tradeoff of an LSM-Tree?',
            options: [
              'Faster sequential writes & higher compression, at the cost of higher read amplification (multiple SSTables) and background compaction I/O',
              'Faster point reads with zero compaction',
              'Zero RAM usage',
              'Only works on single-node machines',
            ],
            correctIndex: 0,
            explanation: 'B-Trees update pages in place (great read locality, random write I/O); LSM-Trees append sequentially (huge write throughput, compaction overhead).',
          },
          {
            id: 'bs-ns4-3',
            name: 'Zombie Data Shield',
            category: 'Scale & Internals',
            prompt: 'Why does Cassandra wait `gc_grace_seconds` (default 10 days) before permanently purging Tombstones during compaction?',
            options: [
              'So a temporarily down replica receives the delete tombstone during repair instead of resurrecting deleted "zombie" data!',
              'To delay disk I/O until weekends',
              'Because Bloom Filters last 10 days',
              'To keep backup sizes larger',
            ],
            correctIndex: 0,
            explanation: 'If a tombstone vanished before a downed replica repaired, that replica would replicate the old value back as undead zombie data!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-ns-4a',
          trackId: 'nosql',
          worldId: 'nosql-lsm-compaction',
          question: 'Why does an LSM-Tree write much faster than a B-Tree under random-key insert workloads?',
          answer: 'LSM-Trees turn random writes into sequential CommitLog appends + in-memory Memtable inserts, avoiding random in-place disk page seeks.',
          memoryHook: 'B-Tree mutates in place; LSM appends in sequence & compacts later.',
        },
      ],
      codex: [
        {
          heading: 'LSM-Tree Internals',
          summary: 'Write-optimized storage engines explained.',
          bullets: [
            'Write path: CommitLog (WAL) → Memtable → Immutable SSTables → Background Compaction.',
            'Bloom Filters prevent wasted disk seeks on SSTables that lack the key.',
            'Deletes create Tombstones; never model high-churn delete queues in Cassandra.',
          ],
        },
      ],
    },
    {
      id: 'nosql-quorum-consistency',
      trackId: 'nosql',
      order: 5,
      tier: 3,
      name: 'Tunable Consistency, Quorums & CAP/PACELC',
      subtitle: 'R + W > N quorum math, Sloppy Quorums, Hinted Handoff & Read Repair',
      summary:
        'Leaderless Dynamo-style clusters (Cassandra, ScyllaDB) let EVERY query choose its own latency-vs-consistency tradeoff using `R + W > N`. Master strict quorums, LWW timestamp traps, and anti-entropy repair.',
      archetype3D: 'hash-ring',
      accentColor: '#f59e0b',
      simulatorCode: `-- Replication Factor N = 3 Replicas
-- Strong Overlap: W = QUORUM (2) + R = QUORUM (2) -> 2 + 2 = 4 > 3!
-- Guaranteed at least 1 replica in R holds the latest write from W!
-- Eventual / Ultra-Fast: W = ONE (1), R = ONE (1) -> 1 + 1 <= 3 (stale possible)`,
      simulatorSteps: [
        {
          id: 'q1',
          title: '1. Coordinator fans write to all N=3 replicas',
          activeLines: [1, 2],
          narrative: 'Any node can act as Coordinator. For `W=QUORUM` (2), it returns success as soon as the fastest 2 of 3 replicas ACK!',
          metrics: [
            { label: 'N=3, W=2, R=2', value: 'R + W = 4 > 3', tone: 'emerald' },
            { label: 'Fault Tolerance', value: 'Tolerates 1 downed node', tone: 'cyan' },
          ],
          visualCue: 'ring-route',
        },
        {
          id: 'q2',
          title: '2. Pigeonhole Principle guarantees overlap',
          activeLines: [3],
          narrative: 'Any subset of 2 writers and any subset of 2 readers out of 3 replicas MUST intersect on at least 1 replica holding the newest version!',
          metrics: [
            { label: 'Read Repair', value: 'Heals stale 3rd replica', tone: 'purple' },
            { label: 'Anti-Entropy', value: 'Merkle Tree background sync', tone: 'amber' },
          ],
          visualCue: 'ring-slice',
        },
        {
          id: 'q3',
          title: '3. Watch out for Clock Skew with LWW!',
          activeLines: [4],
          narrative: 'Cassandra resolves conflicting writes using Last-Write-Wins (client/node timestamps). Drifting NTP clocks can silently drop newer writes!',
          metrics: [
            { label: 'LWW Risk', value: 'Silent overwrite on clock skew', tone: 'rose' },
            { label: 'Strong CAS', value: 'LWT (Paxos) / DynamoDB Tx', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `QUERY PK="ORG#nordic" SK BEGINS_WITH "ORDER#"`,
      sandboxGoalTip: 'Remember: in DynamoDB, strongly consistent reads double RCU cost (1.0 RCU vs 0.5 RCU per 4 KB) because they always hit the leader!',
      missions: [
        {
          id: 'nosql-w5-m1',
          kind: 'predict',
          title: 'Quorum Overlap Math (N = 5)',
          prompt: 'Your Cassandra keyspace has Replication Factor `N = 5`. You want ultra-fast writes (`W = 2`) while STILL guaranteeing quorum overlap (`R + W > N`). What is the minimum `R`?',
          code: `N = 5 replicas | W = 2 | Find minimum R where R + W > N`,
          options: ['R = 4 (since 4 + 2 = 6 > 5)', 'R = 3 (since 3 + 2 = 5)', 'R = 2', 'R = 1'],
          correctIndex: 0,
          explanation: 'Strict inequality `R + W > N`: with `N=5, W=2`, you need `R=4` so the write set and read set are guaranteed to overlap by at least 1 replica!',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-nosql-5',
        name: 'Skewclock the Diverger',
        title: 'Arbiter of Split Quorums',
        flavor: 'Silently drops writes under sloppy quorums and out-of-sync NTP clocks.',
        xpReward: 210,
        shields: [
          {
            id: 'bs-ns5-1',
            name: 'PACELC Shield',
            category: 'Correctness',
            prompt: 'Why is PACELC more practical than CAP alone when choosing between Cassandra and PostgreSQL?',
            options: [
              'Even when there is NO network partition (Else), distributed DBs still trade off Latency vs Consistency on every normal request!',
              'CAP theorem is mathematically false',
              'PACELC ignores network partitions',
              'PACELC only applies to SQL',
            ],
            correctIndex: 0,
            explanation: 'PACELC: if Partition → Availability vs Consistency; Else (normal ops) → Latency vs Consistency.',
          },
          {
            id: 'bs-ns5-2',
            name: 'Sloppy Quorum Shield',
            category: 'Edge Cases',
            prompt: 'Under a Sloppy Quorum with Hinted Handoff, can a read with `R + W > N` still return stale data during a network partition?',
            options: [
              'Yes — writes accepted by temporary stand-in nodes outside the home N replicas won’t be seen by readers until hints replay!',
              'No, sloppy quorums are strictly linearizable',
              'Hinted handoff deletes stale data immediately',
              'Sloppy quorum requires N = 1',
            ],
            correctIndex: 0,
            explanation: 'Sloppy quorums prioritize write availability over strict overlap; strict quorums reject writes if home replicas are unreachable.',
          },
          {
            id: 'bs-ns5-3',
            name: 'Merkle Tree Shield',
            category: 'Scale & Internals',
            prompt: 'How does Cassandra anti-entropy repair compare gigabytes of data between replicas without shipping the entire dataset over the network?',
            options: [
              'By comparing hierarchical hash trees (Merkle Trees) and streaming ONLY the mismatched sub-ranges',
              'By running `SELECT *` on every node',
              'By flushing all SSTables to S3',
              'By comparing only row counts',
            ],
            correctIndex: 0,
            explanation: 'Merkle Trees localize divergent key ranges in O(log N) hash exchanges before syncing only the differing rows.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-ns-5a',
          trackId: 'nosql',
          worldId: 'nosql-quorum-consistency',
          question: 'What condition guarantees quorum read/write overlap in a leaderless replicated store with N replicas?',
          answer: '`R + W > N` (strictly greater than N), e.g., `N=3, W=2, R=2`, assuming strict quorums without sloppy handoffs.',
          memoryHook: 'R + W > N guarantees reader and writer shake hands on >= 1 replica.',
        },
      ],
      codex: [
        {
          heading: 'Quorum Consistency & Anti-Entropy',
          summary: 'Tune latency, availability, and consistency intentionally.',
          bullets: [
            'Use `LOCAL_QUORUM` in multi-region Cassandra so writes stay fast within region while preserving local overlap.',
            'Beware Last-Write-Wins (LWW) clock skew; use Lightweight Transactions (Paxos) or DynamoDB TransactWriteItems for strict CAS.',
            'Run scheduled anti-entropy Merkle Tree repairs well within `gc_grace_seconds`.',
          ],
        },
      ],
    },
    {
      id: 'nosql-streams-global',
      trackId: 'nosql',
      order: 6,
      tier: 3,
      name: 'Streams, TTL, Transactions & Multi-Region Scale',
      subtitle: 'Change Data Capture (DynamoDB Streams), Outbox Pattern, Global Tables & Event-Driven Sync',
      summary:
        'Connect DynamoDB cleanly to Search, Analytics, and Multi-Region users: pair TransactWriteItems with DynamoDB Streams (CDC) for reliable Outbox event publishing and active-active Global Tables!',
      archetype3D: 'lsm-tree',
      accentColor: '#f97316',
      simulatorCode: `// Transactional Outbox + DynamoDB Streams CDC:
TransactWriteItems([
  Put(Order #1099),
  Update(Inventory sku="nvme", stock -= 1, Condition: stock >= 1)
])
// Stream captures change -> Lambda indexes to Elasticsearch + Data Lake!`,
      simulatorSteps: [
        {
          id: 'gl1',
          title: '1. TransactWriteItems guarantees atomic multi-item ACID',
          activeLines: [2, 3, 4],
          narrative: 'All-or-nothing across up to 100 items using 2-phase commit (`2x WCU` cost)—ideal for inventory reservations and idempotency guards.',
          metrics: [
            { label: 'Atomicity', value: 'All-or-nothing (<=100 items)', tone: 'emerald' },
            { label: 'Cost', value: '2x WCU (Prepare + Commit)', tone: 'amber' },
          ],
          visualCue: 'lsm-memtable',
        },
        {
          id: 'gl2',
          title: '2. Streams + Lambda eliminate Dual-Write Bugs',
          activeLines: [6],
          narrative: 'Instead of writing to DynamoDB AND Kafka in app code (which fails halfway on crashes), DynamoDB Streams reliably capture every committed mutation in order per key!',
          metrics: [
            { label: 'Ordering', value: 'Strict per-item order', tone: 'cyan' },
            { label: 'Pattern', value: 'CDC / Transactional Outbox', tone: 'purple' },
          ],
          visualCue: 'lsm-sstable',
        },
        {
          id: 'gl3',
          title: '3. Free TTL Expiration + Global Tables',
          activeLines: [1],
          narrative: 'DynamoDB TTL deletes expired items automatically for **0 WCU** (and emits a Stream event for archiving to S3!). Active-active Global Tables serve users <10ms worldwide.',
          metrics: [
            { label: 'TTL Cost', value: '0 WCU (Free!)', tone: 'emerald' },
            { label: 'Global Tables', value: 'Active-Active Multi-Region', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `GET_ITEM PK="ORG#acme" SK="ORDER#2025-03-17#1008"`,
      sandboxGoalTip: 'Think of DynamoDB as your ultra-fast OLTP source of truth feeding Elasticsearch/Analytics asynchronously via CDC Streams!',
      missions: [
        {
          id: 'nosql-w6-m1',
          kind: 'predict',
          title: 'Eliminate the Dual-Write Race Condition',
          prompt: 'Your app writes an order to DynamoDB, then publishes an event to Kafka. If the pod crashes right after DynamoDB succeeds, the Kafka event is lost forever. Best fix?',
          code: `await dynamo.putItem(order);
// <-- POD CRASHES HERE!
await kafka.publish("order.created", order);`,
          options: [
            'Use DynamoDB Streams (CDC) to reliably stream committed mutations downstream (or Transactional Outbox)',
            'Publish to Kafka first, then DynamoDB',
            'Wrap both calls in a JavaScript try/catch',
            'Increase DynamoDB RCU',
          ],
          correctIndex: 0,
          explanation: 'Dual writes across two independent distributed systems cannot be atomic; CDC Streams guarantee at-least-once delivery for every committed DB write!',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-nosql-6',
        name: 'Dualwrite the Desynced',
        title: 'Sovereign of Global Partitions',
        flavor: 'Corrupts downstream analytics with half-completed dual writes and active-active conflict races.',
        xpReward: 240,
        shields: [
          {
            id: 'bs-ns6-1',
            name: 'Transaction Cost Shield',
            category: 'Correctness',
            prompt: 'How many WCU does `TransactWriteItems` consume compared to standard `PutItem`?',
            options: ['2x WCU (prepare phase + commit phase)', '1x WCU', '0.5x WCU', '10x WCU'],
            correctIndex: 0,
            explanation: 'DynamoDB transactions perform a two-phase commit internally, billing 2x WCU per item.',
          },
          {
            id: 'bs-ns6-2',
            name: 'TTL Precision Shield',
            category: 'Edge Cases',
            prompt: 'Can you rely on DynamoDB TTL to hide an expired coupon the EXACT second its timestamp passes?',
            options: [
              'No — background TTL deletion can take minutes to hours (typically <48h); always also check `expiresAt > now` in your application!',
              'Yes, guaranteed within 10 milliseconds',
              'Yes, if you use Strongly Consistent reads',
              'TTL only deletes whole tables',
            ],
            correctIndex: 0,
            explanation: 'Always filter expired timestamps in app logic and use TTL for free asynchronous storage reclamation.',
          },
          {
            id: 'bs-ns6-3',
            name: 'Global Tables Conflict Shield',
            category: 'Scale & Internals',
            prompt: 'In an active-active DynamoDB Global Table, users in `us-east-1` and `eu-west-1` modify the exact same counter item at the exact same millisecond. How does DynamoDB resolve it?',
            options: [
              'Last-Writer-Wins (LWW) based on timestamp—so avoid concurrent multi-region mutations on the same hot counter (use per-region items instead)!',
              'Automatically sums both increments',
              'Blocks writes globally with distributed locks',
              'Deletes the item',
            ],
            correctIndex: 0,
            explanation: 'LWW can lose concurrent cross-region increments; shard counters per region (`REGION#us`, `REGION#eu`) or route single-entity writes to a home region.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-ns-6a',
          trackId: 'nosql',
          worldId: 'nosql-streams-global',
          question: 'Why must you still check `expiresAt > now` in application code when using DynamoDB TTL?',
          answer: 'DynamoDB TTL reclaims expired items asynchronously in the background (for 0 WCU), which may lag behind the exact expiration timestamp.',
          memoryHook: 'TTL cleans storage for free; app code enforces the exact clock.',
        },
      ],
      codex: [
        {
          heading: 'CDC Streams, TTL & Global Scale',
          summary: 'Event-driven NoSQL pipelines without dual-write drift.',
          bullets: [
            'Use DynamoDB Streams / CDC to sync to Search, Analytics, and Event Buses reliably.',
            'Use TTL for free (0 WCU) data lifecycle cleanup + S3 archival triggers.',
            'Remember Global Tables resolve concurrent cross-region conflicts via Last-Writer-Wins.',
          ],
        },
      ],
    },
  ],
  crises: [
    {
      id: 'cr-ns-1',
      trackId: 'nosql',
      severity: 'SEV-1',
      title: 'DynamoDB Throttling 80% of Writes During Live Vote!',
      symptom: 'All 40,000 votes/sec write to `PK="CONTEST#finale_2026"`.',
      metricAlert: 'ProvisionedThroughputExceededException on 1 partition',
      options: [
        'Enable Write Sharding by salting PK across 64 buckets (`CONTEST#finale_2026#0..63`)',
        'Switch to `SCAN`',
        'Enable Strongly Consistent reads',
        'Add an LSI',
      ],
      correctIndex: 0,
      resolutionNote: 'Write sharding breaks the 1,000 WCU single-partition ceiling cleanly across 64 partitions.',
    },
    {
      id: 'cr-ns-2',
      trackId: 'nosql',
      severity: 'SEV-1',
      title: 'Cassandra Queue Reads Timing Out With 50 Live Rows!',
      symptom: 'A worker queue inserts and deletes 2M rows/day in one Cassandra partition.',
      metricAlert: 'ReadFailure: Scanned over 100,000 tombstones',
      options: [
        'Migrate the FIFO queue out of Cassandra to Kafka / Redis Streams / SQS',
        'Add `ALLOW FILTERING`',
        'Lower Replication Factor to 1',
        'Disable Bloom Filters',
      ],
      correctIndex: 0,
      resolutionNote: 'LSM-Tree deletes produce tombstones; never use Cassandra as a high-churn delete queue.',
    },
    {
      id: 'cr-ns-3',
      trackId: 'nosql',
      severity: 'SEV-2',
      title: 'AWS DynamoDB Bill Jumped 18x Overnight!',
      symptom: 'A new admin screen runs `SCAN` with `FilterExpression: tier = "Enterprise"` every 5 seconds.',
      metricAlert: 'ConsumedReadCapacityUnits: 45,000/sec (returning 12 rows)',
      options: [
        'Create a Sparse GSI on `tier` (or `GSI1PK="TIER#Enterprise"`) and replace `SCAN` with `QUERY`',
        'Add more attributes to `FilterExpression`',
        'Switch to `TransactGetItems`',
        'Reduce item TTL',
      ],
      correctIndex: 0,
      resolutionNote: 'FilterExpression still bills for the entire scanned table; a Sparse GSI drops RCU by 99.9%.',
    },
    {
      id: 'cr-ns-4',
      trackId: 'nosql',
      severity: 'SEV-1',
      title: 'Base Table Writes Throttled Even With 80% Free Base WCU!',
      symptom: 'A GSI on `orders` was under-provisioned at 50 WCU while the Base Table receives 500 WCU.',
      metricAlert: 'GSI ThrottledRequests spiking -> Base Table write errors',
      options: [
        'Scale GSI WCU >= Base Table WCU (or enable On-Demand / Auto-Scaling on the GSI)',
        'Delete the Base Table PK',
        'Switch reads to `ConsistentRead: true`',
        'Restart clients',
      ],
      correctIndex: 0,
      resolutionNote: 'Throttled GSIs exert backpressure that throttles writes on the Base Table itself!',
    },
    {
      id: 'cr-ns-5',
      trackId: 'nosql',
      severity: 'SEV-2',
      title: 'Stale Reads Seen Right After Writes in Cassandra (N=3)!',
      symptom: 'App writes with `W = ONE` and reads with `R = ONE`.',
      metricAlert: 'Users see old profile immediately after saving',
      options: [
        'Use `W = LOCAL_QUORUM` and `R = LOCAL_QUORUM` so `R + W > N` (2 + 2 > 3)',
        'Increase `gc_grace_seconds`',
        'Disable CommitLog',
        'Run `SCAN` instead',
      ],
      correctIndex: 0,
      resolutionNote: '`QUORUM` reads + writes guarantee replica overlap via `R + W > N`.',
    },
    {
      id: 'cr-ns-6',
      trackId: 'nosql',
      severity: 'SEV-2',
      title: 'Expired Promo Codes Still Working 3 Hours Past Expiry!',
      symptom: 'App relied exclusively on DynamoDB TTL to delete expired promo items.',
      metricAlert: '240 expired promos redeemed',
      options: [
        'Enforce `expiresAt > now` check in application code/ConditionExpression alongside TTL',
        'Set TTL to negative values',
        'Switch to Cassandra',
        'Use `W = ALL`',
      ],
      correctIndex: 0,
      resolutionNote: 'TTL deletion is asynchronous background cleanup; always verify expiration timestamps in app logic.',
    },
  ],
};
