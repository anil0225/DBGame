import { TrackCurriculum } from '../../types/game';
import { TRACKS_META } from '../tracksMeta';

export const REDIS_TRACK: TrackCurriculum = {
  meta: TRACKS_META.redis,
  starterSamples: [
    {
      label: 'Strings, Counters & TTL',
      query: `SET session:ada "active" EX 300
INCR rate:user:42
TTL rate:user:42
GET session:ada`,
    },
    {
      label: 'Leaderboard with Sorted Sets',
      query: `ZINCRBY leaderboard:global 400 ada
ZREVRANGE leaderboard:global 0 3 WITHSCORES`,
    },
    {
      label: 'Hashes & Atomic Credits',
      query: `HINCRBY user:42 credits 50
HGETALL user:42`,
    },
    {
      label: 'Streams + HyperLogLog',
      query: `XADD events:orders * orderId 1009 status shipped
XRANGE events:orders - +
PFADD uv:2025-03-01 u5 u6 u1
PFCOUNT uv:2025-03-01`,
    },
  ],
  worlds: [
    {
      id: 'redis-core-structures',
      trackId: 'redis',
      order: 1,
      tier: 1,
      name: 'Core Structures & Single-Threaded Speed',
      subtitle: 'Strings, Hashes, Lists, Sets, key naming conventions & O(1) vs O(N) commands',
      summary:
        'Redis isn’t just a key-value cache—it is a data-structure server. Because commands execute on a single main event-loop thread, knowing O(1) vs O(N) commands keeps latency under 1ms.',
      archetype3D: 'redis-memory',
      accentColor: '#fb7185',
      simulatorCode: `SET rate:user:42 1 EX 60 NX
INCR rate:user:42
HSET user:42 name "Ada" credits 250
HINCRBY user:42 credits -25
LPUSH queue:emails "receipt:1009"`,
      simulatorSteps: [
        {
          id: 'r1',
          title: '1. Single-threaded Event Loop eliminates lock contention',
          activeLines: [1, 2],
          narrative: 'Every command runs atomically to completion on one main thread using OS `epoll`/`kqueue`—zero mutex overhead!',
          metrics: [
            { label: 'SET / INCR', value: 'O(1) ~0.1ms', tone: 'emerald' },
            { label: 'Atomicity', value: 'Guaranteed per command', tone: 'cyan' },
          ],
          visualCue: 'redis-hit',
        },
        {
          id: 'r2',
          title: '2. Hashes pack objects tightly in RAM',
          activeLines: [3, 4],
          narrative: 'Storing fields in a Hash (`user:42`) uses compact `listpack` memory encoding and lets you update `credits` atomically with `HINCRBY` without deserializing JSON.',
          metrics: [
            { label: 'Encoding', value: 'listpack (compact)', tone: 'purple' },
            { label: 'Bandwidth', value: 'Update 1 field, not full blob', tone: 'emerald' },
          ],
          visualCue: 'redis-hash',
        },
        {
          id: 'r3',
          title: '3. Lists power O(1) FIFO queues & stacks',
          activeLines: [5],
          narrative: '`LPUSH`/`RPOP` (or `BRPOP`) operate at the head/tail in O(1), while `LRANGE 0 -1` on a million-item list blocks the whole event loop!',
          metrics: [
            { label: 'LPUSH / RPOP', value: 'O(1)', tone: 'emerald' },
            { label: 'KEYS * Warning', value: 'O(N) — NEVER in prod!', tone: 'rose' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `HSET user:42 role "Principal"
HINCRBY user:42 credits 100
HGETALL user:42`,
      sandboxGoalTip: 'Run Redis commands line-by-line and watch the live Keyspace Inspector table update in real time!',
      missions: [
        {
          id: 'redis-w1-m1',
          kind: 'bug-fix',
          title: 'Remove the Event-Loop Killer',
          prompt: 'A cleanup script runs against 20 million keys in production Redis and freezes all traffic for 8 seconds. Replace the dangerous command.',
          codeLines: [
            '# Find expired session keys in production',
            'KEYS session:*',
            '# Process in batches',
          ],
          bugLineIndex: 1,
          fixes: [
            { code: 'SCAN 0 MATCH session:* COUNT 500', label: 'Use cursor-based non-blocking SCAN', isCorrect: true },
            { code: 'KEYS *session*', label: 'Add wildcard on both sides', isCorrect: false },
            { code: 'MGET session:*', label: 'Use MGET with wildcard', isCorrect: false },
          ],
          explanation: '`KEYS` scans the entire keyspace in a single blocking O(N) call. `SCAN` iterates incrementally across calls without freezing Redis.',
          xp: 65,
        },
        {
          id: 'redis-w1-m2',
          kind: 'sandbox-query',
          title: 'Live Redis: Atomic Session & Counter',
          prompt: 'Create a key `session:hero` with value `"ready"` and a 120-second TTL (`EX 120`), then increment `hits:home` twice and read `GET session:hero`.',
          starterQuery: `SET session:hero "ready" EX 120
INCR hits:home
INCR hits:home
GET session:hero`,
          solutionQuery: `SET session:hero "ready" EX 120
INCR hits:home
INCR hits:home
GET session:hero`,
          hint: 'Use `SET session:hero "ready" EX 120`, two `INCR hits:home` commands, and `GET session:hero`.',
          validation: {
            mustContainQueryTokens: ['set', 'ex', 'incr', 'get'],
            mustContainOutput: ['"ready"', '(integer) 2'],
          },
          explanation: 'Atomic TTL creation (`SET ... EX`) avoids the race condition where a crash between `SET` and `EXPIRE` leaves an immortal key!',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-redis-1',
        name: 'Keystorm the Blocker',
        title: 'Freezer of the Event Loop',
        flavor: 'Punishes O(N) commands and missing TTLs until latency dashboards turn solid red.',
        xpReward: 150,
        shields: [
          {
            id: 'bs-rd1-1',
            name: 'Atomicity Shield',
            category: 'Correctness',
            prompt: 'Why is `SET lock:order1 "ownerA" NX EX 30` safer than separate `SETNX` followed by `EXPIRE`?',
            options: [
              'If the client crashes between SETNX and EXPIRE, the lock has no TTL and deadlocks forever',
              'SETNX is slower than O(1)',
              'EXPIRE does not work on Strings',
              'NX stands for No Expiration',
            ],
            correctIndex: 0,
            explanation: 'Combining `NX` and `EX` into one atomic `SET` ensures a lock can never be created without a safety expiration.',
          },
          {
            id: 'bs-rd1-2',
            name: 'Big-Key Shield',
            category: 'Edge Cases',
            prompt: 'You need to delete a 5-million-member Set (`big:set`) without causing a latency spike. Which command should you run?',
            options: [
              'UNLINK big:set (asynchronously frees memory on a background thread)',
              'DEL big:set',
              'FLUSHALL SYNC',
              'SMEMBERS big:set then SREM',
            ],
            correctIndex: 0,
            explanation: '`DEL` frees memory synchronously on the main thread; `UNLINK` detaches the key in O(1) and reclaims memory lazily in the background.',
          },
          {
            id: 'bs-rd1-3',
            name: 'Data Type Shield',
            category: 'Scale & Internals',
            prompt: 'When storing 100K user profiles where you frequently read/update just 1 field (`last_login`), why prefer a Hash over a serialized JSON String?',
            options: [
              'Partial field read/write (`HGET`/`HINCRBY`) avoids shipping and re-serializing the whole JSON blob on every request',
              'Hashes support per-field TTL in Redis 5',
              'JSON Strings cannot be cached in Redis',
              'Hashes are stored on disk instead of RAM',
            ],
            correctIndex: 0,
            explanation: 'Hashes minimize network payload and CPU serialization while using memory-efficient `listpack` encoding for small objects.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-rd-1a',
          trackId: 'redis',
          worldId: 'redis-core-structures',
          question: 'Why should you use `UNLINK` instead of `DEL` for large keys (big Hashes/Sets/Lists)?',
          answer: '`DEL` blocks the single-threaded event loop while freeing memory; `UNLINK` removes the key reference in O(1) and frees memory asynchronously.',
          memoryHook: 'DEL blocks the main lane; UNLINK hands cleanup to the background crew.',
        },
      ],
      codex: [
        {
          heading: 'Redis Core Data Structures & Safe Ops',
          summary: 'Keep the single-threaded event loop flowing under 1ms.',
          bullets: [
            'Never run `KEYS *` or `SMEMBERS` on huge collections in production—use `SCAN`/`SSCAN`.',
            'Use `UNLINK` instead of `DEL` for large keys.',
            'Use `SET key val NX EX ttl` for atomic locks and idempotency keys.',
          ],
          snippet: `SET idempotency:req_88 1 NX EX 3600\nSCAN 0 MATCH session:* COUNT 200`,
        },
      ],
    },
    {
      id: 'redis-sortedsets-probabilistic',
      trackId: 'redis',
      order: 2,
      tier: 1,
      name: 'Sorted Sets, Bitmaps & HyperLogLog',
      subtitle: 'Skiplist + Hash dual indexing, real-time leaderboards, sliding rate limits & 12KB cardinality',
      summary:
        'Redis Sorted Sets combine a Hash Table (O(1) score lookup) and a Skiplist (O(log N) range/rank). Pair them with HyperLogLog (12 KB for millions of uniques) and Bitmaps for ultra-compact analytics.',
      archetype3D: 'redis-memory',
      accentColor: '#f43f5e',
      simulatorCode: `ZADD leaderboard:global 2500 "ada"
ZINCRBY leaderboard:global 150 "priya"
ZREVRANGE leaderboard:global 0 2 WITHSCORES
PFADD uv:2025-03-01 "u99" "u100"
PFCOUNT uv:2025-03-01`,
      simulatorSteps: [
        {
          id: 'z1',
          title: '1. Dual-index Skiplist + Dict inside ZSET',
          activeLines: [1, 2],
          narrative: 'A ZSET stores each member in BOTH a dict (`member -> score` in O(1)) and a Skiplist (`score -> member` in O(log N)).',
          metrics: [
            { label: 'ZSCORE', value: 'O(1) via Dict', tone: 'emerald' },
            { label: 'ZADD / ZRANK', value: 'O(log N) via Skiplist', tone: 'cyan' },
          ],
          visualCue: 'redis-zset',
        },
        {
          id: 'z2',
          title: '2. Instant Top-K Leaderboards',
          activeLines: [3],
          narrative: '`ZREVRANGE 0 2 WITHSCORES` reads the top 3 sorted entries directly off the Skiplist without sorting the dataset.',
          metrics: [
            { label: 'Complexity', value: 'O(log N + K)', tone: 'emerald' },
            { label: 'Use Cases', value: 'Leaderboards, Delayed Queues', tone: 'purple' },
          ],
          visualCue: 'redis-hit',
        },
        {
          id: 'z3',
          title: '3. HyperLogLog: 100M uniques in 12 KB!',
          activeLines: [4, 5],
          narrative: 'A Set of 10M UUIDs takes ~800 MB RAM. HyperLogLog estimates cardinality within 0.81% standard error in a fixed **12 KB**.',
          metrics: [
            { label: 'Memory Cap', value: '12 KB fixed!', tone: 'amber' },
            { label: 'Std Error', value: '0.81%', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `ZADD leaderboard:global 2400 nova
ZREVRANGE leaderboard:global 0 4 WITHSCORES`,
      sandboxGoalTip: 'Add a player to `leaderboard:global` or test `PFADD` / `PFCOUNT` for unique visitor tracking.',
      missions: [
        {
          id: 'redis-w2-m1',
          kind: 'sandbox-query',
          title: 'Live Redis: Climb the Global Leaderboard',
          prompt: 'Give `"ada"` +500 points in `leaderboard:global` using `ZINCRBY`, then retrieve the top 3 players with scores using `ZREVRANGE`.',
          starterQuery: `ZINCRBY leaderboard:global 500 ada
ZREVRANGE leaderboard:global 0 2 WITHSCORES`,
          solutionQuery: `ZINCRBY leaderboard:global 500 ada
ZREVRANGE leaderboard:global 0 2 WITHSCORES`,
          hint: 'Run `ZINCRBY leaderboard:global 500 ada` followed by `ZREVRANGE leaderboard:global 0 2 WITHSCORES`.',
          validation: {
            mustContainQueryTokens: ['zincrby', 'zrevrange', 'withscores'],
            mustContainOutput: ['"ada"', '"priya"'],
          },
          explanation: 'Ada jumps to the top of the Skiplist leaderboard in O(log N) time!',
          xp: 95,
        },
        {
          id: 'redis-w2-m2',
          kind: 'predict',
          title: 'Memory Budget: 50 Million Daily Unique Visitors',
          prompt: 'You need approximate daily unique visitor counts across 50M user IDs with a strict 100 MB RAM budget. Which Redis structure fits effortlessly?',
          code: `Set (SADD): ~4 GB RAM
HyperLogLog (PFADD): 12 KB RAM per day
Bitmap (SETBIT): ~6.25 MB (if numeric sequential IDs)`,
          options: [
            'HyperLogLog (`PFADD` / `PFCOUNT`) — fixed 12 KB per key regardless of cardinality',
            'Standard Redis Set (`SADD`)',
            'Sorted Set (`ZADD`)',
            'Redis List (`LPUSH`)',
          ],
          correctIndex: 0,
          explanation: 'HyperLogLog tracks billions of distinct elements in at most 12 KB of RAM with 0.81% accuracy—and merges across days with `PFMERGE`!',
          xp: 75,
        },
      ],
      boss: {
        id: 'boss-redis-2',
        name: 'Skiplord Cardinalis',
        title: 'Keeper of Ranks & Probabilities',
        flavor: 'Crushes naive `ORDER BY` SQL leaderboards and OOMs servers that count uniques with raw Sets.',
        xpReward: 165,
        shields: [
          {
            id: 'bs-rd2-1',
            name: 'Sliding Window Limiter Shield',
            category: 'Correctness',
            prompt: 'How do you implement an exact sliding-window rate limiter with a Redis Sorted Set?',
            options: [
              'Store request timestamps as scores; `ZREMRANGEBYSCORE` old timestamps, `ZCARD` to check limit, `ZADD` new request',
              'Use `ZREVRANGE 0 0` only',
              'Store IP addresses in a List',
              'Use `PFCOUNT` per second',
            ],
            correctIndex: 0,
            explanation: 'Pruning scores `< now - window` with `ZREMRANGEBYSCORE` gives a true rolling window (best wrapped in a Lua script for atomicity).',
          },
          {
            id: 'bs-rd2-2',
            name: 'HLL Tradeoff Shield',
            category: 'Edge Cases',
            prompt: 'Can you ask a Redis HyperLogLog whether specific user `"u42"` was seen?',
            options: [
              'No — HyperLogLog is a probabilistic cardinality sketch; it does NOT store individual members',
              'Yes, via `PFMEMBER`',
              'Yes, via `SISMEMBER`',
              'Only if cardinality < 1000',
            ],
            correctIndex: 0,
            explanation: 'HyperLogLog only estimates unique count. For membership tests, use a Set or a Bloom Filter (`BF.EXISTS`).',
          },
          {
            id: 'bs-rd2-3',
            name: 'ZSET Internals Shield',
            category: 'Scale & Internals',
            prompt: 'Why does Redis use a Skiplist instead of a Red-Black Tree for Sorted Sets?',
            options: [
              'Simpler lock-free/range traversal (`ZRANGE` walks level-0 pointers directly) and comparable O(log N) performance',
              'Skiplists use zero pointers',
              'Red-Black trees cannot sort floats',
              'Skiplists have O(1) insert time',
            ],
            correctIndex: 0,
            explanation: 'Skiplists make range queries (`ZRANGEBYSCORE`), rank spans, and memory locality clean and blazingly fast.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-rd-2a',
          trackId: 'redis',
          worldId: 'redis-sortedsets-probabilistic',
          question: 'What two internal structures back a Redis Sorted Set (ZSET)?',
          answer: 'A Hash Table (for O(1) `ZSCORE` lookups) and a Skiplist (for O(log N) ordered range & rank queries).',
          memoryHook: 'Dict for instant score, Skiplist for instant rank.',
        },
      ],
      codex: [
        {
          heading: 'Sorted Sets, Bitmaps & HyperLogLog',
          summary: 'High-leverage specialized data structures.',
          bullets: [
            'ZSETs power real-time leaderboards, delayed job queues (score = run_at), and sliding-window rate limiters.',
            'HyperLogLog counts unique users in 12 KB RAM (`PFADD`, `PFCOUNT`, `PFMERGE`).',
            'Bitmaps (`SETBIT`/`BITCOUNT`/`BITOP`) track daily active flags at 1 bit per user.',
          ],
        },
      ],
    },
    {
      id: 'redis-caching-eviction',
      trackId: 'redis',
      order: 3,
      tier: 2,
      name: 'Caching Patterns, TTL & Eviction Defense',
      subtitle: 'Cache-Aside, Stampede/Thundering Herd, Penetration, Avalanche & LRU/LFU',
      summary:
        'Putting Redis in front of SQL is easy; surviving a thundering herd when a hot key expires is what separates juniors from staff engineers. Master jittered TTLs, single-flight locks, and eviction policies.',
      archetype3D: 'redis-memory',
      accentColor: '#f97316',
      simulatorCode: `-- Cache-Aside with Stampede Defense:
GET product:hot_99              -- MISS (expired at 12:00:00)
SET lock:product:hot_99 1 NX EX 5 -- Only 1 worker hits DB!
-- Worker 1 queries Postgres & writes cache with TTL jitter:
SET product:hot_99 "{...}" EX 342 -- 300s + random(0..60s)`,
      simulatorSteps: [
        {
          id: 'c1',
          title: '1. Hot key expires under 2,000 req/s',
          activeLines: [2],
          narrative: 'Without protection, all 2,000 concurrent requests miss cache simultaneously and slam PostgreSQL (Cache Stampede / Thundering Herd).',
          metrics: [
            { label: 'Concurrent Misses', value: '2,000 req/s', tone: 'rose' },
            { label: 'DB Risk', value: 'Connection Saturation', tone: 'amber' },
          ],
          visualCue: 'redis-miss',
        },
        {
          id: 'c2',
          title: '2. Single-flight mutex collapses DB load to 1 query',
          activeLines: [3],
          narrative: 'Only the single winner of `SET lock:... NX EX 5` queries PostgreSQL; followers wait briefly or serve stale-while-revalidate.',
          metrics: [
            { label: 'DB Queries', value: '1 (down from 2,000!)', tone: 'emerald' },
            { label: 'Lock Safety', value: '5s auto-expire', tone: 'cyan' },
          ],
          visualCue: 'redis-hit',
        },
        {
          id: 'c3',
          title: '3. Jittered TTLs defeat Cache Avalanche',
          activeLines: [5],
          narrative: 'Adding random jitter (`300 + rand(0..60)`) prevents 100,000 keys warmed at boot from expiring at the exact same second.',
          metrics: [
            { label: 'Policy', value: 'allkeys-lfu (hot items)', tone: 'purple' },
            { label: 'Negative Cache', value: 'Stops Penetration', tone: 'emerald' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SET product:404 "__NULL__" EX 30
SET lock:rebuild:42 "worker-1" NX EX 10
TTL product:404
INFO`,
      sandboxGoalTip: 'Test `SET ... NX EX` mutex locking: run the same `SET lock:... NX EX 10` twice and watch the second return `(nil)`!',
      missions: [
        {
          id: 'redis-w3-m1',
          kind: 'predict',
          title: 'Stop Cache Penetration Attacks',
          prompt: 'Attackers request random non-existent product IDs (`/product/99999999`), missing Redis every time and hammering PostgreSQL. What stops this?',
          code: `GET product:99999999 -> (nil)
SELECT * FROM products WHERE id = 99999999 -> 0 rows
(Repeated 50,000 times/sec with distinct fake IDs)`,
          options: [
            'Place a Bloom Filter in front of DB lookups and/or cache short-TTL negative sentinel values (`"__NULL__"`)',
            'Increase Redis `maxmemory` to 128 GB',
            'Change eviction policy to `noeviction`',
            'Remove all TTLs',
          ],
          correctIndex: 0,
          explanation: 'A Bloom Filter rejects non-existent IDs in O(1) without touching the DB, while short-TTL null caching absorbs repeated missing-key probes.',
          xp: 80,
        },
        {
          id: 'redis-w3-m2',
          kind: 'fill-blank',
          title: 'Choose the Right Eviction Policy',
          prompt: 'You run Redis purely as a cache where some keys have TTL and some do not, and you want Redis to keep frequently accessed hot keys even during one-off scan bursts.',
          codeTemplate: `maxmemory 8gb
maxmemory-policy {{0}}-{{1}}`,
          blanks: [
            { answer: 'allkeys', hint: 'Evict across all keys, not only those with TTL' },
            { answer: 'lfu', hint: 'Least Frequently Used protects hot keys from scan pollution' },
          ],
          tokenBank: ['allkeys', 'volatile', 'lfu', 'lru', 'noeviction'],
          explanation: '`allkeys-lfu` tracks access frequency (Morris counter), protecting truly hot keys even if a batch job briefly scans cold keys.',
          xp: 80,
        },
      ],
      boss: {
        id: 'boss-redis-3',
        name: 'Stampedeus the Herd',
        title: 'Breaker of Origin Databases',
        flavor: 'Triggers synchronized TTL expirations and OOM `noeviction` crashes during traffic surges.',
        xpReward: 185,
        shields: [
          {
            id: 'bs-rd3-1',
            name: 'Cache Invalidation Shield',
            category: 'Correctness',
            prompt: 'In Cache-Aside, when updating a record in PostgreSQL, should you UPDATE the cache or DELETE the cache key after the DB commit?',
            options: [
              'DELETE (invalidate) the cache key after DB commit — prevents out-of-order concurrent writes from leaving stale data permanently',
              'Always UPDATE cache before DB commit',
              'Never touch the cache on writes',
              'Call FLUSHALL on every write',
            ],
            correctIndex: 0,
            explanation: 'Deleting the key after DB commit is idempotent and avoids race conditions where two concurrent writers overwrite the cache in reverse order.',
          },
          {
            id: 'bs-rd3-2',
            name: 'Avalanche Shield',
            category: 'Edge Cases',
            prompt: 'Why did a midnight cache warm-up job with `EX 3600` cause a massive Postgres CPU spike at 01:00:00?',
            options: [
              'Cache Avalanche — all warmed keys expired simultaneously; add randomized TTL jitter (e.g. `3600 + rand(0..600)`)',
              'Redis restarts every hour',
              'Postgres stops indexing at 1 AM',
              'TTL cannot exceed 3600',
            ],
            correctIndex: 0,
            explanation: 'Synchronized expirations create periodic database storms. Randomizing TTLs spreads regeneration smoothly across time.',
          },
          {
            id: 'bs-rd3-3',
            name: 'Lazy + Active Expiration Shield',
            category: 'Scale & Internals',
            prompt: 'Does Redis immediately free memory the exact millisecond a key’s TTL reaches 0?',
            options: [
              'No — Redis uses lazy expiration (on access) plus periodic probabilistic sampling (active expiration)',
              'Yes, a background timer thread tracks every single key individually',
              'Expired keys stay in RAM until restart',
              'Only if AOF is disabled',
            ],
            correctIndex: 0,
            explanation: 'Tracking millions of individual timers would consume huge CPU/RAM; combining lazy check-on-read + periodic random sampling keeps overhead tiny.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-rd-3a',
          trackId: 'redis',
          worldId: 'redis-caching-eviction',
          question: 'Distinguish Cache Stampede, Cache Penetration, and Cache Avalanche.',
          answer: 'Stampede = 1 hot key expires under heavy load; Penetration = queries for non-existent keys bypass cache; Avalanche = mass keys expire simultaneously.',
          memoryHook: 'Stampede = 1 hot gate; Penetration = ghost keys; Avalanche = synchronized snowslide.',
        },
      ],
      codex: [
        {
          heading: 'Production Caching Playbook',
          summary: 'Defend origin DBs against Stampede, Penetration & Avalanche.',
          bullets: [
            'Stampede: Single-flight lock (`SET lock NX EX`) or probabilistic early refresh.',
            'Penetration: Bloom Filter + short-TTL null sentinel caching.',
            'Avalanche: Add 10–20% random jitter to every TTL.',
            'Eviction: Prefer `allkeys-lfu` for caches; `noeviction` ONLY when Redis is a primary durable store.',
          ],
        },
      ],
    },
    {
      id: 'redis-streams-pubsub',
      trackId: 'redis',
      order: 4,
      tier: 2,
      name: 'Streams, Consumer Groups & Pub/Sub',
      subtitle: 'Fire-and-forget Pub/Sub vs durable append-only Streams, XREADGROUP & PEL acks',
      summary:
        'Redis Pub/Sub drops messages whenever a subscriber disconnects. Redis Streams bring Kafka-like append-only logs, consumer groups, message IDs, and crash-safe pending-entry acknowledgments.',
      archetype3D: 'redis-memory',
      accentColor: '#fb923c',
      simulatorCode: `XADD events:orders MAXLEN ~ 10000 * orderId 1099 status paid
XGROUP CREATE events:orders billing-workers $ MKSTREAM
XREADGROUP GROUP billing-workers w1 COUNT 10 STREAMS events:orders >
XACK events:orders billing-workers 1710000-0`,
      simulatorSteps: [
        {
          id: 'st1',
          title: '1. Append-only Stream with bounded MAXLEN',
          activeLines: [1],
          narrative: '`XADD ... MAXLEN ~ 10000` appends an entry with a monotonic `<ms>-<seq>` ID while trimming old radix-tree nodes efficiently.',
          metrics: [
            { label: 'Durability', value: 'Persisted in Stream log', tone: 'emerald' },
            { label: 'Memory Cap', value: 'MAXLEN ~ trims safely', tone: 'cyan' },
          ],
          visualCue: 'redis-hash',
        },
        {
          id: 'st2',
          title: '2. Consumer Group load-balances across workers',
          activeLines: [2, 3],
          narrative: 'Each worker reads with `>` to claim never-delivered messages; claimed IDs enter the Pending Entries List (PEL) until acknowledged.',
          metrics: [
            { label: 'Delivery', value: 'At-least-once via PEL', tone: 'purple' },
            { label: 'Crash Recovery', value: 'XAUTOCLAIM idle msgs', tone: 'amber' },
          ],
          visualCue: 'redis-zset',
        },
        {
          id: 'st3',
          title: '3. XACK completes the delivery lifecycle',
          activeLines: [4],
          narrative: 'Once processed idempotently, `XACK` removes the ID from the PEL. If worker `w1` crashes before `XACK`, `XAUTOCLAIM` reassigns it!',
          metrics: [
            { label: 'Pub/Sub vs Stream', value: 'Zero lost msgs on restart', tone: 'emerald' },
            { label: 'Replayable?', value: 'Yes (by ID range)', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `XADD events:orders * orderId 1099 status paid
XRANGE events:orders - +
XLEN events:orders`,
      sandboxGoalTip: 'Append new order events with `XADD` and inspect the full ordered log with `XRANGE`!',
      missions: [
        {
          id: 'redis-w4-m1',
          kind: 'sandbox-query',
          title: 'Live Redis: Emit & Inspect a Stream Event',
          prompt: 'Append an entry to `events:orders` with `orderId 2026` and `status refunded`, then run `XRANGE events:orders - +`.',
          starterQuery: `XADD events:orders * orderId 2026 status refunded
XRANGE events:orders - +`,
          solutionQuery: `XADD events:orders * orderId 2026 status refunded
XRANGE events:orders - +`,
          hint: 'Use `XADD events:orders * orderId 2026 status refunded` followed by `XRANGE events:orders - +`.',
          validation: {
            mustContainQueryTokens: ['xadd', 'xrange'],
            mustContainOutput: ['2026', 'refunded'],
          },
          explanation: 'Your event is durably recorded in the append-only stream with a monotonic timestamp-sequence ID!',
          xp: 90,
        },
        {
          id: 'redis-w4-m2',
          kind: 'predict',
          title: 'Pub/Sub vs Streams for Order Billing',
          prompt: 'Your billing microservice restarts for 15 seconds during a deploy. Why must order-paid events use Redis Streams instead of Redis Pub/Sub?',
          code: `Pub/Sub: PUBLISH orders:paid "{orderId: 501}"
Streams: XADD events:orders * orderId 501`,
          options: [
            'Pub/Sub is fire-and-forget with zero buffer—events published while offline are permanently lost; Streams persist & replay via Consumer Groups',
            'Pub/Sub only supports strings under 10 bytes',
            'Streams skip network serialization',
            'Pub/Sub requires Redis Cluster',
          ],
          correctIndex: 0,
          explanation: 'Use Pub/Sub only for ephemeral real-time fan-out (like typing indicators); use Streams whenever messages must survive consumer restarts.',
          xp: 75,
        },
      ],
      boss: {
        id: 'boss-redis-4',
        name: 'Ephemeron the Packet Dropper',
        title: 'Specter of Unacked Events',
        flavor: 'Swallows messages during deploys and balloons memory when streams grow unbounded.',
        xpReward: 185,
        shields: [
          {
            id: 'bs-rd4-1',
            name: 'Crash Recovery Shield',
            category: 'Correctness',
            prompt: 'Worker A crashed after reading message `1700-0` from a Consumer Group, before calling `XACK`. How does Worker B recover it?',
            options: [
              'Call `XAUTOCLAIM` to claim pending messages idle longer than a threshold',
              'Read again with `>`',
              'Restart Redis',
              'Message is automatically deleted',
            ],
            correctIndex: 0,
            explanation: '`>` only delivers brand-new messages; `XAUTOCLAIM` transfers stale unacked PEL messages from dead workers to healthy ones.',
          },
          {
            id: 'bs-rd4-2',
            name: 'Unbounded Stream Shield',
            category: 'Edge Cases',
            prompt: 'Does calling `XACK` delete the entry from the Redis Stream itself?',
            options: [
              'No! `XACK` only removes it from the consumer group’s PEL—you must bound memory with `XADD ... MAXLEN ~ N` or `XTRIM`',
              'Yes, immediately',
              'Only after 24 hours',
              'Only when all keys expire',
            ],
            correctIndex: 0,
            explanation: 'Forgetting `MAXLEN ~` is the #1 cause of OOM crashes in Redis Streams!',
          },
          {
            id: 'bs-rd4-3',
            name: 'Approximate Trim Shield',
            category: 'Scale & Internals',
            prompt: 'Why is `MAXLEN ~ 10000` (with tilde `~`) preferred over exact `MAXLEN 10000`?',
            options: [
              'Approximate trimming frees whole radix-tree macro-nodes in O(1) instead of splitting internal nodes on every XADD',
              'Tilde disables persistence',
              'Exact MAXLEN deletes the entire stream',
              'Tilde compresses strings with gzip',
            ],
            correctIndex: 0,
            explanation: 'Streams are stored in a radix tree of listpack macro-nodes; `~` trims whole macro-nodes cleanly with near-zero CPU cost.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-rd-4a',
          trackId: 'redis',
          worldId: 'redis-streams-pubsub',
          question: 'Why must Redis Streams still use `MAXLEN ~` even if every worker calls `XACK`?',
          answer: '`XACK` only clears the Pending Entries List; the Stream keeps historical entries until trimmed with `MAXLEN ~` or `XTRIM`.',
          memoryHook: 'ACK clears the worker inbox, MAXLEN empties the warehouse.',
        },
      ],
      codex: [
        {
          heading: 'Redis Streams & Consumer Groups',
          summary: 'Durable, replayable messaging inside Redis.',
          bullets: [
            'Use `MAXLEN ~ N` on `XADD` to bound stream memory cheaply.',
            'Track unacked work via the PEL and rescue crashed-worker jobs with `XAUTOCLAIM`.',
            'Use Pub/Sub only for ephemeral, loss-tolerant broadcasts.',
          ],
        },
      ],
    },
    {
      id: 'redis-pipelines-lua',
      trackId: 'redis',
      order: 5,
      tier: 3,
      name: 'Pipelines, Transactions & Lua Atomicity',
      subtitle: 'RTT amortization, MULTI/EXEC vs WATCH optimistic locking & atomic Lua scripts',
      summary:
        'A single network round-trip takes ~0.5ms—100 sequential commands waste 50ms just waiting on sockets! Master Pipelining for throughput, WATCH/MULTI for optimistic CAS, and Lua scripts for true atomic read-modify-write.',
      archetype3D: 'redis-memory',
      accentColor: '#e11d48',
      simulatorCode: `MULTI
HINCRBY user:42 credits -50
RPUSH queue:emails "debit:42:50"
EXEC
-- Note: Redis MULTI/EXEC has NO rollback on runtime error!`,
      simulatorSteps: [
        {
          id: 'pl1',
          title: '1. Pipelining batches RTTs without locking',
          activeLines: [1],
          narrative: 'Pipelining sends 100 commands in 1 TCP flush and reads 100 replies together—boosting throughput 10x–50x with zero blocking between commands.',
          metrics: [
            { label: '100 Serial Calls', value: '~50 ms (100 RTTs)', tone: 'rose' },
            { label: 'Pipelined', value: '~0.8 ms (1 RTT)', tone: 'emerald' },
          ],
          visualCue: 'redis-hit',
        },
        {
          id: 'pl2',
          title: '2. MULTI/EXEC queues commands atomically',
          activeLines: [1, 2, 3, 4],
          narrative: 'Once `EXEC` fires, Redis executes the queued commands sequentially without interleaving any other client.',
          metrics: [
            { label: 'Interleaving', value: 'None during EXEC', tone: 'cyan' },
            { label: 'Rollback?', value: 'NO SQL-style rollback!', tone: 'amber' },
          ],
          visualCue: 'redis-hash',
        },
        {
          id: 'pl3',
          title: '3. Lua (`EVALSHA`) for atomic Read-Then-Write',
          activeLines: [5],
          narrative: 'Need to check `balance >= 50` and conditionally deduct inside Redis? `MULTI/EXEC` cannot branch on intermediate results—Lua scripts execute atomically on the server!',
          metrics: [
            { label: 'Lua Atomicity', value: 'Full Read-Check-Write', tone: 'emerald' },
            { label: 'Rule', value: 'Pass all keys via KEYS[]', tone: 'purple' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MULTI
HINCRBY user:42 credits -20
RPUSH queue:emails "charge:42:20"
EXEC
HGET user:42 credits`,
      sandboxGoalTip: 'Watch `MULTI` return `QUEUED` for each command until `EXEC` runs them all atomically!',
      missions: [
        {
          id: 'redis-w5-m1',
          kind: 'sandbox-query',
          title: 'Live Redis: Atomic MULTI/EXEC Transfer',
          prompt: 'Use `MULTI` and `EXEC` to atomically subtract 30 credits from `user:42` (`HINCRBY user:42 credits -30`) and add 30 credits to `user:77` (`HINCRBY user:77 credits 30`).',
          starterQuery: `MULTI
HINCRBY user:42 credits -30
HINCRBY user:77 credits 30
EXEC`,
          solutionQuery: `MULTI
HINCRBY user:42 credits -30
HINCRBY user:77 credits 30
EXEC`,
          hint: 'Wrap both `HINCRBY` commands between `MULTI` and `EXEC`.',
          validation: {
            mustContainQueryTokens: ['multi', 'hincrby', 'exec'],
            mustContainOutput: ['QUEUED', '(integer)'],
          },
          explanation: 'Both `HINCRBY` updates executed back-to-back with zero interleaving from other clients!',
          xp: 95,
        },
        {
          id: 'redis-w5-m2',
          kind: 'predict',
          title: 'Safe Distributed Lock Release',
          prompt: 'Why should releasing a Redis distributed lock use a Lua script (`if GET(key) == my_token then DEL(key)`) instead of a plain `DEL lock:key`?',
          code: `-- Lua script:
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
else
  return 0
end`,
          options: [
            'If Worker A paused past the TTL and Worker B acquired the lock, plain `DEL` by A would accidentally delete B’s lock!',
            'Plain DEL does not work on keys with TTL',
            'Lua scripts run on a separate thread',
            'GET cannot read lock values',
          ],
          correctIndex: 0,
          explanation: 'Checking ownership token + deleting atomically in Lua prevents a stalled client from unlocking another worker’s critical section.',
          xp: 85,
        },
      ],
      boss: {
        id: 'boss-redis-5',
        name: 'Racecondition the Interleaver',
        title: 'Corruptor of Non-Atomic Writes',
        flavor: 'Exploits client-side read-modify-write races and assumes Redis MULTI rolls back like PostgreSQL.',
        xpReward: 205,
        shields: [
          {
            id: 'bs-rd5-1',
            name: 'No-Rollback Shield',
            category: 'Correctness',
            prompt: 'Inside `MULTI/EXEC`, command #1 (`SET a 1`) succeeds, and command #2 (`INCR not_an_int`) fails at runtime. What happens to key `a`?',
            options: [
              'Key `a` REMAINS `1` — Redis does NOT roll back runtime errors inside MULTI/EXEC',
              'Redis rolls back command #1 automatically',
              'Redis crashes',
              'Both keys are deleted',
            ],
            correctIndex: 0,
            explanation: 'Redis keeps transactions fast and simple by omitting rollback logs; runtime errors fail only the offending command.',
          },
          {
            id: 'bs-rd5-2',
            name: 'Optimistic CAS Shield',
            category: 'Edge Cases',
            prompt: 'How do you make a `MULTI/EXEC` transaction abort automatically if another client modified `balance:42` before `EXEC`?',
            options: [
              'Call `WATCH balance:42` before reading and starting `MULTI`',
              'Use `LOCK balance:42`',
              'Add `STRICT` to `MULTI`',
              'Disable pipelining',
            ],
            correctIndex: 0,
            explanation: '`WATCH` implements optimistic Check-And-Set (CAS): if any watched key changes before `EXEC`, the transaction aborts and returns `(nil)`.',
          },
          {
            id: 'bs-rd5-3',
            name: 'Lua Cluster Shield',
            category: 'Scale & Internals',
            prompt: 'Why must Lua scripts declare every accessed key in `KEYS[]` rather than hardcoding key strings inside the script body?',
            options: [
              'Redis Cluster inspects `KEYS[]` to verify all keys hash to the same hash slot before routing/executing the script',
              'Lua does not support string literals',
              'ARGV cannot hold strings',
              'It makes keys expire faster',
            ],
            correctIndex: 0,
            explanation: 'Explicit `KEYS[]` lets Redis Cluster validate slot locality and guarantees deterministic replication.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-rd-5a',
          trackId: 'redis',
          worldId: 'redis-pipelines-lua',
          question: 'When should you choose Pipelining vs MULTI/EXEC vs Lua (`EVALSHA`)?',
          answer: 'Pipeline = batch independent commands to cut RTTs; MULTI/EXEC (+WATCH) = atomic batch / CAS; Lua = atomic server-side conditional read-modify-write.',
          memoryHook: 'Pipeline for speed, WATCH+MULTI for CAS, Lua for atomic branching.',
        },
      ],
      codex: [
        {
          heading: 'Pipelines, CAS & Lua Scripts',
          summary: 'Maximize throughput and guarantee atomicity.',
          bullets: [
            'Pipeline independent reads/writes to cut network round-trips by 10x–50x.',
            'Remember: `MULTI/EXEC` does NOT roll back runtime errors.',
            'Use Lua (`EVALSHA`) for atomic token-bucket rate limiters and safe lock releases.',
          ],
        },
      ],
    },
    {
      id: 'redis-persistence-cluster',
      trackId: 'redis',
      order: 6,
      tier: 3,
      name: 'Persistence (RDB/AOF), Sentinel & Cluster',
      subtitle: 'Copy-on-Write fork spikes, AOF everysec, 16,384 hash slots & {hash_tags}',
      summary:
        'Scale Redis horizontally and survive node crashes: balance RDB snapshots vs AOF durability, watch out for Linux fork Copy-on-Write memory spikes, and co-locate multi-key operations with Cluster `{hash_tags}`.',
      archetype3D: 'redis-cluster',
      accentColor: '#ef4444',
      simulatorCode: `-- Redis Cluster: 16,384 Hash Slots across 3 Primary Shards
CRC16("user:{42}:profile") % 16384 -> Slot 11205 (Shard B)
CRC16("user:{42}:cart")    % 16384 -> Slot 11205 (Shard B)
-- Co-located! MGET & Lua scripts succeed with zero CROSSSLOT error!`,
      simulatorSteps: [
        {
          id: 'cl1',
          title: '1. Keyspace split into 16,384 Hash Slots',
          activeLines: [1],
          narrative: 'Redis Cluster maps every key via `CRC16(key) mod 16384` to a slot owned by one Primary shard (with async Replicas).',
          metrics: [
            { label: 'Total Slots', value: '16,384', tone: 'cyan' },
            { label: 'Shard Mapping', value: 'Primary + Replica pairs', tone: 'purple' },
          ],
          visualCue: 'cluster-ring',
        },
        {
          id: 'cl2',
          title: '2. Hash Tags `{...}` force slot co-location',
          activeLines: [2, 3],
          narrative: 'When braces `{42}` appear, Redis hashes ONLY the substring inside `{}`—guaranteeing both keys land on the exact same shard!',
          metrics: [
            { label: 'Slot Match', value: 'Slot 11205 == 11205', tone: 'emerald' },
            { label: 'Error Avoided', value: 'CROSSSLOT Keys in request...', tone: 'amber' },
          ],
          visualCue: 'cluster-tag',
        },
        {
          id: 'cl3',
          title: '3. RDB + AOF `appendfsync everysec`',
          activeLines: [4],
          narrative: 'RDB forks for fast compact snapshots; AOF logs every write with at most 1s loss (`everysec`). Always keep 30–50% RAM headroom for fork Copy-on-Write!',
          metrics: [
            { label: 'Durability', value: 'AOF everysec (<=1s loss)', tone: 'emerald' },
            { label: 'Fork Headroom', value: 'Reserve RAM for CoW', tone: 'rose' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `MSET user:{42}:profile "Ada" user:{42}:cart "NVMe-Node"
MGET user:{42}:profile user:{42}:cart`,
      sandboxGoalTip: 'Notice how `{42}` hash tags guarantee `MSET`/`MGET` work cleanly even in sharded Redis Cluster!',
      missions: [
        {
          id: 'redis-w6-m1',
          kind: 'bug-fix',
          title: 'Fix the Redis Cluster CROSSSLOT Error',
          prompt: 'This `MGET` fails in Redis Cluster with `CROSSSLOT Keys in request don\'t hash to the same slot`. Fix the key naming so both keys hash identically.',
          codeLines: [
            '# Fetch user profile and preferences together in Redis Cluster',
            'MGET user:42:profile user:42:prefs',
          ],
          bugLineIndex: 1,
          fixes: [
            { code: 'MGET user:{42}:profile user:{42}:prefs', label: 'Wrap shared tenant/user ID in {hash_tags}', isCorrect: true },
            { code: 'MGET {user}:42:profile {user}:42:prefs', label: 'Wrap static prefix {user} (creates hot shard!)', isCorrect: false },
            { code: 'MGET user:42:profile,user:42:prefs', label: 'Comma-separate keys', isCorrect: false },
          ],
          explanation: '`user:{42}:...` co-locates keys per user while still distributing different users evenly across all shards—never put a constant like `{user}` in hash tags!',
          xp: 90,
        },
        {
          id: 'redis-w6-m2',
          kind: 'predict',
          title: 'RDB Fork OOM Spike Mystery',
          prompt: 'A Redis server using 12 GB of a 16 GB RAM host suddenly gets OOM-killed every night during `BGSAVE` under heavy writes. Why?',
          code: `Host RAM: 16 GB | Redis dataset: 12 GB
BGSAVE -> OS fork() -> Copy-on-Write pages duplicated on writes`,
          options: [
            'Linux `fork()` uses Copy-on-Write; heavy writes during `BGSAVE` duplicate modified memory pages, exceeding 16 GB RAM',
            'RDB files are written into RAM instead of disk',
            'BGSAVE doubles every key’s TTL',
            'AOF disables Linux virtual memory',
          ],
          correctIndex: 0,
          explanation: 'During `BGSAVE` or AOF rewrite, every page written by the parent triggers a CoW copy. Cap `maxmemory` around 60–70% of host RAM and disable Transparent Huge Pages (THP).',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-redis-6',
        name: 'Splitbrain the Shard Lord',
        title: 'Overlord of 16,384 Slots',
        flavor: 'Triggers CROSSSLOT failures, asymmetric hot-shard hash tags, and async failover write loss.',
        xpReward: 235,
        shields: [
          {
            id: 'bs-rd6-1',
            name: 'Hot-Slot Tag Shield',
            category: 'Correctness',
            prompt: 'A developer names all keys `{prod}:user:1`, `{prod}:user:2`, ... in a 6-shard Redis Cluster. What happens?',
            options: [
              'Every single key hashes to ONE slot on ONE shard—5 shards sit idle while 1 shard melts down!',
              'Keys distribute evenly across all 6 shards',
              'Redis ignores `{prod}`',
              'Memory usage drops by 80%',
            ],
            correctIndex: 0,
            explanation: 'Hash tags must have high cardinality (like `{userId}` or `{tenantId}`), never a global constant!',
          },
          {
            id: 'bs-rd6-2',
            name: 'Async Replication Shield',
            category: 'Edge Cases',
            prompt: 'In Redis Sentinel or Cluster, why can a recently acknowledged write disappear during a Primary crash failover?',
            options: [
              'Redis replication is asynchronous by default, so writes acknowledged by the crashed Primary may not have reached the promoted Replica yet',
              'Replicas delete all data on promotion',
              'Sentinel wipes AOF files',
              'TTL resets to 0 on failover',
            ],
            correctIndex: 0,
            explanation: 'You can tighten safety with `min-replicas-to-write` and `WAIT`, though Redis remains AP-leaning during partitions.',
          },
          {
            id: 'bs-rd6-3',
            name: 'THP Latency Shield',
            category: 'Scale & Internals',
            prompt: 'Why does Redis warn you to disable Linux Transparent Huge Pages (THP) in production?',
            options: [
              '2 MB huge pages make Copy-on-Write during `fork()` copy 512x more bytes per small write, causing huge latency spikes & RAM bloat',
              'THP prevents TCP connections',
              'THP disables Sorted Sets',
              'THP breaks CRC16 hashing',
            ],
            correctIndex: 0,
            explanation: 'With 4 KB pages, modifying 1 byte copies 4 KB during CoW; with 2 MB THP, modifying 1 byte copies 2 MB!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-rd-6a',
          trackId: 'redis',
          worldId: 'redis-persistence-cluster',
          question: 'How does Redis Cluster decide which shard owns a key, and how do you co-locate related keys?',
          answer: '`CRC16(key) % 16384` maps to a slot; wrapping a high-cardinality ID in `{braces}` hashes only that tag to guarantee same-slot co-location.',
          memoryHook: '16,384 slots; `{curly}` tags glue sibling keys onto one shard.',
        },
      ],
      codex: [
        {
          heading: 'Persistence, HA & Redis Cluster',
          summary: 'Operate Redis reliably at multi-terabyte scale.',
          bullets: [
            'Combine RDB + AOF (`appendfsync everysec`) for fast restarts + <=1s RPO.',
            'Cap `maxmemory` at ~65% of RAM and disable Transparent Huge Pages (THP) to survive `fork()` CoW.',
            'Use high-cardinality `{hash_tags}` for multi-key ops in Redis Cluster.',
          ],
        },
      ],
    },
  ],
  crises: [
    {
      id: 'cr-rd-1',
      trackId: 'redis',
      severity: 'SEV-1',
      title: 'Redis p99 Latency Jumped from 0.4ms to 4,200ms!',
      symptom: 'An ops dashboard runs `KEYS session:*` every 10 seconds across 18M keys.',
      metricAlert: 'Instantaneous ops/sec dropped to 0 during spikes',
      options: [
        'Replace `KEYS` with incremental cursor `SCAN 0 MATCH session:* COUNT 200`',
        'Add 4 more Read Replicas immediately',
        'Increase `maxmemory`',
        'Switch to `volatile-random`',
      ],
      correctIndex: 0,
      resolutionNote: '`KEYS` blocks the single-threaded event loop for seconds; `SCAN` iterates in tiny non-blocking batches.',
    },
    {
      id: 'cr-rd-2',
      trackId: 'redis',
      severity: 'SEV-1',
      title: 'Origin PostgreSQL Melted at Exactly 00:00:00!',
      symptom: 'Every cached product key was loaded at 23:00 with an identical `EX 3600` TTL.',
      metricAlert: 'Cache Hit Rate dropped 98% -> 4% in 1 second',
      options: [
        'Add randomized TTL jitter (`3600 + rand(0..600)`) + single-flight lock on rebuild',
        'Disable Redis AOF',
        'Change `GET` to `MGET`',
        'Use Redis Lists instead of Strings',
      ],
      correctIndex: 0,
      resolutionNote: 'Jitter breaks synchronized Cache Avalanches; single-flight locks stop concurrent misses from hitting Postgres.',
    },
    {
      id: 'cr-rd-3',
      trackId: 'redis',
      severity: 'SEV-1',
      title: 'Redis Returning `OOM command not allowed`!',
      symptom: 'Cache cluster hit 100% `maxmemory` with default `maxmemory-policy noeviction`.',
      metricAlert: 'Write errors: 100% · Evicted keys: 0',
      options: [
        'Switch cache cluster policy to `allkeys-lfu` (or `allkeys-lru`) so cold keys evict gracefully',
        'Run `KEYS *` to inspect memory',
        'Enable Transparent Huge Pages',
        'Disable TTLs on all keys',
      ],
      correctIndex: 0,
      resolutionNote: 'Pure caches must use an eviction policy (`allkeys-lfu`/`allkeys-lru`) instead of `noeviction`.',
    },
    {
      id: 'cr-rd-4',
      trackId: 'redis',
      severity: 'SEV-2',
      title: 'Redis Cluster Throwing `CROSSSLOT` Errors!',
      symptom: 'New checkout Lua script accesses `cart:42` and `inventory:sku9` in one `EVALSHA`.',
      metricAlert: 'Checkout error rate: 48%',
      options: [
        'Co-locate related keys using `{hash_tags}` or split cross-entity operations',
        'Increase hash slots from 16,384 to 32,768',
        'Wrap commands in `MULTI/EXEC`',
        'Switch to `UNLINK`',
      ],
      correctIndex: 0,
      resolutionNote: 'Multi-key operations in Redis Cluster require all keys to reside in the exact same hash slot.',
    },
    {
      id: 'cr-rd-5',
      trackId: 'redis',
      severity: 'SEV-2',
      title: 'Stream Memory Growing Forever Despite XACK!',
      symptom: 'Consumer workers ack every event cleanly, yet `events:audit` grew to 9 GB.',
      metricAlert: 'XLEN events:audit = 24,000,000',
      options: [
        'Add `MAXLEN ~ 50000` on `XADD` and run `XTRIM` to cap stream length',
        'Switch to Redis Pub/Sub',
        'Run `XACK` twice',
        'Increase consumer group count',
      ],
      correctIndex: 0,
      resolutionNote: '`XACK` only clears the pending list; `MAXLEN ~` or `MINID` trims historical stream entries.',
    },
    {
      id: 'cr-rd-6',
      trackId: 'redis',
      severity: 'SEV-1',
      title: '500ms Latency Stall When Deleting a User Session List!',
      symptom: 'A bot accumulated 2M items in a single key and `DEL bot:events` stalled the cluster.',
      metricAlert: 'Slowlog: DEL 540ms',
      options: [
        'Use `UNLINK` instead of `DEL` (and enable `lazyfree-lazy-expire yes`)',
        'Run `GET` before `DEL`',
        'Switch to RDB-only persistence',
        'Disable pipelining',
      ],
      correctIndex: 0,
      resolutionNote: '`UNLINK` frees large data structures asynchronously off the main thread.',
    },
  ],
};
