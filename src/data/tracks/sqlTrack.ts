import { TrackCurriculum } from '../../types/game';
import { TRACKS_META } from '../tracksMeta';

export const SQL_TRACK: TrackCurriculum = {
  meta: TRACKS_META.sql,
  starterSamples: [
    {
      label: 'Top Customers by Spend',
      query: `SELECT c.name, c.tier, COUNT(o.id) AS order_count, SUM(o.total_amount) AS total_spend
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'completed'
GROUP BY c.id
ORDER BY total_spend DESC;`,
    },
    {
      label: 'Window Rank by Department',
      query: `SELECT d.name AS dept, e.name, e.salary,
  DENSE_RANK() OVER (PARTITION BY e.department_id ORDER BY e.salary DESC) AS dept_rank
FROM employees e
JOIN departments d ON d.id = e.department_id
ORDER BY d.name, dept_rank;`,
    },
    {
      label: 'Running Revenue Total (CTE)',
      query: `WITH monthly AS (
  SELECT substr(order_date, 1, 7) AS month, SUM(total_amount) AS rev
  FROM orders
  WHERE status = 'completed'
  GROUP BY 1
)
SELECT month, rev, SUM(rev) OVER (ORDER BY month) AS cumulative_rev
FROM monthly;`,
    },
    {
      label: 'Inspect B-Tree Query Plan',
      query: `SELECT id, order_date, total_amount
FROM orders
WHERE customer_id = 101 AND order_date >= '2025-02-01';`,
    },
  ],
  worlds: [
    {
      id: 'sql-foundations',
      trackId: 'sql',
      order: 1,
      tier: 1,
      name: 'Relational Foundations & Execution Order',
      subtitle: 'Logical query pipeline, filtering, NULL three-valued logic & normalization',
      summary:
        'SQL is declarative: you write SELECT first, yet the database evaluates FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Mastering execution order and NULL traps prevents 80% of subtle bugs.',
      archetype3D: 'btree',
      accentColor: '#22d3ee',
      simulatorCode: `SELECT department_id, COUNT(*) AS headcount, AVG(salary) AS avg_sal
FROM employees
WHERE hired_year >= 2020
GROUP BY department_id
HAVING AVG(salary) > 165000
ORDER BY avg_sal DESC
LIMIT 3;`,
      simulatorSteps: [
        {
          id: 's1',
          title: '1. FROM scans base relation',
          activeLines: [2],
          narrative: 'The engine first binds the `employees` table (10 rows) before evaluating any column expressions or aliases.',
          metrics: [
            { label: 'Active Stage', value: 'FROM employees', tone: 'cyan' },
            { label: 'Candidate Rows', value: '10 rows', tone: 'purple' },
          ],
          visualCue: 'scan',
        },
        {
          id: 's2',
          title: '2. WHERE prunes rows early',
          activeLines: [3],
          narrative: 'Predicate `hired_year >= 2020` filters rows BEFORE aggregation—shrinking memory and CPU cost downstream.',
          metrics: [
            { label: 'Rows Kept', value: '9 of 10', tone: 'emerald' },
            { label: 'Null Trap', value: 'NULL = NULL is UNKNOWN', tone: 'amber' },
          ],
          visualCue: 'filter',
        },
        {
          id: 's3',
          title: '3. GROUP BY + HAVING aggregate & prune groups',
          activeLines: [4, 5],
          narrative: 'Rows collapse into per-department hash buckets; HAVING discards groups whose average salary is <= 165000.',
          metrics: [
            { label: 'Buckets', value: '4 depts -> 3 kept', tone: 'cyan' },
            { label: 'Rule', value: 'WHERE=rows, HAVING=groups', tone: 'emerald' },
          ],
          visualCue: 'aggregate',
        },
        {
          id: 's4',
          title: '4. SELECT projects, ORDER BY sorts, LIMIT caps',
          activeLines: [1, 6, 7],
          narrative: 'Only now are SELECT aliases (`avg_sal`) computed, sorted in descending order, and sliced to top 3.',
          metrics: [
            { label: 'Final Output', value: '3 rows', tone: 'emerald' },
            { label: 'Alias Scope', value: 'Visible in ORDER BY', tone: 'purple' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SELECT name, role, salary
FROM employees
WHERE salary >= 190000
ORDER BY salary DESC;`,
      sandboxGoalTip: 'Try filtering `employees` or grouping `orders` by `status` in the live SQLite WASM sandbox.',
      missions: [
        {
          id: 'sql-w1-m1',
          kind: 'wire-order',
          title: 'SQL Logical Execution Pipeline',
          prompt: 'Order the SQL clauses in the exact sequence the database engine logically evaluates them.',
          items: [
            { id: 'from', label: 'FROM / JOIN', detail: 'Assemble source rows' },
            { id: 'where', label: 'WHERE', detail: 'Filter individual rows' },
            { id: 'group', label: 'GROUP BY & HAVING', detail: 'Aggregate & filter groups' },
            { id: 'select', label: 'SELECT', detail: 'Compute projected columns & aliases' },
            { id: 'order', label: 'ORDER BY & LIMIT', detail: 'Sort final set and slice top N' },
          ],
          correctOrder: ['from', 'where', 'group', 'select', 'order'],
          explanation: 'Understanding FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT explains why SELECT aliases fail in WHERE.',
          xp: 60,
        },
        {
          id: 'sql-w1-m2',
          kind: 'bug-fix',
          title: 'Fix the NULL Equality Bug',
          prompt: 'Find employees who have NO manager (top-level executives). Spot and repair the broken predicate.',
          codeLines: [
            'SELECT name, role',
            'FROM employees',
            'WHERE manager_id = NULL;',
          ],
          bugLineIndex: 2,
          fixes: [
            { code: 'WHERE manager_id IS NULL;', label: 'Use IS NULL for three-valued logic', isCorrect: true },
            { code: 'WHERE manager_id == NULL;', label: 'Use double equals', isCorrect: false },
            { code: 'WHERE COALESCE(manager_id) = 0;', label: 'Single-arg COALESCE', isCorrect: false },
          ],
          explanation: 'In SQL 3-valued logic, `x = NULL` always evaluates to UNKNOWN (falsy in WHERE). Always use `IS NULL` or `IS NOT NULL`.',
          xp: 60,
        },
        {
          id: 'sql-w1-m3',
          kind: 'sandbox-query',
          title: 'Live SQL: High-Earning Engineers',
          prompt: 'Write a live SQL query against `employees` returning `name` and `salary` for everyone earning > 200000, sorted by `salary` descending.',
          starterQuery: `SELECT name, salary
FROM employees
WHERE salary > 200000
ORDER BY salary DESC;`,
          solutionQuery: `SELECT name, salary
FROM employees
WHERE salary > 200000
ORDER BY salary DESC;`,
          hint: 'Filter `salary > 200000` and sort with `ORDER BY salary DESC`.',
          validation: {
            mustContainQueryTokens: ['select', 'employees', 'order by'],
            mustContainOutput: ['Ada Chen', 'Priya Nair', 'Elena Rostova'],
            mustMatchRowCount: 3,
          },
          explanation: 'Awesome! Ada Chen (245k), Priya Nair (210k), and Elena Rostova (205k) match cleanly.',
          xp: 90,
        },
      ],
      boss: {
        id: 'boss-sql-1',
        name: 'Nullius the Unknown',
        title: 'Guardian of Relational Semantics',
        flavor: 'Breaks careless queries with three-valued logic, COUNT(*) vs COUNT(col), and alias scoping traps.',
        xpReward: 150,
        shields: [
          {
            id: 'bs-sql1-1',
            name: 'COUNT Semantics Shield',
            category: 'Correctness',
            prompt: 'Table `employees` has 10 rows, and 1 row has `manager_id = NULL`. What does `SELECT COUNT(*), COUNT(manager_id) FROM employees` return?',
            options: ['10 and 9', '10 and 10', '9 and 9', 'Throws a NULL error'],
            correctIndex: 0,
            explanation: '`COUNT(*)` counts rows regardless of NULLs; `COUNT(col)` ignores NULL values in `col`.',
          },
          {
            id: 'bs-sql1-2',
            name: 'NOT IN Trap Shield',
            category: 'Edge Cases',
            prompt: 'Why does `WHERE id NOT IN (SELECT manager_id FROM employees)` return ZERO rows?',
            options: [
              'Subquery contains a NULL, making every `id <> NULL` evaluate to UNKNOWN',
              'NOT IN is deprecated in SQL',
              'SQLite cannot join a table to itself',
              'Because id is an integer primary key',
            ],
            correctIndex: 0,
            explanation: '`x NOT IN (1, 2, NULL)` expands to `x <> 1 AND x <> 2 AND x <> NULL`, which is never TRUE! Use `NOT EXISTS` or filter `WHERE manager_id IS NOT NULL`.',
          },
          {
            id: 'bs-sql1-3',
            name: 'HAVING vs WHERE Shield',
            category: 'Scale & Internals',
            prompt: 'On a 50M-row table, why is filtering `WHERE status = "completed"` far faster than putting `status = "completed"` in `HAVING`?',
            options: [
              'WHERE prunes rows before grouping (and can use an index), whereas HAVING runs after aggregating all 50M rows',
              'HAVING disables parallel query workers',
              'WHERE runs on the client side',
              'There is no performance difference',
            ],
            correctIndex: 0,
            explanation: 'Predicate pushdown via WHERE reduces rows before expensive hash/sort aggregation and unlocks B-Tree index seeks.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sql-1a',
          trackId: 'sql',
          worldId: 'sql-foundations',
          question: 'Why does `WHERE col NOT IN (subquery)` silently return 0 rows if the subquery yields even a single NULL?',
          answer: 'Three-valued logic: `x <> NULL` evaluates to UNKNOWN, turning the entire AND chain UNKNOWN.',
          memoryHook: 'One NULL poisons `NOT IN`—reach for `NOT EXISTS` to stay NULL-safe.',
        },
        {
          id: 'rc-sql-1b',
          trackId: 'sql',
          worldId: 'sql-foundations',
          question: 'What is the logical evaluation order of SQL clauses?',
          answer: 'FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT/OFFSET.',
          memoryHook: 'Filter early (WHERE), group middle (GROUP/HAVING), project & sort late (SELECT/ORDER).',
        },
      ],
      codex: [
        {
          heading: 'SQL Execution Pipeline & NULL Safety',
          summary: 'Write predictable queries by aligning with the planner execution sequence.',
          bullets: [
            'Logical order: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.',
            'Always compare NULL using `IS NULL` / `IS NOT NULL` or `IS DISTINCT FROM`.',
            'Prefer `NOT EXISTS` over `NOT IN` on nullable foreign keys.',
          ],
          snippet: `SELECT c.name\nFROM customers c\nWHERE NOT EXISTS (\n  SELECT 1 FROM orders o WHERE o.customer_id = c.id\n);`,
          trap: 'Putting a non-aggregated row filter in HAVING forces full-table aggregation before discarding rows.',
        },
      ],
    },
    {
      id: 'sql-joins-modeling',
      trackId: 'sql',
      order: 2,
      tier: 1,
      name: 'Joins, Keys & Relational Modeling',
      subtitle: 'INNER vs LEFT JOIN traps, fan-out bugs, self-joins & foreign keys',
      summary:
        'Joining normalized tables without multiplying metrics is a core superpower. Learn when predicates belong in ON vs WHERE, and how to prevent silent fan-out inflation.',
      archetype3D: 'btree',
      accentColor: '#38bdf8',
      simulatorCode: `SELECT c.name, COUNT(o.id) AS completed_orders
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id AND o.status = 'completed'
GROUP BY c.id, c.name;`,
      simulatorSteps: [
        {
          id: 'j1',
          title: '1. Preserve every left-side customer',
          activeLines: [2, 3],
          narrative: 'LEFT JOIN guarantees every row in `customers` appears at least once—even those with zero completed orders.',
          metrics: [
            { label: 'Left Rows', value: '6 customers', tone: 'cyan' },
            { label: 'Join Type', value: 'LEFT OUTER', tone: 'purple' },
          ],
          visualCue: 'scan',
        },
        {
          id: 'j2',
          title: '2. Filter right table inside ON, not WHERE',
          activeLines: [4],
          narrative: 'Putting `o.status = "completed"` in `ON` keeps customers with 0 completed orders as NULL-padded rows instead of dropping them!',
          metrics: [
            { label: 'Solstice AI', value: 'Preserved (0 orders)', tone: 'emerald' },
            { label: 'Trap Avoided', value: 'LEFT -> INNER conversion', tone: 'amber' },
          ],
          visualCue: 'filter',
        },
        {
          id: 'j3',
          title: '3. COUNT(o.id) avoids counting NULL placeholders',
          activeLines: [1, 5],
          narrative: '`COUNT(o.id)` returns 0 for customers with no matching completed orders, whereas `COUNT(*)` would wrongly return 1.',
          metrics: [
            { label: 'COUNT(o.id)', value: '0 for no match', tone: 'emerald' },
            { label: 'COUNT(*)', value: '1 (Bug!)', tone: 'rose' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SELECT c.name, COUNT(o.id) AS completed_orders, COALESCE(SUM(o.total_amount), 0) AS revenue
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'completed'
GROUP BY c.id
ORDER BY revenue DESC;`,
      sandboxGoalTip: 'Move `o.status = "completed"` from ON into WHERE and observe how customers with 0 completed orders vanish!',
      missions: [
        {
          id: 'sql-w2-m1',
          kind: 'bug-fix',
          title: 'Save the Disappearing Customers',
          prompt: 'This query intends to list ALL customers alongside their completed order count (including 0). Fix the clause that accidentally turns LEFT JOIN into INNER JOIN.',
          codeLines: [
            'SELECT c.name, COUNT(o.id) AS completed_cnt',
            'FROM customers c',
            'LEFT JOIN orders o ON o.customer_id = c.id',
            "WHERE o.status = 'completed'",
            'GROUP BY c.id;',
          ],
          bugLineIndex: 3,
          fixes: [
            { code: "AND o.status = 'completed' -- (moved into ON clause)", label: 'Move predicate into JOIN ON clause', isCorrect: true },
            { code: "HAVING o.status = 'completed'", label: 'Move predicate to HAVING', isCorrect: false },
            { code: "WHERE o.status != 'cancelled'", label: 'Use != cancelled instead', isCorrect: false },
          ],
          explanation: 'Filtering a right-table column in `WHERE` rejects NULL-extended rows, silently converting a `LEFT JOIN` into an `INNER JOIN`.',
          xp: 70,
        },
        {
          id: 'sql-w2-m2',
          kind: 'sandbox-query',
          title: 'Live SQL: Customer Revenue Leaderboard',
          prompt: 'Join `customers` and `orders` (completed only) to return `name` and `SUM(total_amount)` for all Enterprise customers with total spend > 4000.',
          starterQuery: `SELECT c.name, SUM(o.total_amount) AS spend
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE c.tier = 'Enterprise' AND o.status = 'completed'
GROUP BY c.id
HAVING SUM(o.total_amount) > 4000;`,
          solutionQuery: `SELECT c.name, SUM(o.total_amount) AS spend
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE c.tier = 'Enterprise' AND o.status = 'completed'
GROUP BY c.id
HAVING SUM(o.total_amount) > 4000;`,
          hint: 'Join `customers c` with `orders o`, filter Enterprise + completed, GROUP BY c.id, HAVING SUM > 4000.',
          validation: {
            mustContainQueryTokens: ['join', 'group by', 'having'],
            mustContainOutput: ['Acme Cloud', 'Nordic Pay'],
            mustMatchRowCount: 2,
          },
          explanation: 'Acme Cloud (7400) and Nordic Pay (4050) both clear the 4000 Enterprise threshold!',
          xp: 95,
        },
      ],
      boss: {
        id: 'boss-sql-2',
        name: 'Cartesius the Fan-Out Hydra',
        title: 'Lord of Exploding Joins',
        flavor: 'Doubles your revenue reports whenever two 1-to-Many tables are joined directly in the same query.',
        xpReward: 160,
        shields: [
          {
            id: 'bs-sql2-1',
            name: 'Fan-Out Shield',
            category: 'Correctness',
            prompt: 'An order has 3 `order_items` and 2 `payments`. Joining `orders -> order_items -> payments` and running `SUM(payments.amount)` will:',
            options: [
              'Triple-count every payment (3x fan-out inflation)',
              'Automatically deduplicate by payment id',
              'Throw a relational integrity error',
              'Return the exact payment sum',
            ],
            correctIndex: 0,
            explanation: 'Joining two independent child tables creates a local Cartesian product (3 × 2 = 6 rows). Pre-aggregate in CTEs before joining!',
          },
          {
            id: 'bs-sql2-2',
            name: 'LEFT JOIN + COUNT Shield',
            category: 'Edge Cases',
            prompt: 'After `customers c LEFT JOIN orders o ON o.customer_id = c.id`, which expression accurately gives 0 for customers with no orders?',
            options: ['COUNT(o.id)', 'COUNT(*)', 'COUNT(c.id)', 'SUM(1)'],
            correctIndex: 0,
            explanation: '`COUNT(o.id)` skips NULLs from unmatched right-side rows, whereas `COUNT(*)` counts the NULL-padded customer row as 1.',
          },
          {
            id: 'bs-sql2-3',
            name: 'Hash vs Nested Loop Shield',
            category: 'Scale & Internals',
            prompt: 'When joining two large unindexed 1M-row tables on `a.org_id = b.org_id`, which join algorithm does PostgreSQL prefer?',
            options: ['Hash Join (build hash table on smaller side, probe in O(N+M))', 'Nested Loop Join O(N*M)', 'Cross Join', 'Bitmap Scan'],
            correctIndex: 0,
            explanation: 'Hash Join streams both inputs in O(N+M) time instead of O(N*M) nested loops when equality predicates lack selective indexes.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sql-2a',
          trackId: 'sql',
          worldId: 'sql-joins-modeling',
          question: 'How do you safely aggregate two separate 1-to-Many child tables (e.g. `order_items` and `refunds`) against `orders`?',
          answer: 'Pre-aggregate each child table in its own CTE (`GROUP BY order_id`) first, then join the 1-to-1 summaries to `orders`.',
          memoryHook: 'Aggregate before joining sibling 1:N tables—never multiply children!',
        },
      ],
      codex: [
        {
          heading: 'Safe Joins & Fan-Out Prevention',
          summary: 'Keep outer joins intact and metrics exact.',
          bullets: [
            'Right-table filters in LEFT JOIN belong in `ON`, not `WHERE`.',
            'Use `COUNT(right.id)` instead of `COUNT(*)` after a LEFT JOIN.',
            'Pre-aggregate independent 1:N child tables in CTEs before joining.',
          ],
          trap: 'Joining `orders -> order_items` and `orders -> payments` in one flat query inflates sums by N × M.',
        },
      ],
    },
    {
      id: 'sql-windows-ctes',
      trackId: 'sql',
      order: 3,
      tier: 2,
      name: 'Window Functions & Recursive CTEs',
      subtitle: 'OVER(PARTITION BY ... ORDER BY ...), RANK vs DENSE_RANK, LAG/LEAD & hierarchies',
      summary:
        'Window functions compute rankings, running totals, and period-over-period deltas WITHOUT collapsing rows—eliminating slow self-joins and unlocking senior analytics queries.',
      archetype3D: 'btree',
      accentColor: '#06b6d4',
      simulatorCode: `WITH ranked AS (
  SELECT name, department_id, salary,
    DENSE_RANK() OVER (
      PARTITION BY department_id
      ORDER BY salary DESC
    ) AS rnk
  FROM employees
)
SELECT * FROM ranked WHERE rnk <= 2;`,
      simulatorSteps: [
        {
          id: 'w1',
          title: '1. PARTITION BY splits logical frames',
          activeLines: [4],
          narrative: 'Unlike GROUP BY, PARTITION BY keeps every employee row intact while grouping calculation frames by department.',
          metrics: [
            { label: 'Partitions', value: '4 department frames', tone: 'cyan' },
            { label: 'Rows Collapsed?', value: 'No (all 10 preserved)', tone: 'emerald' },
          ],
          visualCue: 'aggregate',
        },
        {
          id: 'w2',
          title: '2. ORDER BY sorts each frame independently',
          activeLines: [3, 5],
          narrative: '`DENSE_RANK()` assigns 1, 2, 3 without gaps on ties (`RANK()` skips; `ROW_NUMBER()` breaks ties arbitrarily).',
          metrics: [
            { label: 'Ties: [100,100,90]', value: 'DENSE_RANK -> 1,1,2', tone: 'purple' },
            { label: 'RANK()', value: '1,1,3 (skips 2)', tone: 'amber' },
          ],
          visualCue: 'filter',
        },
        {
          id: 'w3',
          title: '3. Outer CTE filters window result',
          activeLines: [9],
          narrative: 'Because window functions evaluate AFTER `WHERE`, wrapping in a CTE (or `QUALIFY` in Snowflake/DuckDB) lets you filter `rnk <= 2`.',
          metrics: [
            { label: 'Pattern', value: 'Top-K per Group', tone: 'emerald' },
            { label: 'Complexity', value: 'Single Sort O(N log N)', tone: 'cyan' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SELECT e.name, d.name AS dept, e.salary,
  RANK() OVER (PARTITION BY d.id ORDER BY e.salary DESC) AS rnk,
  e.salary - LAG(e.salary) OVER (PARTITION BY d.id ORDER BY e.salary DESC) AS diff_from_above
FROM employees e
JOIN departments d ON d.id = e.department_id;`,
      sandboxGoalTip: 'Try computing Top-1 highest-paid employee per department using a CTE + ROW_NUMBER()!',
      missions: [
        {
          id: 'sql-w3-m1',
          kind: 'fill-blank',
          title: '7-Day Moving Average Frame',
          prompt: 'Complete the window frame to compute a running sum ordered by `order_date` per customer.',
          codeTemplate: `SELECT customer_id, order_date,
  SUM(total_amount) {{0}} (
    {{1}} BY customer_id
    ORDER BY order_date
  ) AS running_total
FROM orders;`,
          blanks: [
            { answer: 'OVER', hint: 'Keyword that introduces a window specification' },
            { answer: 'PARTITION', hint: 'Splits the window per customer without collapsing rows' },
          ],
          tokenBank: ['OVER', 'PARTITION', 'GROUP', 'WINDOW', 'HAVING'],
          explanation: '`SUM(...) OVER (PARTITION BY customer_id ORDER BY order_date)` computes a cumulative sum per customer while keeping each order row.',
          xp: 75,
        },
        {
          id: 'sql-w3-m2',
          kind: 'sandbox-query',
          title: 'Live SQL: Top Earner Per Department',
          prompt: 'Use a CTE and `ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY salary DESC)` to return ONLY the #1 highest-paid employee in each of the 4 departments.',
          starterQuery: `WITH ranked AS (
  SELECT name, department_id, salary,
    ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY salary DESC) AS rn
  FROM employees
)
SELECT name, department_id, salary
FROM ranked
WHERE rn = 1;`,
          solutionQuery: `WITH ranked AS (
  SELECT name, department_id, salary,
    ROW_NUMBER() OVER (PARTITION BY department_id ORDER BY salary DESC) AS rn
  FROM employees
)
SELECT name, department_id, salary
FROM ranked
WHERE rn = 1;`,
          hint: 'Wrap ROW_NUMBER() in a `WITH ranked AS (...)` CTE and filter `WHERE rn = 1`.',
          validation: {
            mustContainQueryTokens: ['over', 'partition by', 'where'],
            mustContainOutput: ['Ada Chen', 'Priya Nair', 'Elena Rostova', 'Liam OConnor'],
            mustMatchRowCount: 4,
          },
          explanation: 'Top-K per group with `ROW_NUMBER()` is one of the highest-frequency senior SQL interview & production patterns!',
          xp: 100,
        },
      ],
      boss: {
        id: 'boss-sql-3',
        name: 'Chronos the Frame Weaver',
        title: 'Architect of Sliding Windows',
        flavor: 'Tests your command of RANGE vs ROWS frames, LAG/LEAD gaps, and Recursive CTE termination.',
        xpReward: 180,
        shields: [
          {
            id: 'bs-sql3-1',
            name: 'Frame Default Shield',
            category: 'Correctness',
            prompt: 'When you write `SUM(x) OVER (ORDER BY day)` with duplicate `day` values, what is the default SQL frame?',
            options: [
              'RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW (peers with the same day are summed together)',
              'ROWS BETWEEN 1 PRECEDING AND CURRENT ROW',
              'Entire table sum',
              'Syntax error unless ROWS is specified',
            ],
            correctIndex: 0,
            explanation: 'Default `RANGE` includes all peer rows sharing the same ORDER BY value; use `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` for strict row-by-row accumulation.',
          },
          {
            id: 'bs-sql3-2',
            name: 'LAST_VALUE Trap Shield',
            category: 'Edge Cases',
            prompt: 'Why does `LAST_VALUE(salary) OVER (PARTITION BY dept ORDER BY salary)` unexpectedly return the CURRENT row salary instead of the department maximum?',
            options: [
              'The default frame ends at CURRENT ROW; you must specify `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`',
              'LAST_VALUE only works with DESC order',
              'LAST_VALUE ignores PARTITION BY',
              'It is a bug in SQLite',
            ],
            correctIndex: 0,
            explanation: 'With an ORDER BY present, the frame stops at CURRENT ROW unless you extend it to `UNBOUNDED FOLLOWING`.',
          },
          {
            id: 'bs-sql3-3',
            name: 'Recursive Cycle Shield',
            category: 'Scale & Internals',
            prompt: 'How do you prevent an infinite loop in a `WITH RECURSIVE` org-chart or graph query in PostgreSQL?',
            options: [
              'Track visited node IDs in a path array / `CYCLE` clause and cap depth',
              'Use `SELECT DISTINCT` in the outer query',
              'Add an index on `manager_id`',
              'Use `LIMIT 100` inside the recursive term',
            ],
            correctIndex: 0,
            explanation: 'Cycles in hierarchical data cause infinite recursion unless you guard against already-visited IDs or use Postgres `CYCLE` detection.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sql-3a',
          trackId: 'sql',
          worldId: 'sql-windows-ctes',
          question: 'What is the difference between `ROW_NUMBER()`, `RANK()`, and `DENSE_RANK()` on ties `[100, 100, 90]`?',
          answer: '`ROW_NUMBER()` -> 1, 2, 3; `RANK()` -> 1, 1, 3; `DENSE_RANK()` -> 1, 1, 2.',
          memoryHook: 'DENSE has no gaps; RANK skips like Olympic medals (gold, gold, bronze).',
        },
      ],
      codex: [
        {
          heading: 'Window Functions & Top-K Pattern',
          summary: 'Analytics without row collapse.',
          bullets: [
            'Use `ROW_NUMBER()` for exact Top-1 per group, `DENSE_RANK()` when ties share a rank.',
            'Explicitly specify `ROWS BETWEEN ...` for moving averages and `LAST_VALUE()`.',
            'Window functions evaluate after `WHERE` and `GROUP BY`, so filter their output in an outer CTE.',
          ],
          snippet: `SUM(rev) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)`,
        },
      ],
    },
    {
      id: 'sql-btree-indexes',
      trackId: 'sql',
      order: 4,
      tier: 2,
      name: 'B-Tree Indexes & Query Plans',
      subtitle: 'Leftmost prefix rule, covering indexes, sargability & EXPLAIN ANALYZE',
      summary:
        'An index turns a 50M-row sequential scan into 4 B-Tree page hops (~0.2ms). Learn how composite key order, covering indexes (`INCLUDE`), and sargable predicates make or break production latency.',
      archetype3D: 'btree',
      accentColor: '#0ea5e9',
      simulatorCode: `CREATE INDEX idx_orders_cust_date
  ON orders(customer_id, order_date);

EXPLAIN ANALYZE
SELECT id, total_amount
FROM orders
WHERE customer_id = 101
  AND order_date >= '2025-02-01';`,
      simulatorSteps: [
        {
          id: 'b1',
          title: '1. Root Page binary search',
          activeLines: [1, 2],
          narrative: 'The B-Tree root holds sorted separator keys `(customer_id, order_date)`. One comparison narrows millions of keys down to a single child branch.',
          metrics: [
            { label: 'Tree Height', value: '3–4 levels for 100M rows', tone: 'cyan' },
            { label: 'Page Size', value: '8 KB (Postgres)', tone: 'purple' },
          ],
          visualCue: 'btree-root',
        },
        {
          id: 'b2',
          title: '2. Internal branch follows leftmost prefix',
          activeLines: [7],
          narrative: 'Equality on leading column `customer_id = 101` jumps directly to the contiguous leaf range for customer 101.',
          metrics: [
            { label: 'Leading Column', value: 'customer_id = 101 (EQ)', tone: 'emerald' },
            { label: 'Rule', value: 'Equality before Range', tone: 'amber' },
          ],
          visualCue: 'btree-branch',
        },
        {
          id: 'b3',
          title: '3. Leaf doubly-linked range scan',
          activeLines: [8],
          narrative: 'Because leaf pages are linked sequentially, `order_date >= 2025-02-01` walks right across leaf entries without re-traversing the tree.',
          metrics: [
            { label: 'Plan Node', value: 'INDEX RANGE SCAN', tone: 'emerald' },
            { label: 'Heap Fetches', value: 'Only matching TIDs', tone: 'cyan' },
          ],
          visualCue: 'btree-leaf',
        },
        {
          id: 'b4',
          title: '4. Covering Index eliminates Heap Fetches',
          activeLines: [5],
          narrative: 'Adding `INCLUDE (total_amount)` lets Postgres satisfy the entire query via an **Index-Only Scan**—zero random heap I/O!',
          metrics: [
            { label: 'Optimization', value: 'Index-Only Scan', tone: 'emerald' },
            { label: 'Speedup', value: '5x–20x fewer pages', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SELECT id, customer_id, order_date, total_amount
FROM orders
WHERE customer_id = 101 AND order_date >= '2025-02-01';`,
      sandboxGoalTip: 'Check the live EXPLAIN QUERY PLAN panel below the results! Compare `WHERE customer_id = 101` vs `WHERE strftime("%Y", order_date) = "2025"`.',
      missions: [
        {
          id: 'sql-w4-m1',
          kind: 'predict',
          title: 'Composite Index Leftmost Prefix',
          prompt: 'Given `CREATE INDEX idx ON orders(customer_id, order_date, status)`. Which WHERE clause CANNOT efficiently seek using this index?',
          code: `A) WHERE customer_id = 101
B) WHERE customer_id = 101 AND order_date >= '2025-02-01'
C) WHERE order_date >= '2025-02-01'
D) WHERE customer_id = 101 AND order_date = '2025-02-02' AND status = 'completed'`,
          options: [
            'C — skips leading column `customer_id`',
            'A — only uses one column',
            'B — combines equality and range',
            'D — uses all three columns',
          ],
          correctIndex: 0,
          explanation: 'B-Tree composite keys are sorted by `(customer_id, order_date, status)` like a phonebook `(LastName, FirstName)`. Skipping `customer_id` forces a full scan.',
          xp: 75,
        },
        {
          id: 'sql-w4-m2',
          kind: 'bug-fix',
          title: 'Make the Date Predicate Sargable',
          prompt: 'Wrapping an indexed column in a function breaks B-Tree index seeks. Refactor line 3 so the index on `order_date` is usable!',
          codeLines: [
            'SELECT id, total_amount',
            'FROM orders',
            "WHERE substr(order_date, 1, 4) = '2025';",
          ],
          bugLineIndex: 2,
          fixes: [
            { code: "WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01';", label: 'Rewrite as half-open range on raw column', isCorrect: true },
            { code: "WHERE CAST(order_date AS INT) = 2025;", label: 'Cast column to INT', isCorrect: false },
            { code: "WHERE order_date LIKE '%2025%';", label: 'Use leading wildcard LIKE', isCorrect: false },
          ],
          explanation: 'SARGable (Search ARGument-able) predicates keep the indexed column naked on one side of the operator so B-Tree bounds work.',
          xp: 80,
        },
        {
          id: 'sql-w4-m3',
          kind: 'sandbox-query',
          title: 'Live SQL: Trigger an Index Seek',
          prompt: 'Query `orders` using the existing composite index `idx_orders_customer_date(customer_id, order_date)` to fetch `id` and `total_amount` for `customer_id = 101` with `order_date >= "2025-02-01"`.',
          starterQuery: `SELECT id, total_amount
FROM orders
WHERE customer_id = 101 AND order_date >= '2025-02-01';`,
          solutionQuery: `SELECT id, total_amount
FROM orders
WHERE customer_id = 101 AND order_date >= '2025-02-01';`,
          hint: 'Use `customer_id = 101 AND order_date >= \'2025-02-01\'` so SQLite uses `SEARCH orders USING INDEX idx_orders_customer_date`.',
          validation: {
            mustContainQueryTokens: ['customer_id', 'order_date'],
            mustContainOutput: ['idx_orders_customer_date', '1003', '1008'],
            mustMatchRowCount: 2,
          },
          explanation: 'Look at the Query Plan: `SEARCH orders USING INDEX idx_orders_customer_date` — zero full-table scan!',
          xp: 100,
        },
      ],
      boss: {
        id: 'boss-sql-4',
        name: 'SeqScan the Disk Devourer',
        title: 'Eater of IOPS',
        flavor: 'Turns innocent ORM queries into 30-second full table scans and bloated index write amplification.',
        xpReward: 190,
        shields: [
          {
            id: 'bs-sql4-1',
            name: 'Column Order Shield',
            category: 'Correctness',
            prompt: 'Your query runs `WHERE status = ? AND created_at >= ? ORDER BY created_at DESC`. What is the optimal B-Tree index column order?',
            options: [
              '(status, created_at)',
              '(created_at, status)',
              'Two separate single-column indexes',
              '(id, status, created_at)',
            ],
            correctIndex: 0,
            explanation: 'Put Equality columns (`status`) BEFORE Range/Sort columns (`created_at`) so the range slice is contiguous and already sorted!',
          },
          {
            id: 'bs-sql4-2',
            name: 'Leading Wildcard Shield',
            category: 'Edge Cases',
            prompt: 'Why can a standard B-Tree index accelerate `LIKE "acme%"` but NOT `LIKE "%acme%"`?',
            options: [
              'B-Tree keys are ordered lexicographically from the first character; a leading wildcard matches any prefix',
              'SQL forbids % at the start of a string',
              'LIKE only works on VARCHAR(50)',
              'B-Trees only index numbers',
            ],
            correctIndex: 0,
            explanation: 'For substring `%acme%` searches in Postgres, use a `pg_trgm` GIN trigram index instead of a B-Tree.',
          },
          {
            id: 'bs-sql4-3',
            name: 'Over-Indexing Shield',
            category: 'Scale & Internals',
            prompt: 'Why does adding 15 redundant indexes to a high-write `events` table degrade throughput?',
            options: [
              'Every INSERT/UPDATE/DELETE must maintain and WAL-log all 15 B-Trees and prevents Postgres HOT updates',
              'Indexes consume no extra disk space',
              'SELECT queries slow down exponentially with more than 5 indexes',
              'PostgreSQL limits tables to 10 indexes',
            ],
            correctIndex: 0,
            explanation: 'Indexes speed up reads at the expense of write amplification, WAL volume, RAM buffer cache eviction, and disabled Heap-Only Tuple (HOT) updates.',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sql-4a',
          trackId: 'sql',
          worldId: 'sql-btree-indexes',
          question: 'What is the golden rule for composite B-Tree index column ordering?',
          answer: 'Equality predicates first, Range/Sort column last (and `INCLUDE` non-key payload columns for Index-Only Scans).',
          memoryHook: 'EQ before RANGE—just like sorting a phonebook by City, then Zip.',
        },
      ],
      codex: [
        {
          heading: 'B-Tree Indexing & Sargability',
          summary: 'Design surgical indexes verified by EXPLAIN ANALYZE.',
          bullets: [
            'Order composite keys: Equality columns first → Range/Sort column last.',
            'Never wrap indexed columns in functions (`YEAR(dt) = 2025` -> `dt >= "2025-01-01" AND dt < "2026-01-01"`).',
            'Use Partial Indexes (`WHERE status = "pending"`) to shrink index size by 95% on skewed queues.',
          ],
          snippet: `CREATE INDEX CONCURRENTLY idx_pending_jobs\n  ON jobs(created_at)\n  WHERE status = 'pending';`,
          trap: 'Running `CREATE INDEX` without `CONCURRENTLY` in PostgreSQL takes a SHARE lock that blocks all production writes!',
        },
      ],
    },
    {
      id: 'sql-mvcc-transactions',
      trackId: 'sql',
      order: 5,
      tier: 3,
      name: 'MVCC, Isolation & Concurrency Control',
      subtitle: 'Snapshots, Read Committed vs Repeatable Read vs Serializable, Deadlocks & VACUUM',
      summary:
        'How does PostgreSQL let thousands of readers run concurrently without blocking writers? Multi-Version Concurrency Control (MVCC) stores row versions (`xmin`/`xmax`), paired with WAL durability and Vacuum.',
      archetype3D: 'mvcc',
      accentColor: '#818cf8',
      simulatorCode: `BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ;
SELECT balance FROM accounts WHERE id = 42; -- sees xmin=100
-- Concurrent Tx #105 commits balance = 500 (creates v2, xmax=105 on v1)
SELECT balance FROM accounts WHERE id = 42; -- still sees v1!
UPDATE accounts SET balance = balance - 100 WHERE id = 42;
-- ERROR: could not serialize access due to concurrent update`,
      simulatorSteps: [
        {
          id: 'm1',
          title: '1. Snapshot captured at Tx start',
          activeLines: [1, 2],
          narrative: 'Tx #104 takes a snapshot at BEGIN. It sees tuple v1 (`xmin=100, xmax=NULL`). Readers acquire ZERO row locks!',
          metrics: [
            { label: 'Tx Snapshot', value: 'xid <= 104', tone: 'cyan' },
            { label: 'Read Lock?', value: 'NONE (MVCC)', tone: 'emerald' },
          ],
          visualCue: 'mvcc-v1',
        },
        {
          id: 'm2',
          title: '2. Concurrent writer appends v2',
          activeLines: [3],
          narrative: 'Tx #105 does not overwrite v1 in place—it marks v1 `xmax=105` and inserts a brand-new tuple v2 (`xmin=105`).',
          metrics: [
            { label: 'v1 Tuple', value: 'xmin=100, xmax=105', tone: 'amber' },
            { label: 'v2 Tuple', value: 'xmin=105, active', tone: 'purple' },
          ],
          visualCue: 'mvcc-v2',
        },
        {
          id: 'm3',
          title: '3. Repeatable Read preserves consistent view',
          activeLines: [4],
          narrative: 'Tx #104 re-reads account 42 and STILL sees v1 because `105 > snapshot_xid` — eliminating non-repeatable reads!',
          metrics: [
            { label: 'Visibility', value: 'v1 visible, v2 hidden', tone: 'emerald' },
            { label: 'Anomaly Blocked', value: 'Non-repeatable read', tone: 'cyan' },
          ],
          visualCue: 'mvcc-snapshot',
        },
        {
          id: 'm4',
          title: '4. First-Committer-Wins prevents Lost Updates',
          activeLines: [5, 6],
          narrative: 'When Tx #104 tries to UPDATE a row already modified after its snapshot, Postgres aborts with a serialization error—app must retry!',
          metrics: [
            { label: 'Protection', value: 'Lost Update blocked', tone: 'rose' },
            { label: 'Cleanup', value: 'AUTOVACUUM reclaims v1', tone: 'amber' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SELECT e.name, e.salary, d.budget
FROM employees e
JOIN departments d ON d.id = e.department_id
WHERE d.name = 'Payments';`,
      sandboxGoalTip: 'Think about what happens if two workers run `UPDATE products SET stock = stock - 1` concurrently without locking or atomic predicates!',
      missions: [
        {
          id: 'sql-w5-m1',
          kind: 'predict',
          title: 'Preventing Overselling Under Concurrency',
          prompt: 'Two checkout requests simultaneously buy the last item (`stock = 1`). Which pattern guarantees zero negative stock in PostgreSQL?',
          code: `Option A: SELECT stock -> if stock > 0 -> UPDATE stock = stock - 1
Option B: UPDATE products SET stock = stock - 1 WHERE id = $1 AND stock >= 1 RETURNING stock;
Option C: Use READ UNCOMMITTED
Option D: Run SELECT with NOLOCK`,
          options: [
            'Option B — single atomic conditional UPDATE acquires a row lock and re-evaluates `stock >= 1`',
            'Option A — checking in app memory is atomic',
            'Option C — dirty reads prevent overselling',
            'Option D — NOLOCK speeds up locks',
          ],
          correctIndex: 0,
          explanation: 'Check-then-act in application code suffers from TOCTOU lost updates. Atomic conditional `UPDATE ... WHERE stock >= 1` or `SELECT ... FOR UPDATE` serializes concurrent decrements.',
          xp: 85,
        },
        {
          id: 'sql-w5-m2',
          kind: 'fill-blank',
          title: 'Skip-Locked Job Queue Pattern',
          prompt: 'Build a contention-free Postgres job queue worker query that never blocks on rows already claimed by another worker.',
          codeTemplate: `SELECT id, payload
FROM jobs
WHERE status = 'queued'
ORDER BY created_at
LIMIT 1
FOR {{0}} {{1}} LOCKED;`,
          blanks: [
            { answer: 'UPDATE', hint: 'Acquires an exclusive row lock' },
            { answer: 'SKIP', hint: 'Skips rows already locked by other workers' },
          ],
          tokenBank: ['UPDATE', 'SKIP', 'SHARE', 'NOWAIT', 'WAIT'],
          explanation: '`FOR UPDATE SKIP LOCKED` lets dozens of queue workers grab distinct jobs concurrently with zero lock waiting!',
          xp: 85,
        },
      ],
      boss: {
        id: 'boss-sql-5',
        name: 'Bloatmaw the Deadlock Wyrm',
        title: 'Terror of Long-Running Transactions',
        flavor: 'Freezes connections with circular lock graphs and balloons table size by blocking Autovacuum.',
        xpReward: 210,
        shields: [
          {
            id: 'bs-sql5-1',
            name: 'Deadlock Prevention Shield',
            category: 'Correctness',
            prompt: 'Tx1 transfers from Account A → B while Tx2 transfers from Account B → A, causing frequent deadlocks. What is the canonical fix?',
            options: [
              'Always lock rows in a deterministic canonical order (e.g., lowest account ID first)',
              'Disable foreign keys',
              'Switch to READ UNCOMMITTED',
              'Increase `max_connections` to 5000',
            ],
            correctIndex: 0,
            explanation: 'Acquiring locks in consistent ascending ID order breaks the circular wait condition—making deadlocks mathematically impossible.',
          },
          {
            id: 'bs-sql5-2',
            name: 'Write Skew Shield',
            category: 'Edge Cases',
            prompt: 'Two on-call doctors both check `COUNT(*) >= 2` under `REPEATABLE READ` and each removes themselves, leaving 0 doctors on call. What anomaly is this and how do you stop it?',
            options: [
              'Write Skew — requires `SERIALIZABLE` (SSI) or explicit parent/advisory locking',
              'Dirty Read — fixed by Read Committed',
              'Phantom Read — fixed by adding an index',
              'Lost Update — fixed by Autovacuum',
            ],
            correctIndex: 0,
            explanation: 'Because each doctor updates a *different* row, Snapshot Isolation (Repeatable Read) allows Write Skew. PostgreSQL `SERIALIZABLE` (SSI) detects it!',
          },
          {
            id: 'bs-sql5-3',
            name: 'Idle-in-Transaction Shield',
            category: 'Scale & Internals',
            prompt: 'Why does a single forgotten `idle in transaction` session left open for 8 hours cause massive PostgreSQL table bloat?',
            options: [
              'Its old snapshot holds back the global xmin horizon, preventing VACUUM from reclaiming dead tuples across the database',
              'It disables the WAL writer',
              'It corrupts B-Tree root pages',
              'It locks the entire database from SELECTs',
            ],
            correctIndex: 0,
            explanation: 'Set `idle_in_transaction_session_timeout` in production so abandoned transactions never pin VACUUM horizons!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sql-5a',
          trackId: 'sql',
          worldId: 'sql-mvcc-transactions',
          question: 'Why does PostgreSQL need VACUUM when other engines like MySQL InnoDB use an undo log?',
          answer: 'PostgreSQL stores old row versions inline in the heap (`xmin`/`xmax`), so VACUUM must reclaim dead tuples and freeze old XIDs to prevent wraparound.',
          memoryHook: 'Postgres keeps ghosts in the heap—Autovacuum is the ghostbuster!',
        },
      ],
      codex: [
        {
          heading: 'MVCC, Locking & Queue Patterns',
          summary: 'High-concurrency ACID without deadlocks.',
          bullets: [
            'Readers never block writers and writers never block readers under MVCC.',
            'Lock multiple rows in ascending primary-key order to prevent deadlocks.',
            'Use `FOR UPDATE SKIP LOCKED` for distributed job workers.',
            'Configure `idle_in_transaction_session_timeout` to protect Autovacuum.',
          ],
        },
      ],
    },
    {
      id: 'sql-scale-partitioning',
      trackId: 'sql',
      order: 6,
      tier: 3,
      name: 'Partitioning, Replication & Scale Architecture',
      subtitle: 'Declarative partitioning, keyset pagination, PgBouncer pooling & WAL read replicas',
      summary:
        'Scale PostgreSQL cleanly past billions of rows: replace O(N) OFFSET pagination with O(log N) keyset cursors, prune partitions by date, pool connections, and handle read-replica lag.',
      archetype3D: 'mvcc',
      accentColor: '#3b82f6',
      simulatorCode: `-- Keyset (Cursor) Pagination: O(log N) even at page 10,000!
SELECT id, order_date, total_amount
FROM orders
WHERE (order_date, id) < ('2025-03-01', 1006)
ORDER BY order_date DESC, id DESC
LIMIT 20;`,
      simulatorSteps: [
        {
          id: 'sc1',
          title: '1. Why OFFSET 100000 collapses',
          activeLines: [1],
          narrative: '`OFFSET 100000 LIMIT 20` forces the database to fetch and discard 100,000 rows on every page turn—latency degrades linearly.',
          metrics: [
            { label: 'OFFSET Cost', value: 'O(offset + limit)', tone: 'rose' },
            { label: 'Keyset Cost', value: 'O(log N + limit)', tone: 'emerald' },
          ],
          visualCue: 'scan',
        },
        {
          id: 'sc2',
          title: '2. Tuple comparison seeks directly via composite index',
          activeLines: [4, 5],
          narrative: 'A composite index on `(order_date DESC, id DESC)` lets `(order_date, id) < ($cursor_date, $cursor_id)` seek straight to the next 20 rows.',
          metrics: [
            { label: 'Page 1 Latency', value: '0.4 ms', tone: 'emerald' },
            { label: 'Page 10,000 Latency', value: '0.4 ms (flat!)', tone: 'emerald' },
          ],
          visualCue: 'btree-leaf',
        },
        {
          id: 'sc3',
          title: '3. Partition Pruning + Instant Retention Drops',
          activeLines: [2, 3],
          narrative: 'Time-partitioned tables (`orders_2025_03`) prune irrelevant months AND let you drop old data via `DROP TABLE` in milliseconds instead of a massive DELETE + VACUUM.',
          metrics: [
            { label: 'Retention Drop', value: 'DROP TABLE (instant)', tone: 'cyan' },
            { label: 'Pooler', value: 'PgBouncer Transaction Mode', tone: 'purple' },
          ],
          visualCue: 'complete',
        },
      ],
      sandboxPresetQuery: `SELECT id, order_date, total_amount
FROM orders
WHERE (order_date < '2025-03-10')
ORDER BY order_date DESC, id DESC
LIMIT 4;`,
      sandboxGoalTip: 'Compare cursor-based filtering (`order_date < ... LIMIT 4`) vs `OFFSET`.',
      missions: [
        {
          id: 'sql-w6-m1',
          kind: 'predict',
          title: 'Read-Your-Own-Writes Replica Lag',
          prompt: 'A user updates their profile on the Primary DB and immediately reloads the page, hitting an async Read Replica 80ms behind—seeing stale data. Best fix?',
          code: `POST /profile  -> Primary DB (LSN 0/94A210)
GET  /profile  -> Read Replica (replayed up to LSN 0/949F00)`,
          options: [
            'Route the user’s reads to Primary for a short window or wait until replica LSN >= write LSN',
            'Disable WAL shipping',
            'Add a B-Tree index on `updated_at`',
            'Increase PgBouncer pool size',
          ],
          correctIndex: 0,
          explanation: 'Session stickiness (pinning recent writers to Primary) or LSN-aware routing guarantees Read-Your-Own-Writes consistency without slowing global reads.',
          xp: 90,
        },
        {
          id: 'sql-w6-m2',
          kind: 'sandbox-query',
          title: 'Live SQL: Keyset Cursor Next Page',
          prompt: 'Fetch the next 3 completed orders strictly older than `order_date = "2025-03-10"`, ordered newest first (`order_date DESC, id DESC`).',
          starterQuery: `SELECT id, order_date, total_amount
FROM orders
WHERE status = 'completed' AND order_date < '2025-03-10'
ORDER BY order_date DESC, id DESC
LIMIT 3;`,
          solutionQuery: `SELECT id, order_date, total_amount
FROM orders
WHERE status = 'completed' AND order_date < '2025-03-10'
ORDER BY order_date DESC, id DESC
LIMIT 3;`,
          hint: 'Filter `status = \'completed\' AND order_date < \'2025-03-10\'`, ORDER BY `order_date DESC, id DESC`, LIMIT 3.',
          validation: {
            mustContainQueryTokens: ['order by', 'limit 3'],
            mustContainOutput: ['1006', '1004', '1003'],
            mustMatchRowCount: 3,
          },
          explanation: 'Constant-time cursor pagination unlocked: orders 1006, 1004, and 1003 fetched with zero OFFSET scan!',
          xp: 110,
        },
      ],
      boss: {
        id: 'boss-sql-6',
        name: 'Monolith Prime',
        title: 'Sovereign of Billion-Row Tables',
        flavor: 'Crushes unpooled microservices with connection storms, deep OFFSETs, and unpruned billion-row scans.',
        xpReward: 240,
        shields: [
          {
            id: 'bs-sql6-1',
            name: 'Connection Storm Shield',
            category: 'Correctness',
            prompt: '200 serverless Lambdas each open 20 direct Postgres connections (4,000 total) and CPU spikes to 100% due to context switching. What fixes this?',
            options: [
              'Put PgBouncer / RDS Proxy in Transaction Pooling mode in front of Postgres',
              'Raise `max_connections` to 10,000',
              'Add more indexes',
              'Convert tables to UNLOGGED',
            ],
            correctIndex: 0,
            explanation: 'PostgreSQL spawns a backend process per connection. Transaction pooling multiplexes thousands of app clients onto ~50–100 active DB connections.',
          },
          {
            id: 'bs-sql6-2',
            name: 'Partition Pruning Shield',
            category: 'Edge Cases',
            prompt: 'Your table is range-partitioned by `created_at` (monthly). A query filters ONLY `WHERE user_id = 42`. What happens?',
            options: [
              'No partition pruning—Postgres must scan every monthly partition!',
              'Postgres automatically hashes `user_id` to 1 partition',
              'The query fails with a syntax error',
              'Only the latest partition is queried',
            ],
            correctIndex: 0,
            explanation: 'Queries must include the partition key (`created_at`) in `WHERE` to enable partition pruning.',
          },
          {
            id: 'bs-sql6-3',
            name: 'Zero-Downtime Migration Shield',
            category: 'Scale & Internals',
            prompt: 'You need to add a `NOT NULL` constraint to an existing 200M-row Postgres table without blocking traffic. Best approach?',
            options: [
              'Add `CHECK (col IS NOT NULL) NOT VALID`, then `VALIDATE CONSTRAINT` (ShareUpdateExclusive lock—non-blocking!)',
              'Run `ALTER TABLE t ALTER COLUMN col SET NOT NULL` directly during peak traffic',
              'Drop and recreate the table',
              'Stop all read replicas first',
            ],
            correctIndex: 0,
            explanation: 'A `NOT VALID` check constraint validates new writes immediately without scanning old rows; `VALIDATE CONSTRAINT` scans without blocking reads or writes!',
          },
        ],
      },
      recallCards: [
        {
          id: 'rc-sql-6a',
          trackId: 'sql',
          worldId: 'sql-scale-partitioning',
          question: 'Why does Keyset (Cursor) Pagination outperform `OFFSET` at deep pages?',
          answer: 'Keyset uses an indexed comparison `(ts, id) < ($ts, $id)` in O(log N), while `OFFSET N` scans and discards N rows every request.',
          memoryHook: 'Seek with a cursor, never count past a million discarded rows.',
        },
      ],
      codex: [
        {
          heading: 'Scaling PostgreSQL in Production',
          summary: 'Pooling, partitioning, cursor pagination & zero-downtime DDL.',
          bullets: [
            'Use PgBouncer Transaction Pooling for high-concurrency / serverless clients.',
            'Prefer Keyset pagination `(created_at, id) < ($1, $2)` over deep `OFFSET`.',
            'Use `CREATE INDEX CONCURRENTLY` and `NOT VALID` constraints for zero-downtime migrations.',
          ],
        },
      ],
    },
  ],
  crises: [
    {
      id: 'cr-sql-1',
      trackId: 'sql',
      severity: 'SEV-1',
      title: 'Checkout Latency Spiked to 18 Seconds!',
      symptom: 'A deploy added `CREATE INDEX idx_orders_promo ON orders(promo_code)` during peak traffic.',
      metricAlert: 'Active locks: 412 queries waiting on ShareLock',
      options: [
        'Cancel migration & recreate using `CREATE INDEX CONCURRENTLY`',
        'Restart the database immediately',
        'Increase `work_mem` to 4GB',
        'Switch to `READ UNCOMMITTED`',
      ],
      correctIndex: 0,
      resolutionNote: 'Standard `CREATE INDEX` blocks all writes on the table; `CONCURRENTLY` builds online without blocking DML.',
    },
    {
      id: 'cr-sql-2',
      trackId: 'sql',
      severity: 'SEV-1',
      title: 'PostgreSQL Disk 95% Full After Bulk Deletes',
      symptom: 'A forgotten analytics script held an `idle in transaction` session open for 14 hours.',
      metricAlert: 'Dead tuples: 68M · Autovacuum blocked',
      options: [
        'Terminate the idle-in-transaction PID and set `idle_in_transaction_session_timeout`',
        'Add 3 new indexes to speed up deletes',
        'Run `ANALYZE` only',
        'Disable WAL logging',
      ],
      correctIndex: 0,
      resolutionNote: 'Killing the stale snapshot releases the xmin horizon so Autovacuum can reclaim dead tuple space.',
    },
    {
      id: 'cr-sql-3',
      trackId: 'sql',
      severity: 'SEV-2',
      title: 'API Page 500 Times Out at 30s',
      symptom: 'Infinite scroll calls `SELECT * FROM feed ORDER BY created_at DESC LIMIT 20 OFFSET 10000`.',
      metricAlert: 'Buffers read: 145,000 per request',
      options: [
        'Switch to keyset cursor pagination `(created_at, id) < ($1, $2)` with a composite index',
        'Add `DISTINCT` to the query',
        'Double `max_connections`',
        'Use `SELECT COUNT(*)` first',
      ],
      correctIndex: 0,
      resolutionNote: 'Keyset pagination turns O(offset) table scans into instant O(log N) B-Tree seeks.',
    },
    {
      id: 'cr-sql-4',
      trackId: 'sql',
      severity: 'SEV-1',
      title: 'Connection Pool Exhausted During Flash Sale',
      symptom: '500 Lambda instances exhausted `max_connections = 300` with `FATAL: too many clients`.',
      metricAlert: 'Connections: 300/300 · CPU: 14%',
      options: [
        'Route serverless clients through PgBouncer / RDS Proxy in transaction pooling mode',
        'Run `VACUUM FULL`',
        'Drop primary keys',
        'Switch to `SERIALIZABLE` isolation',
      ],
      correctIndex: 0,
      resolutionNote: 'Transaction pooling multiplexes thousands of idle serverless connections onto a tight pool of DB backends.',
    },
    {
      id: 'cr-sql-5',
      trackId: 'sql',
      severity: 'SEV-2',
      title: 'Revenue Dashboard Suddenly Doubled!',
      symptom: 'A BI query joined `orders` to both `order_items` AND `shipments` in one SELECT.',
      metricAlert: 'Reported GMV: 2.8x Stripe actuals',
      options: [
        'Pre-aggregate `order_items` and `shipments` in separate CTEs before joining to `orders`',
        'Wrap `SUM()` in `ABS()`',
        'Add `ORDER BY order_id`',
        'Change `INNER JOIN` to `RIGHT JOIN`',
      ],
      correctIndex: 0,
      resolutionNote: 'Joining two sibling 1:N tables causes a Cartesian fan-out; CTE pre-aggregation restores exact 1:1 sums.',
    },
    {
      id: 'cr-sql-6',
      trackId: 'sql',
      severity: 'SEV-2',
      title: 'Date Filter Ignoring B-Tree Index!',
      symptom: '`WHERE EXTRACT(YEAR FROM order_date) = 2025` triggers a 40M-row Seq Scan.',
      metricAlert: 'Execution Time: 6,420ms (Seq Scan)',
      options: [
        'Rewrite as sargable range: `order_date >= "2025-01-01" AND order_date < "2026-01-01"`',
        'Add `HAVING order_date IS NOT NULL`',
        'Use `LIKE "%2025%"`',
        'Force `SET enable_seqscan = off` forever',
      ],
      correctIndex: 0,
      resolutionNote: 'Keeping the indexed column unwrapped makes the predicate sargable for B-Tree range seeks.',
    },
  ],
};
