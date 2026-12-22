import initSqlJs, { SqlDatabase, SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { SandboxExecutionResult } from '../../types/game';

const SEED_SQL = `
CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  budget INTEGER NOT NULL
);

CREATE TABLE employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  manager_id INTEGER REFERENCES employees(id),
  role TEXT NOT NULL,
  salary INTEGER NOT NULL,
  hired_year INTEGER NOT NULL
);

CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  tier TEXT NOT NULL,
  country TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE products (
  id INTEGER PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price REAL NOT NULL,
  stock INTEGER NOT NULL
);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id),
  order_date TEXT NOT NULL,
  status TEXT NOT NULL,
  total_amount REAL NOT NULL
);

CREATE TABLE order_items (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL REFERENCES products(id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

CREATE INDEX idx_orders_customer_date ON orders(customer_id, order_date);
CREATE INDEX idx_employees_dept_salary ON employees(department_id, salary);

INSERT INTO departments VALUES
  (1, 'Platform', 1200000),
  (2, 'Data', 980000),
  (3, 'Payments', 1450000),
  (4, 'Security', 820000);

INSERT INTO employees VALUES
  (1, 'Ada Chen', 1, NULL, 'VP Engineering', 245000, 2019),
  (2, 'Marcus Reed', 1, 1, 'Staff Engineer', 198000, 2020),
  (3, 'Priya Nair', 2, 1, 'Principal Data Eng', 210000, 2020),
  (4, 'Devon Brooks', 2, 3, 'Senior Data Eng', 172000, 2021),
  (5, 'Elena Rostova', 3, 1, 'Staff Payments Eng', 205000, 2021),
  (6, 'Kenji Sato', 3, 5, 'Senior Backend Eng', 168000, 2022),
  (7, 'Sofia Alvarez', 3, 5, 'Backend Eng', 142000, 2023),
  (8, 'Liam OConnor', 4, 1, 'Security Architect', 192000, 2021),
  (9, 'Maya Lin', 2, 3, 'Analytics Engineer', 155000, 2023),
  (10, 'Noah Patel', 1, 2, 'SRE', 164000, 2022);

INSERT INTO customers VALUES
  (101, 'Acme Cloud', 'Enterprise', 'US', '2024-01-12'),
  (102, 'Nordic Pay', 'Enterprise', 'SE', '2024-02-03'),
  (103, 'Kestrel Labs', 'Growth', 'UK', '2024-03-19'),
  (104, 'Solstice AI', 'Growth', 'US', '2024-04-28'),
  (105, 'Taro Retail', 'Starter', 'JP', '2024-06-11'),
  (106, 'Vertex Bio', 'Enterprise', 'DE', '2024-07-02');

INSERT INTO products VALUES
  (1, 'DB-NVME', 'NVMe Storage Node', 'Hardware', 1200.00, 25),
  (2, 'DB-REPL', 'Read Replica License', 'Software', 450.00, 200),
  (3, 'DB-BACK', 'PITR Backup Vault', 'Software', 180.00, 500),
  (4, 'DB-MON', 'Query Telemetry Pack', 'Observability', 290.00, 140),
  (5, 'DB-SHARD', 'Auto-Sharding Proxy', 'Infrastructure', 850.00, 60);

INSERT INTO orders VALUES
  (1001, 101, '2025-01-05', 'completed', 2850.00),
  (1002, 102, '2025-01-14', 'completed', 1650.00),
  (1003, 101, '2025-02-02', 'completed', 1300.00),
  (1004, 103, '2025-02-11', 'completed', 740.00),
  (1005, 104, '2025-02-19', 'pending', 850.00),
  (1006, 102, '2025-03-01', 'completed', 2400.00),
  (1007, 105, '2025-03-08', 'cancelled', 180.00),
  (1008, 101, '2025-03-17', 'completed', 3250.00),
  (1009, 106, '2025-03-22', 'completed', 1940.00),
  (1010, 103, '2025-04-03', 'completed', 1140.00);

INSERT INTO order_items VALUES
  (1, 1001, 1, 2, 1200.00),
  (2, 1001, 2, 1, 450.00),
  (3, 1002, 1, 1, 1200.00),
  (4, 1002, 2, 1, 450.00),
  (5, 1003, 5, 1, 850.00),
  (6, 1003, 2, 1, 450.00),
  (7, 1004, 2, 1, 450.00),
  (8, 1004, 4, 1, 290.00),
  (9, 1005, 5, 1, 850.00),
  (10, 1006, 1, 2, 1200.00),
  (11, 1007, 3, 1, 180.00),
  (12, 1008, 1, 2, 1200.00),
  (13, 1008, 5, 1, 850.00),
  (14, 1009, 1, 1, 1200.00),
  (15, 1009, 4, 2, 290.00),
  (16, 1009, 3, 1, 180.00),
  (17, 1010, 5, 1, 850.00),
  (18, 1010, 4, 1, 290.00);
`;

export const SQL_SCHEMA_SUMMARY = [
  'departments(id, name, budget)',
  'employees(id, name, department_id, manager_id, role, salary, hired_year)',
  'customers(id, name, tier, country, created_at)',
  'products(id, sku, name, category, price, stock)',
  'orders(id, customer_id, order_date, status, total_amount)',
  'order_items(id, order_id, product_id, quantity, unit_price)',
];

let sqlModulePromise: Promise<SqlJsStatic> | null = null;
let cachedDb: SqlDatabase | null = null;

async function getSqlStatic(): Promise<SqlJsStatic> {
  if (!sqlModulePromise) {
    const isBrowser = typeof window !== 'undefined';
    sqlModulePromise = initSqlJs({
      locateFile: (file: string) => {
        if (!isBrowser) {
          return `node_modules/sql.js/dist/${file}`;
        }
        return sqlWasmUrl;
      },
    });
  }
  return sqlModulePromise;
}

export async function resetSqlSandbox(): Promise<void> {
  if (cachedDb) {
    cachedDb.close();
    cachedDb = null;
  }
  const SQL = await getSqlStatic();
  cachedDb = new SQL.Database();
  cachedDb.run(SEED_SQL);
}

async function ensureDb(): Promise<SqlDatabase> {
  if (!cachedDb) {
    await resetSqlSandbox();
  }
  return cachedDb!;
}

export async function runSqlQuery(rawQuery: string): Promise<SandboxExecutionResult> {
  const start = performance.now();
  const query = rawQuery.trim();
  if (!query) {
    return {
      ok: false,
      error: 'Enter a SQL query to execute.',
      durationMs: 0,
    };
  }

  try {
    const db = await ensureDb();
    const results = db.exec(query);
    const durationMs = Number((performance.now() - start).toFixed(2));

    // Automatically inspect query plan for single-statement SELECT / WITH queries
    let planLines: string[] | undefined;
    const stripped = query.replace(/--.*$/gm, '').trim().replace(/;\s*$/, '');
    if (/^(SELECT|WITH)\b/i.test(stripped) && !stripped.includes(';')) {
      try {
        const planRes = db.exec(`EXPLAIN QUERY PLAN ${stripped}`);
        if (planRes[0]) {
          planLines = planRes[0].values.map((row) => String(row[row.length - 1]));
        }
      } catch {
        // ignore explain errors on multi-statement scripts
      }
    }

    if (results.length === 0) {
      return {
        ok: true,
        textOutput: 'Statement executed successfully (0 rows returned).',
        planLines,
        meta: { engine: 'SQLite WASM (sql.js)', statements: 1 },
        durationMs,
      };
    }

    const last = results[results.length - 1];
    const rows = last.values.map((r) =>
      r.map((cell) => (cell instanceof Uint8Array ? `[BLOB ${cell.byteLength}B]` : cell))
    );

    return {
      ok: true,
      columns: last.columns,
      rows,
      planLines,
      meta: {
        engine: 'SQLite WASM (sql.js)',
        rowCount: rows.length,
      },
      durationMs,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }
}
