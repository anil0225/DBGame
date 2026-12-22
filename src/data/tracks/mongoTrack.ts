import { TrackCurriculum } from '../../types/game';
import { TRACKS_META } from '../tracksMeta';

export const MONGO_TRACK: TrackCurriculum = {
  meta: TRACKS_META.mongodb,
  starterSamples: [
    {
      label: 'Find Paid Enterprise Orders',
      query: `db.orders.find({ status: "paid", total: { $gte: 1500 } })`,
    },
    {
      label: 'Revenue by Region Pipeline',
      query: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $group: { _id: "$region", revenue: { $sum: "$total" }, count: { $sum: 1 } } },
  { $sort: { revenue: -1 } }
])`,
    },
    {
      label: 'Unwind & Lookup Products',
      query: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $unwind: "$items" },
  { $group: { _id: "$items", soldCount: { $sum: 1 } } },
  { $sort: { soldCount: -1 } }
])`,
    },
    {
      label: 'Query Array Tags',
      query: `db.users.find({ tags: "mongodb", score: { $gte: 90 } })`,
    },
  ],
  worlds: [
    {
      id: 'mongo-modeling-crud',
      trackId: 'mongodb',
      order: 1,
      tier: 1,
      name: 'Document Modeling: Embed vs Reference',
      subtitle: 'BSON 16 MB limit, data accessed together, bounded arrays & CRUD operators',
      summary:
        'Rule #1 of MongoDB schema design: data that is accessed together should be stored together—EXCEPT unbounded arrays that blow past the 16 MB BSON document limit.',
      archetype3D: 'mongo-pipeline',
      accentColor: '#10b981',
      simulatorCode: `// Good: Embed bounded line items inside Order
db.orders.find({ status: "paid", region: "us-east" })
// Anti-pattern: Unbounded array of 500,000 comments inside Post!
// Fix: Store comments in a separate collection referencing postId`,
      simulatorSteps: [
        {
          id: 'mg1',
          title: '1. Embed 1-to-Few bounded subdocuments',
          activeLines: [1, 2],
          narrative: 'Order line items (typically 1–20 items) live inside the Order document—1 single disk seek reads the whole aggregate with zero JOINs.',
          metrics: [
            { label: 'Read Pattern', value: '1 atomic document read', tone: 'emerald' },
            { label: 'BSON Cap', value: '16 MB max per doc', tone: 'amber' },
          ],
          visualCue: 'stage-1',
        },
        {
          id: 'mg2',
          title: '2. Reference 1-to-Squillions unbounded data',
          activeLines: [3, 4],
          narrative: 'Appending millions of logs/comments into an array forces repeated document reallocation on disk and eventually crashes at 16 MB.',
          metrics: [
            { label: 'Anti-Pattern', value: 'Unbounded Array Growth', tone: 'rose' },
            { label: 'Fix', value: 'Bucket Pattern or FK Ref', tone: 'cyan' },
          ],
          visualCue: 'stage-2',
        },
        {
          id: 'mg3',
          title: '3. Extended Reference caches hot read fields',
          activeLines: [2],
          narrative: 'Duplicate immutable/rarely-changing display fields (like `customerName`) inside `orders` while keeping full customer details in `customers`.',
          metrics: [
            { label: 'Pattern', value: 'Extended Reference', tone: 'purple' },
            { label: 'Joins Saved', value: '95% of reads', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `db.orders.find({ status: "paid", total: { $gte: 1500 } })`,
      sandboxGoalTip: 'Run `db.orders.find(...)` and inspect the IXSCAN vs COLLSCAN plan output below!',
      missions: [
        {
          id: 'mongo-w1-m1',
          kind: 'predict',
          title: 'Prevent the 16 MB Unbounded Array Trap',
          prompt: 'An IoT platform stores 1 reading/second per sensor inside a single `sensor.readings[]` array. After 4 months writes crash with BSONObjectTooLarge. Best pattern?',
          code: `{ _id: "sensor_1", readings: [ /* 10,000,000 objects! */ ] }`,
          options: [
            'Bucket Pattern (group 1 hour / 100 readings per bucket document) or MongoDB Time-Series collection',
            'Compress field names to 1 letter',
            'Split into 2 arrays inside the same document',
            'Disable WiredTiger journaling',
          ],
          correctIndex: 0,
          explanation: 'The Bucket Pattern bounds document size predictably, dramatically reduces index entries, and keeps sequential time slices compact on disk.',
          xp: 70,
        },
        {
          id: 'mongo-w1-m2',
          kind: 'sandbox-query',
          title: 'Live MongoDB: Filter High-Value Paid Orders',
          prompt: 'Query `db.orders.find(...)` for orders where `status` is `"paid"` and `total` is `$gte: 2000`.',
          starterQuery: `db.orders.find({ status: "paid", total: { $gte: 2000 } })`,
          solutionQuery: `db.orders.find({ status: "paid", total: { $gte: 2000 } })`,
          hint: 'Use `{ status: "paid", total: { $gte: 2000 } }` inside `db.orders.find(...)`.',
          validation: {
            mustContainQueryTokens: ['db.orders.find', '$gte'],
            mustContainOutput: ['ord_1', 'ord_5'],
            mustMatchRowCount: 2,
          },
          explanation: 'Both `ord_1` (2400) and `ord_5` (3100) returned—and notice the query plan hit the compound index on `status`!',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-mongo-1',
        name: 'Bsonzilla 16MB',
        title: 'Devourer of Unbounded Arrays',
        flavor: 'Bloats documents until WiredTiger pages thrash and writes explode past 16 MB.',
        xpReward: 155,
        shields: [
          {
            id: 'bs-mg1-1',
            name: 'Atomicity Boundary Shield',
            category: 'Correctness',
            prompt: 'In MongoDB, what write scope is ALWAYS atomic out-of-the-box without requiring a multi-document transaction?',
            options: ['A single document write (including its embedded subdocuments)', 'An entire collection', 'Two documents in different shards', 'Every $lookup join'],
            correctIndex: 0,
            explanation: 'Single-document atomicity is why embedding tightly-coupled bounded entities simplifies concurrency enormously.',
          },
          {
            id: 'bs-mg1-2',
            name: 'Document Size Shield',
            category: 'Edge Cases',
            prompt: 'A user document embeds a `followers: [userId, ...]` array. A celebrity reaches 2 million followers. What goes wrong?',
            options: [
              'Exceeds 16 MB BSON limit + massive multikey index updates on every follow',
              'Nothing—MongoDB auto-splits arrays',
              'Only queries on `_id` fail',
              'Read speed becomes O(1)',
            ],
            correctIndex: 0,
            explanation: 'Store high-cardinality edges in a separate `follows` collection (`{ followerId, followeeId }`) instead of an unbounded array.',
          },
          {
            id: 'bs-mg1-3',
            name: 'Working Set Shield',
            category: 'Scale & Internals',
            prompt: 'Why should rarely-accessed 2 MB PDF text blobs be moved out of the frequently-queried `users` document?',
            options: [
              'Loading bloated documents wastes WiredTiger RAM cache (working set), evicting hot indexes and active documents',
              'MongoDB cannot store strings longer than 1 KB',
              'Projections prevent disk reads of large fields',
              'It disables replica sets',
            ],
            correctIndex: 0,
            explanation: 'WiredTiger loads whole documents into cache even if you project only 2 fields—use the Subset Pattern to keep hot docs lean!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-mg-1a',
          trackId: 'mongodb',
          worldId: 'mongo-modeling-crud',
          question: 'When should you EMBED vs REFERENCE in MongoDB?',
          answer: 'Embed 1:1 and bounded 1:Few data read/written together; Reference unbounded 1:Many or Many:Many data that grows without bound or is accessed independently.',
          memoryHook: 'Bounded + read together = Embed; Unbounded + huge = Reference/Bucket.',
        },
      ],
      codex: [
        {
          heading: 'MongoDB Schema Patterns',
          summary: 'Embed wisely, bucket time-series, trim working sets.',
          bullets: [
            'Single-document writes are always atomic—embed tightly coupled bounded subdocs.',
            'Use the Bucket Pattern for IoT/logs/metrics to avoid 16 MB blowups.',
            'Use the Subset Pattern to keep hot documents small in WiredTiger RAM cache.',
          ],
        },
      ],
    },
    {
      id: 'mongo-query-operators',
      trackId: 'mongodb',
      order: 2,
      tier: 1,
      name: 'Query Operators & Multikey Arrays',
      subtitle: 'Array matching, $in/$elemMatch, projections & schema validation',
      summary:
        'MongoDB treats array fields natively—matching `tags: "mongodb"` matches any document containing `"mongodb"`. Learn when `$elemMatch` is required and how projections trim wire payloads.',
      archetype3D: 'mongo-pipeline',
      accentColor: '#34d399',
      simulatorCode: `db.users.find(
  { tags: "mongodb", score: { $gte: 90 } },
  { name: 1, role: 1, score: 1 }
)`,
      simulatorSteps: [
        {
          id: 'mq1',
          title: '1. Multikey array match',
          activeLines: [2],
          narrative: 'Matching `tags: "mongodb"` checks if the array field contains `"mongodb"`—backed by a Multikey Index!',
          metrics: [
            { label: 'Index Type', value: 'Multikey Index', tone: 'emerald' },
            { label: 'Matched Users', value: 'Ada & Priya', tone: 'cyan' },
          ],
          visualCue: 'stage-1',
        },
        {
          id: 'mq2',
          title: '2. $elemMatch binds multiple predicates to ONE element',
          activeLines: [2],
          narrative: 'Without `$elemMatch`, `{ "items.qty": { $gt: 2 }, "items.price": { $lt: 50 } }` can match two DIFFERENT array elements!',
          metrics: [
            { label: 'Without $elemMatch', value: 'Cross-element match!', tone: 'rose' },
            { label: 'With $elemMatch', value: 'Same element required', tone: 'emerald' },
          ],
          visualCue: 'stage-2',
        },
        {
          id: 'mq3',
          title: '3. Projection trims network payload',
          activeLines: [3],
          narrative: 'Specifying `{ name: 1, role: 1, score: 1 }` avoids shipping unused fields over the wire—and enables Covered Queries when all fields live in the index.',
          metrics: [
            { label: 'Wire Reduction', value: '60% smaller JSON', tone: 'purple' },
            { label: 'Covered Query', value: 'Add _id: 0 + index', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `db.users.find({ tags: "mongodb", score: { $gte: 90 } }, { name: 1, role: 1, score: 1 })`,
      sandboxGoalTip: 'Try projecting specific fields as the second argument to `db.users.find(filter, projection)`!',
      missions: [
        {
          id: 'mongo-w2-m1',
          kind: 'sandbox-query',
          title: 'Live MongoDB: Find Enterprise Architects',
          prompt: 'Query `db.users.find(...)` to return all users with `tier: "enterprise"` and `tags: "mongodb"`.',
          starterQuery: `db.users.find({ tier: "enterprise", tags: "mongodb" })`,
          solutionQuery: `db.users.find({ tier: "enterprise", tags: "mongodb" })`,
          hint: 'Pass `{ tier: "enterprise", tags: "mongodb" }` to `db.users.find(...)`.',
          validation: {
            mustContainQueryTokens: ['db.users.find', 'enterprise'],
            mustContainOutput: ['Ada Chen', 'Priya Nair'],
            mustMatchRowCount: 2,
          },
          explanation: 'Ada Chen and Priya Nair both match via the `tier` index prefix and array tag filter!',
          xp: 85,
        },
        {
          id: 'mongo-w2-m2',
          kind: 'predict',
          title: 'The Classic Array `$elemMatch` Trap',
          prompt: 'Document has `scores: [{ subject: "sql", pts: 95 }, { subject: "redis", pts: 40 }]`. Does `find({ "scores.subject": "redis", "scores.pts": { $gt: 90 } })` match it?',
          code: `{ scores: [
  { subject: "sql", pts: 95 },
  { subject: "redis", pts: 40 }
]}`,
          options: [
            'YES (bug!) — one element matched subject="redis" and a different element matched pts>90; use `$elemMatch`!',
            'NO — MongoDB automatically requires the same element',
            'Throws a syntax error',
            'Matches only if sorted',
          ],
          correctIndex: 0,
          explanation: 'Always wrap multi-field predicates on an array of objects inside `$elemMatch: { subject: "redis", pts: { $gt: 90 } }`.',
          xp: 75,
        },
      ],
      boss: {
        id: 'boss-mongo-2',
        name: 'Multikey Mimic',
        title: 'Weaver of Cross-Element Illusions',
        flavor: 'Fools developers with array-of-objects predicates and parallel multikey index errors.',
        xpReward: 165,
        shields: [
          {
            id: 'bs-mg2-1',
            name: '$elemMatch Shield',
            category: 'Correctness',
            prompt: 'Which query matches ONLY orders containing a single item where `sku === "nvme"` AND `qty >= 2`?',
            options: [
              '{ items: { $elemMatch: { sku: "nvme", qty: { $gte: 2 } } } }',
              '{ "items.sku": "nvme", "items.qty": { $gte: 2 } }',
              '{ items: { $in: ["nvme", 2] } }',
              '{ items: { $all: ["nvme"] } }',
            ],
            correctIndex: 0,
            explanation: '`$elemMatch` enforces that all nested conditions hold simultaneously on the same array element.',
          },
          {
            id: 'bs-mg2-2',
            name: 'Parallel Array Index Shield',
            category: 'Edge Cases',
            prompt: 'What happens if you try to create a compound index `{ tags: 1, categories: 1 }` when BOTH `tags` and `categories` are arrays in the same document?',
            options: [
              'MongoDB rejects it (`cannot index parallel arrays`) to prevent Cartesian index explosion',
              'MongoDB zips the two arrays together',
              'It silently ignores the second array',
              'It runs twice as fast',
            ],
            correctIndex: 0,
            explanation: 'A compound index can have at most ONE array field; otherwise index size grows by `len(A) * len(B)` per document.',
          },
          {
            id: 'bs-mg2-3',
            name: 'Covered Query Shield',
            category: 'Scale & Internals',
            prompt: 'You have index `{ email: 1, name: 1 }`. Why is `find({ email: "a@b.io" }, { name: 1 })` NOT a Covered Query?',
            options: [
              'Because `_id` is returned by default and is NOT in the index—you must explicitly pass `{ name: 1, _id: 0 }`!',
              'Because `find()` never uses covered queries',
              'Because email is a string',
              'Because projection has only 1 field',
            ],
            correctIndex: 0,
            explanation: 'Omitting `_id: 0` forces a full document FETCH from WiredTiger even when every other projected field is in the index.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-mg-2a',
          trackId: 'mongodb',
          worldId: 'mongo-query-operators',
          question: 'Why must you include `_id: 0` in projections to achieve a MongoDB Covered Query (`totalDocsExamined: 0`)?',
          answer: 'MongoDB always projects `_id` by default; unless `_id` is in the index or excluded with `_id: 0`, the engine must fetch the document from disk.',
          memoryHook: 'Zero disk fetch needs `_id: 0`!',
        },
      ],
      codex: [
        {
          heading: 'Array Queries & Covered Projections',
          summary: 'Exact array matching with zero surprise scans.',
          bullets: [
            'Use `$elemMatch` whenever matching 2+ fields on the same subdocument in an array.',
            'Compound indexes allow at most ONE array field (no parallel multikey indexes).',
            'Exclude `_id: 0` in projections when every requested field lives in the index for zero-fetch Covered Queries.',
          ],
        },
      ],
    },
    {
      id: 'mongo-aggregation',
      trackId: 'mongodb',
      order: 3,
      tier: 2,
      name: 'Aggregation Pipeline Mastery',
      subtitle: '$match early, $unwind, $group, $lookup, $facet & memory limits',
      summary:
        'The Aggregation Pipeline transforms streams of documents stage-by-stage directly inside the database engine. Ordering `$match` and `$sort` early unlocks indexes and keeps pipelines blazingly fast.',
      archetype3D: 'mongo-pipeline',
      accentColor: '#14b8a6',
      simulatorCode: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $group: { _id: "$region", totalRev: { $sum: "$total" } } },
  { $sort: { totalRev: -1 } },
  { $limit: 3 }
])`,
      simulatorSteps: [
        {
          id: 'ag1',
          title: '1. $match FIRST uses indexes & slashes volume',
          activeLines: [2],
          narrative: 'Placing `$match` at stage 1 uses B-Tree indexes (`IXSCAN`) and drops unpaid orders before any grouping or memory allocation happens.',
          metrics: [
            { label: 'Index Used?', value: 'YES (stage 1 $match)', tone: 'emerald' },
            { label: 'Docs Passing', value: '4 of 6 orders', tone: 'cyan' },
          ],
          visualCue: 'stage-1',
        },
        {
          id: 'ag2',
          title: '2. $group aggregates into region buckets',
          activeLines: [3],
          narrative: 'Documents fold into per-region buckets (`us-east`, `us-west`, `eu-north`) summing `$total`. Remember: each `$group` stage has a 100 MB RAM budget without disk spill.',
          metrics: [
            { label: 'Groups', value: '3 regions', tone: 'purple' },
            { label: 'RAM Cap', value: '100 MB (allowDiskUse)', tone: 'amber' },
          ],
          visualCue: 'stage-2',
        },
        {
          id: 'ag3',
          title: '3. $sort + $limit coalesce into Top-K heap',
          activeLines: [4, 5],
          narrative: 'MongoDB optimizes `$sort` immediately followed by `$limit` into a bounded in-memory Top-K priority queue instead of sorting all documents!',
          metrics: [
            { label: 'Optimization', value: 'Top-K Sort Coalescing', tone: 'emerald' },
            { label: 'Winner', value: 'us-east ($3,700)', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $group: { _id: "$region", revenue: { $sum: "$total" }, orders: { $sum: 1 } } },
  { $sort: { revenue: -1 } }
])`,
      sandboxGoalTip: 'Try adding `{ $unwind: "$items" }` before `$group` to count how many times each SKU was sold!',
      missions: [
        {
          id: 'mongo-w3-m1',
          kind: 'wire-order',
          title: 'Optimize Pipeline Stage Order',
          prompt: 'Order these Aggregation Pipeline stages for maximum index usage and minimum memory consumption.',
          items: [
            { id: 'match', label: '$match { status: "paid" }', detail: 'Prune docs via index first' },
            { id: 'unwind', label: '$unwind "$items"', detail: 'Expand only matching paid orders' },
            { id: 'group', label: '$group by "$items"', detail: 'Sum quantities per SKU' },
            { id: 'sort', label: '$sort { revenue: -1 }', detail: 'Sort tiny grouped summary' },
            { id: 'limit', label: '$limit 5', detail: 'Return top 5 SKUs' },
          ],
          correctOrder: ['match', 'unwind', 'group', 'sort', 'limit'],
          explanation: 'Always filter with `$match` BEFORE `$unwind`, `$lookup`, or `$group` so you never multiply or sort discarded documents!',
          xp: 80,
        },
        {
          id: 'mongo-w3-m2',
          kind: 'sandbox-query',
          title: 'Live MongoDB: Paid Revenue by Customer',
          prompt: 'Write an `aggregate` pipeline on `db.orders` that matches `status: "paid"`, groups by `_id: "$customer"` summing `revenue: { $sum: "$total" }`, and sorts by `revenue: -1`.',
          starterQuery: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $group: { _id: "$customer", revenue: { $sum: "$total" } } },
  { $sort: { revenue: -1 } }
])`,
          solutionQuery: `db.orders.aggregate([
  { $match: { status: "paid" } },
  { $group: { _id: "$customer", revenue: { $sum: "$total" } } },
  { $sort: { revenue: -1 } }
])`,
          hint: 'Use `$match`, `$group` with `_id: "$customer"`, and `$sort: { revenue: -1 }`.',
          validation: {
            mustContainQueryTokens: ['aggregate', '$match', '$group', '$sort'],
            mustContainOutput: ['Acme Cloud', '3700', 'Solstice AI', '3100'],
            mustMatchRowCount: 3,
          },
          explanation: 'Pipeline complete! Acme Cloud leads at $3,700 followed by Solstice AI ($3,100) and Nordic Pay ($1,650).',
          xp: 100,
        },
      ],
      boss: {
        id: 'boss-mongo-3',
        name: 'Unwindor the Memory Spiller',
        title: 'Bane of 100MB Pipelines',
        flavor: 'Blows pipeline RAM caps by running $unwind and $lookup before filtering.',
        xpReward: 190,
        shields: [
          {
            id: 'bs-mg3-1',
            name: 'Early $match Shield',
            category: 'Correctness',
            prompt: 'Why should `$match` NEVER be placed after `$group` if it only filters raw document fields like `status: "paid"`?',
            options: [
              'After `$group`, MongoDB cannot use collection indexes and has already wasted CPU/RAM aggregating excluded documents',
              '`$match` is illegal after `$group`',
              '`$group` deletes all string fields',
              'MongoDB runs stages in reverse order',
            ],
            correctIndex: 0,
            explanation: 'Put raw-field `$match` at the very start of the pipeline to leverage `IXSCAN` and prune early.',
          },
          {
            id: 'bs-mg3-2',
            name: '$lookup Index Shield',
            category: 'Edge Cases',
            prompt: 'You run `$lookup: { from: "products", localField: "sku", foreignField: "sku", as: "prod" }` on 50,000 orders. Why is it crawling at 25 seconds?',
            options: [
              'Missing index on `products.sku` (`foreignField`), causing 50,000 full collection scans on `products`!',
              '`$lookup` cannot join strings',
              'You forgot `$limit`',
              'WiredTiger compresses `_id`',
            ],
            correctIndex: 0,
            explanation: 'Always index the `foreignField` of a `$lookup` target collection!',
          },
          {
            id: 'bs-mg3-3',
            name: 'Top-K Coalesce Shield',
            category: 'Scale & Internals',
            prompt: 'How does placing `$limit: 10` immediately after `$sort: { total: -1 }` protect memory on a 5M-doc stream?',
            options: [
              'MongoDB uses a bounded 10-element Top-K heap instead of buffering all 5M documents in RAM for sorting',
              'It skips sorting completely',
              'It reads only the first 10 docs on disk',
              'It disables WiredTiger cache',
            ],
            correctIndex: 0,
            explanation: 'Sort+Limit coalescing keeps RAM usage O(K) instead of O(N)!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-mg-3a',
          trackId: 'mongodb',
          worldId: 'mongo-aggregation',
          question: 'Which field MUST be indexed to keep `$lookup` fast at scale?',
          answer: 'The `foreignField` on the target (`from`) collection—otherwise every input document triggers a `COLLSCAN` on the foreign collection.',
          memoryHook: 'Index the foreign door before `$lookup` knocks 50,000 times.',
        },
      ],
      codex: [
        {
          heading: 'Aggregation Pipeline Best Practices',
          summary: 'Fast, index-backed document analytics.',
          bullets: [
            'Place `$match` and `$sort` as early as possible to use B-Tree indexes.',
            'Always index the `foreignField` used by `$lookup`.',
            'Pair `$sort` + `$limit` directly to trigger O(K) Top-K sort coalescing.',
          ],
        },
      ],
    },
    {
      id: 'mongo-esr-indexes',
      trackId: 'mongodb',
      order: 4,
      tier: 2,
      name: 'ESR Compound Indexes & Explain Plans',
      subtitle: 'Equality → Sort → Range rule, blocking SORT stages, TTL & Partial Indexes',
      summary:
        'In MongoDB, the **ESR Rule (Equality → Sort → Range)** is the #1 key to eliminating blocking in-memory `SORT` stages and cutting `totalKeysExamined` by 100x.',
      archetype3D: 'btree',
      accentColor: '#059669',
      simulatorCode: `// Query: find({ status: "paid", total: { $gt: 1000 } }).sort({ region: 1 })
// Bad index (E-R-S): { status: 1, total: 1, region: 1 } -> Blocking SORT!
// Optimal (E-S-R):   { status: 1, region: 1, total: 1 } -> Index-sorted IXSCAN!`,
      simulatorSteps: [
        {
          id: 'esr1',
          title: '1. E — Equality fields narrow the prefix first',
          activeLines: [1, 3],
          narrative: '`status: "paid"` jumps directly to the single contiguous block of paid orders in the B-Tree.',
          metrics: [
            { label: 'Step 1 (E)', value: 'status = "paid"', tone: 'emerald' },
            { label: 'Scan Type', value: 'IXSCAN', tone: 'cyan' },
          ],
          visualCue: 'btree-root',
        },
        {
          id: 'esr2',
          title: '2. S — Sort field comes BEFORE Range!',
          activeLines: [3],
          narrative: 'Within `status="paid"`, entries are ALREADY sorted by `region: 1`—completely eliminating an expensive 32 MB-capped blocking `SORT` stage!',
          metrics: [
            { label: 'Step 2 (S)', value: 'region: 1 (pre-sorted)', tone: 'purple' },
            { label: 'Blocking SORT?', value: 'ELIMINATED!', tone: 'emerald' },
          ],
          visualCue: 'btree-branch',
        },
        {
          id: 'esr3',
          title: '3. R — Range field filters last',
          activeLines: [3],
          narrative: '`total > 1000` evaluates last while streaming already-sorted results cleanly.',
          metrics: [
            { label: 'Step 3 (R)', value: 'total > 1000', tone: 'amber' },
            { label: 'Golden Mnemonic', value: 'E -> S -> R', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `db.orders.find({ status: "paid", region: "us-east" })`,
      sandboxGoalTip: 'Compare `db.orders.find({ status: "paid" })` (IXSCAN) vs `db.orders.find({ total: { $gt: 1000 } })` (COLLSCAN) in the plan inspector!',
      missions: [
        {
          id: 'mongo-w4-m1',
          kind: 'fill-blank',
          title: 'Apply the MongoDB ESR Index Rule',
          prompt: 'Design the optimal compound index for `db.events.find({ tenantId: "t1", score: { $gte: 80 } }).sort({ createdAt: -1 })`.',
          codeTemplate: `db.events.createIndex({
  {{0}}: 1,
  {{1}}: -1,
  {{2}}: 1
})`,
          blanks: [
            { answer: 'tenantId', hint: 'E — Equality predicate' },
            { answer: 'createdAt', hint: 'S — Sort field before range' },
            { answer: 'score', hint: 'R — Range predicate ($gte)' },
          ],
          tokenBank: ['tenantId', 'createdAt', 'score', '_id'],
          explanation: 'ESR = Equality (`tenantId`) → Sort (`createdAt`) → Range (`score`). Zero blocking memory sort!',
          xp: 85,
        },
        {
          id: 'mongo-w4-m2',
          kind: 'predict',
          title: 'Reading `explain("executionStats")`',
          prompt: 'Explain reports: `nReturned: 10`, `totalKeysExamined: 10`, `totalDocsExamined: 0`, `stage: PROJECTION_COVERED`. What does this mean?',
          code: `nReturned: 10
totalKeysExamined: 10
totalDocsExamined: 0`,
          options: [
            'Perfect Covered Query — satisfied 100% from the index with zero disk document fetches!',
            'The collection is empty',
            'A full collection scan occurred',
            'The index is corrupted',
          ],
          correctIndex: 0,
          explanation: '`totalDocsExamined: 0` with `totalKeysExamined === nReturned` is the gold standard of MongoDB query performance.',
          xp: 80,
        },
      ],
      boss: {
        id: 'boss-mongo-4',
        name: 'Collscan the RAM Eater',
        title: 'Destroyer of Explain Stats',
        flavor: 'Crashes queries with `Sort exceeded memory limit of 33554432 bytes` whenever Range precedes Sort.',
        xpReward: 195,
        shields: [
          {
            id: 'bs-mg4-1',
            name: 'ESR Rule Shield',
            category: 'Correctness',
            prompt: 'Query: `find({ orgId: "x", price: { $lt: 100 } }).sort({ rating: -1 })`. Which index eliminates the blocking in-memory `SORT`?',
            options: [
              '{ orgId: 1, rating: -1, price: 1 }',
              '{ orgId: 1, price: 1, rating: -1 }',
              '{ price: 1, rating: -1, orgId: 1 }',
              '{ rating: -1 }',
            ],
            correctIndex: 0,
            explanation: 'Equality (`orgId`) → Sort (`rating`) → Range (`price`) streams documents already in rating order.',
          },
          {
            id: 'bs-mg4-2',
            name: 'TTL Index Shield',
            category: 'Edge Cases',
            prompt: 'How do MongoDB TTL indexes expire old session documents automatically?',
            options: [
              'A background monitor thread runs roughly every 60 seconds deleting docs whose Date field is older than `expireAfterSeconds`',
              'They expire instantaneously to the millisecond',
              'They work on integer Unix timestamps',
              'They require a cron job in your app',
            ],
            correctIndex: 0,
            explanation: 'TTL indexes require a BSON `Date` field (not epoch integers) and purge via a background thread ~every 60s.',
          },
          {
            id: 'bs-mg4-3',
            name: 'Partial Index Shield',
            category: 'Scale & Internals',
            prompt: 'Only 2% of your 100M orders have `status: "pending"`. How do you index pending orders while saving 98% of index RAM?',
            options: [
              'Create a Partial Index with `partialFilterExpression: { status: "pending" }`',
              'Create a full compound index on all statuses',
              'Use a Hashed index',
              'Disable `_id` index',
            ],
            correctIndex: 0,
            explanation: 'Partial indexes only index matching documents—keeping the index tiny enough to stay hot in WiredTiger RAM!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-mg-4a',
          trackId: 'mongodb',
          worldId: 'mongo-esr-indexes',
          question: 'What does the MongoDB ESR rule stand for?',
          answer: 'Equality → Sort → Range: order compound index fields with exact matches first, sort field second, and range operators last.',
          memoryHook: 'ESR: Exact first, Sort second, Range last!',
        },
      ],
      codex: [
        {
          heading: 'ESR Compound Indexes & Explain',
          summary: 'Eliminate COLLSCAN and blocking SORTs.',
          bullets: [
            'Follow Equality → Sort → Range for compound indexes.',
            'Target `totalKeysExamined ≈ nReturned` in `explain("executionStats")`.',
            'Use Partial Indexes and BSON Date TTL indexes to keep index RAM lean.',
          ],
        },
      ],
    },
    {
      id: 'mongo-replicas-consistency',
      trackId: 'mongodb',
      order: 5,
      tier: 3,
      name: 'Replica Sets, Oplog & Write/Read Concerns',
      subtitle: 'Primary election, majority durability, readConcern linearizable & multi-doc ACID',
      summary:
        'A MongoDB Replica Set gives automatic failover via Raft-like elections and Oplog replication. Setting `w: "majority"` + `readConcern: "majority"` protects committed writes from failover rollbacks!',
      archetype3D: 'mongo-shards',
      accentColor: '#10b981',
      simulatorCode: `// Durable financial write across a 3-node Replica Set:
db.orders.insertOne(
  { _id: "ord_99", total: 2400 },
  { writeConcern: { w: "majority", j: true } }
)
// Primary writes to WiredTiger + Oplog -> Secondary ACKs -> Committed!`,
      simulatorSteps: [
        {
          id: 'rp1',
          title: '1. Primary records write in WiredTiger & Oplog',
          activeLines: [2, 3, 4],
          narrative: 'All writes land on the elected Primary and append idempotent operations to the capped `local.oplog.rs` collection.',
          metrics: [
            { label: 'Write Target', value: 'Primary Node', tone: 'emerald' },
            { label: 'Journal (`j: true`)', value: 'Flushed to disk WAL', tone: 'cyan' },
          ],
          visualCue: 'shard-write',
        },
        {
          id: 'rp2',
          title: '2. Secondaries tail Oplog & ACK `w: "majority"`',
          activeLines: [4, 6],
          narrative: 'With `w: "majority"`, Primary waits for at least 1 Secondary (2 of 3 nodes) to replicate before returning success—preventing rollback on crash!',
          metrics: [
            { label: 'w: 1 Risk', value: 'Rollback on Primary crash!', tone: 'rose' },
            { label: 'w: "majority"', value: 'Survives node failure', tone: 'emerald' },
          ],
          visualCue: 'shard-replicate',
        },
        {
          id: 'rp3',
          title: '3. Odd Voting Members prevent split-brain ties',
          activeLines: [1],
          narrative: 'Always deploy 3 or 5 voting nodes (never 2!) so a network partition still yields a strict majority quorum for Primary election.',
          metrics: [
            { label: 'Min HA Topology', value: '3 Voting Nodes', tone: 'purple' },
            { label: 'Multi-Doc Tx', value: 'Snapshot Isolation (4.0+)', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `db.orders.insertOne({ customer: "Vertex Bio", region: "eu-central", status: "paid", total: 2150, items: ["nvme"] })`,
      sandboxGoalTip: 'Insert a document into `orders` and then query `db.orders.find({ customer: "Vertex Bio" })` to verify persistence in the live sandbox!',
      missions: [
        {
          id: 'mongo-w5-m1',
          kind: 'predict',
          title: 'Surviving a Primary Crash Without Rollback',
          prompt: 'Payments are written with `{ writeConcern: { w: 1 } }`. Primary crashes 10ms after acknowledging a payment before Secondaries pull the oplog. What happens?',
          code: `Write -> Primary ACKs (w: 1) -> Primary dies!
Secondary elected new Primary -> missing payment!`,
          options: [
            'The payment is LOST (rolled back when old Primary rejoins); use `w: "majority"` + `j: true` for durable writes!',
            'Secondaries automatically recover it from client memory',
            'MongoDB blocks failover forever',
            'Nothing is lost because `w: 1` writes to all nodes',
          ],
          correctIndex: 0,
          explanation: '`w: "majority"` guarantees the write exists on a voting majority before ACK, so any newly elected Primary is guaranteed to have it.',
          xp: 90,
        },
        {
          id: 'mongo-w5-m2',
          kind: 'fill-blank',
          title: 'Prevent Dirty Reads Across Failovers',
          prompt: 'Combine write concern and read concern so readers ONLY ever see data that cannot be rolled back.',
          codeTemplate: `// Durable write + non-rollbackable read:
writeConcern: { w: "{{0}}" }
readConcern:  { level: "{{1}}" }`,
          blanks: [
            { answer: 'majority', hint: 'Acknowledge only after majority of voting nodes persist' },
            { answer: 'majority', hint: 'Only read data committed by a majority' },
          ],
          tokenBank: ['majority', 'local', 'available', 'nearest'],
          explanation: 'Pairing `w: "majority"` with `readConcern: "majority"` guarantees durable, rollback-free reads across Primary failovers.',
          xp: 85,
        },
      ],
      boss: {
        id: 'boss-mongo-5',
        name: 'Rollback Wraith',
        title: 'Phantom of Stale Elections',
        flavor: 'Erases `w: 1` writes during failovers and stalls 2-node clusters into read-only mode.',
        xpReward: 210,
        shields: [
          {
            id: 'bs-mg5-1',
            name: 'Quorum Math Shield',
            category: 'Correctness',
            prompt: 'Why does a 2-node Replica Set lose write availability completely when EITHER node goes down?',
            options: [
              'A majority of 2 is 2—so 1 surviving node cannot elect a Primary; always use at least 3 voting members!',
              'MongoDB forbids 2-node networks',
              'Oplog requires 4 nodes',
              'Secondaries cannot vote',
            ],
            correctIndex: 0,
            explanation: 'Quorum = `floor(N/2) + 1`. For N=2, quorum is 2 (zero fault tolerance). For N=3, quorum is 2 (tolerates 1 failure).',
          },
          {
            id: 'bs-mg5-2',
            name: 'Read Preference Shield',
            category: 'Edge Cases',
            prompt: 'Why can setting `readPreference: "secondary"` right after a write return stale results?',
            options: [
              'Oplog replication to Secondaries is asynchronous, so the Secondary may lag behind Primary',
              'Secondaries don’t have indexes',
              'Secondaries ignore projections',
              'Only Primary stores strings',
            ],
            correctIndex: 0,
            explanation: 'Read from Primary for Read-Your-Own-Writes consistency; reserve Secondary reads for analytics/reporting that tolerate lag.',
          },
          {
            id: 'bs-mg5-3',
            name: 'Oplog Window Shield',
            category: 'Scale & Internals',
            prompt: 'If a Secondary stays offline longer than the Primary’s Oplog retention window, what must happen when it rejoins?',
            options: [
              'It falls off the oplog and requires a full Initial Sync (re-copying the entire dataset)',
              'It skips missing writes silently',
              'It becomes Primary immediately',
              'WiredTiger auto-reconstructs the oplog',
            ],
            correctIndex: 0,
            explanation: 'Size your Oplog retention (`minRetentionHours`) to comfortably outlast maintenance windows and backup restores!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-mg-5a',
          trackId: 'mongodb',
          worldId: 'mongo-replicas-consistency',
          question: 'Why should a production MongoDB Replica Set always have an ODD number of voting members (e.g., 3 or 5)?',
          answer: 'An odd count avoids split-vote ties during elections and maximizes fault tolerance per node (3 tolerates 1 failure; 4 still only tolerates 1).',
          memoryHook: '3 nodes survive 1 crash; 2 nodes survive 0!',
        },
      ],
      codex: [
        {
          heading: 'Replica Sets & Durability',
          summary: 'Zero-rollback high availability.',
          bullets: [
            'Deploy 3 or 5 voting nodes for quorum resilience.',
            'Use `w: "majority"` + `readConcern: "majority"` for durable, rollback-safe transactions.',
            'Keep Oplog retention window >= 24–72 hours to avoid expensive Initial Syncs.',
          ],
        },
      ],
    },
    {
      id: 'mongo-sharding',
      trackId: 'mongodb',
      order: 6,
      tier: 3,
      name: 'Sharding, Shard Keys & Scatter-Gather Defense',
      subtitle: 'mongos routers, chunk balancing, monotonic shard-key hotspotting & targeted queries',
      summary:
        'When a single Replica Set outgrows RAM or write IOPS, Sharding partitions data horizontally across shards. Choosing the wrong Shard Key (like monotonic `_id` or low-cardinality `status`) ruins cluster throughput!',
      archetype3D: 'mongo-shards',
      accentColor: '#0d9488',
      simulatorCode: `// Sharded Cluster Routing via mongos:
// Bad Shard Key: { createdAt: 1 } -> 100% writes hit MAX chunk (Hot Shard!)
// Good Shard Key: { tenantId: 1, orderId: 1 } -> Targeted reads + balanced writes!
sh.shardCollection("app.orders", { tenantId: 1, orderId: 1 })`,
      simulatorSteps: [
        {
          id: 'sh1',
          title: '1. mongos inspects Config Servers for chunk map',
          activeLines: [1, 4],
          narrative: 'Queries containing the Shard Key (`tenantId`) route directly to 1 shard (**Targeted Query**). Omitting it forces **Scatter-Gather** across ALL shards!',
          metrics: [
            { label: 'With Shard Key', value: '1 Shard (Targeted)', tone: 'emerald' },
            { label: 'Without Shard Key', value: 'ALL Shards (Scatter-Gather)', tone: 'rose' },
          ],
          visualCue: 'shard-write',
        },
        {
          id: 'sh2',
          title: '2. Monotonic Keys create Jumbo Hot Shards',
          activeLines: [2],
          narrative: 'Range-sharding on `createdAt` or `ObjectId` sends 100% of new inserts to the single rightmost chunk on 1 shard!',
          metrics: [
            { label: 'Monotonic Key', value: '1 Shard @ 100% CPU', tone: 'rose' },
            { label: 'Fix', value: 'Hashed or Compound Key', tone: 'emerald' },
          ],
          visualCue: 'shard-replicate',
        },
        {
          id: 'sh3',
          title: '3. High-Cardinality Compound Shard Key balances all 3 goals',
          activeLines: [3, 4],
          narrative: '`{ tenantId: 1, orderId: 1 }` spreads writes across shards, isolates single-tenant queries to 1 shard, and prevents unsplitable jumbo chunks.',
          metrics: [
            { label: 'Cardinality', value: 'High (no jumbo chunks)', tone: 'emerald' },
            { label: 'Locality', value: 'Tenant queries stay local', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `db.orders.aggregate([
  { $match: { region: "us-east" } },
  { $group: { _id: "$customer", total: { $sum: "$total" } } }
])`,
      sandboxGoalTip: 'Think of `region` or `customer` as a shard key: filtering by it targets a single shard instead of scattering across the whole cluster!',
      missions: [
        {
          id: 'mongo-w6-m1',
          kind: 'predict',
          title: 'Pick the Production Shard Key',
          prompt: 'A SaaS app has 50,000 tenants (`tenantId`), 2 billion orders, and 95% of queries filter by `tenantId` + recent `orderDate`. Best Shard Key?',
          code: `A) { status: 1 }                // 3 distinct values
B) { createdAt: 1 }             // strictly increasing timestamp
C) { tenantId: 1, _id: 1 }      // high cardinality + query isolation
D) { totalAmount: 1 }           // frequently updated field`,
          options: [
            'C — `{ tenantId: 1, _id: 1 }` gives high cardinality, balanced writes across tenants, and single-shard targeted tenant queries',
            'A — `{ status: 1 }` has 3 clean buckets',
            'B — `{ createdAt: 1 }` keeps new writes together',
            'D — `{ totalAmount: 1 }` sorts orders by revenue',
          ],
          correctIndex: 0,
          explanation: 'A great shard key has high cardinality, evenly distributed write frequency, and matches your primary query isolation boundary (`tenantId`).',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-mongo-6',
        name: 'Scatter-Gather Colossus',
        title: 'Overlord of Jumbo Chunks',
        flavor: 'Broadcasts every unkeyed query across 32 shards and funnels 100% of writes onto Shard 0.',
        xpReward: 235,
        shields: [
          {
            id: 'bs-mg6-1',
            name: 'Monotonic Hot-Shard Shield',
            category: 'Correctness',
            prompt: 'Why does range-sharding on `ObjectId` (`_id`) cause severe write bottlenecks?',
            options: [
              'ObjectIds begin with a monotonically increasing timestamp, sending 100% of inserts to the single max-range chunk on one shard',
              'ObjectIds cannot be indexed',
              'Config servers reject ObjectIds',
              'It disables WiredTiger compression',
            ],
            correctIndex: 0,
            explanation: 'Use a Hashed Shard Key (`{ _id: "hashed" }`) or a high-cardinality prefix (`{ tenantId: 1, _id: 1 }`) to distribute writes across all shards.',
          },
          {
            id: 'bs-mg6-2',
            name: 'Jumbo Chunk Shield',
            category: 'Edge Cases',
            prompt: 'Why does sharding solely on `{ country: 1 }` create unmovable "Jumbo Chunks"?',
            options: [
              'All documents sharing `"US"` share one indivisible shard-key value, so the balancer can never split that chunk across shards',
              'Country codes are too short',
              'MongoDB forbids string shard keys',
              'Balancer only splits numeric chunks',
            ],
            correctIndex: 0,
            explanation: 'Low cardinality prevents chunk splitting; add a high-cardinality suffix (e.g. `{ country: 1, userId: 1 }`) so hot countries can split cleanly!',
          },
          {
            id: 'bs-mg6-3',
            name: 'Targeted Routing Shield',
            category: 'Scale & Internals',
            prompt: 'In a 16-shard cluster sharded on `{ tenantId: "hashed" }`, what happens when you run `find({ email: "ada@acme.io" })` without `tenantId`?',
            options: [
              '`mongos` performs a Scatter-Gather query hitting all 16 shards and merging results—p99 latency equals the slowest shard',
              '`mongos` automatically hashes `email`',
              'Only Shard 0 is queried',
              'The query fails',
            ],
            correctIndex: 0,
            explanation: 'Always include the shard key in hot OLTP queries (or keep a small lookup table mapping `email -> tenantId`).',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-mg-6a',
          trackId: 'mongodb',
          worldId: 'mongo-sharding',
          question: 'What are the 3 pillars of a strong MongoDB Shard Key?',
          answer: '1) High cardinality (no jumbo chunks), 2) Non-monotonic write distribution (no single hot shard), 3) Query isolation (targeted single-shard queries, not scatter-gather).',
          memoryHook: 'Cardinality + Distribution + Query Isolation = Sharding Nirvana.',
        },
      ],
      codex: [
        {
          heading: 'Sharding Architecture & Shard Keys',
          summary: 'Horizontal scale without hot shards or scatter-gather.',
          bullets: [
            'Avoid monotonic range shard keys (`createdAt`, `ObjectId`) on write-heavy workloads.',
            'Avoid low-cardinality shard keys (`status`, `boolean`) that create unsplitable Jumbo Chunks.',
            'Include the shard key in hot OLTP queries for single-shard targeted routing.',
          ],
        },
      ],
    },
  ],
  crises: [
    {
      id: 'cr-mg-1',
      trackId: 'mongodb',
      severity: 'SEV-1',
      title: 'Pipeline Crashing: `Sort exceeded memory limit of 32MB`!',
      symptom: 'Query `find({ status: "paid", total: { $gt: 100 } }).sort({ region: 1 })` uses index `{ status: 1, total: 1, region: 1 }`.',
      metricAlert: 'Error rate: 64% · Blocking SORT stage active',
      options: [
        'Rebuild compound index in ESR order: `{ status: 1, region: 1, total: 1 }`',
        'Add `$unwind` to the query',
        'Remove `_id` from documents',
        'Switch to `readPreference: secondary`',
      ],
      correctIndex: 0,
      resolutionNote: 'Putting Sort (`region`) before Range (`total`) eliminates the blocking in-memory sort completely!',
    },
    {
      id: 'cr-mg-2',
      trackId: 'mongodb',
      severity: 'SEV-1',
      title: 'Writes Failing With `BSONObjectTooLarge (16MB)`!',
      symptom: 'Active user activity feeds embed every click event inside `user.events[]`.',
      metricAlert: 'Power-user logins failing 100%',
      options: [
        'Refactor `events[]` out into a separate Bucket-Pattern or Time-Series collection referencing `userId`',
        'Shorten JSON keys to 2 chars',
        'Add a Multikey index on `events`',
        'Increase `w: "majority"`',
      ],
      correctIndex: 0,
      resolutionNote: 'Never store unbounded time-series or log arrays inside a parent document.',
    },
    {
      id: 'cr-mg-3',
      trackId: 'mongodb',
      severity: 'SEV-1',
      title: '1 of 8 Shards at 100% CPU While 7 Sit Idle!',
      symptom: 'Collection `logs` was range-sharded on `{ timestamp: 1 }`.',
      metricAlert: 'Shard-7 write queue: 14,000 ops/sec · Shards 0-6: 0 ops/sec',
      options: [
        'Reshard using a non-monotonic compound/hashed key like `{ serviceId: 1, timestamp: 1 }`',
        'Add 8 more shards immediately',
        'Increase Oplog size',
        'Enable `allowDiskUse`',
      ],
      correctIndex: 0,
      resolutionNote: 'Monotonic range keys funnel 100% of writes onto the single rightmost chunk.',
    },
    {
      id: 'cr-mg-4',
      trackId: 'mongodb',
      severity: 'SEV-2',
      title: 'Orders Vanished After Primary Failover!',
      symptom: 'Checkout service wrote with `{ w: 1 }` and Primary suffered an abrupt hardware crash.',
      metricAlert: '19 acknowledged orders missing after election',
      options: [
        'Set `writeConcern: { w: "majority", j: true }` on critical writes',
        'Use a 2-node replica set',
        'Add a TTL index',
        'Switch to `$lookup`',
      ],
      correctIndex: 0,
      resolutionNote: '`w: "majority"` ensures committed writes survive Primary crashes without rollback.',
    },
    {
      id: 'cr-mg-5',
      trackId: 'mongodb',
      severity: 'SEV-2',
      title: '`$lookup` Report Taking 45 Seconds!',
      symptom: 'Pipeline joins `orders.productSku` against `products.sku`, which has no index.',
      metricAlert: 'COLLSCAN on `products` executed 80,000 times',
      options: [
        'Create an index on `products({ sku: 1 })` and put `$match` before `$lookup`',
        'Disable `$project`',
        'Use `$elemMatch`',
        'Convert `_id` to UUID',
      ],
      correctIndex: 0,
      resolutionNote: 'Indexing the `$lookup` `foreignField` turns O(N×M) scans into fast index lookups.',
    },
    {
      id: 'cr-mg-6',
      trackId: 'mongodb',
      severity: 'SEV-2',
      title: '2-Node Replica Set Went Completely Read-Only!',
      symptom: 'During a minor patch reboot of 1 node, the surviving node stepped down to Secondary.',
      metricAlert: 'Writable Primary: NONE',
      options: [
        'Deploy at least 3 voting members so 1 node failure still retains a 2/3 majority quorum',
        'Set `readConcern: local`',
        'Remove all secondary indexes',
        'Flush WiredTiger cache',
      ],
      correctIndex: 0,
      resolutionNote: 'A 2-node set needs 2 votes for majority; 3 voting members provide automatic failover tolerance.',
    },
  ],
};
