import { SandboxExecutionResult } from '../../types/game';

export interface SingleTableItem {
  PK: string;
  SK: string;
  EntityType: string;
  GSI1PK?: string;
  GSI1SK?: string;
  attributes: Record<string, string | number | boolean>;
}

function createSeedTable(): SingleTableItem[] {
  return [
    { PK: 'ORG#acme', SK: 'META', EntityType: 'Organization', attributes: { name: 'Acme Cloud', plan: 'enterprise', region: 'us-east-1' } },
    { PK: 'ORG#acme', SK: 'USER#u1', EntityType: 'User', GSI1PK: 'ROLE#admin', GSI1SK: 'ORG#acme', attributes: { name: 'Ada Chen', email: 'ada@acme.io' } },
    { PK: 'ORG#acme', SK: 'USER#u2', EntityType: 'User', GSI1PK: 'ROLE#sre', GSI1SK: 'ORG#acme', attributes: { name: 'Noah Patel', email: 'noah@acme.io' } },
    { PK: 'ORG#acme', SK: 'ORDER#2025-01-05#1001', EntityType: 'Order', GSI1PK: 'STATUS#paid', GSI1SK: '2025-01-05', attributes: { total: 2850, status: 'paid' } },
    { PK: 'ORG#acme', SK: 'ORDER#2025-02-02#1003', EntityType: 'Order', GSI1PK: 'STATUS#paid', GSI1SK: '2025-02-02', attributes: { total: 1300, status: 'paid' } },
    { PK: 'ORG#acme', SK: 'ORDER#2025-03-17#1008', EntityType: 'Order', GSI1PK: 'STATUS#paid', GSI1SK: '2025-03-17', attributes: { total: 3250, status: 'paid' } },
    { PK: 'ORG#nordic', SK: 'META', EntityType: 'Organization', attributes: { name: 'Nordic Pay', plan: 'enterprise', region: 'eu-north-1' } },
    { PK: 'ORG#nordic', SK: 'ORDER#2025-01-14#1002', EntityType: 'Order', GSI1PK: 'STATUS#paid', GSI1SK: '2025-01-14', attributes: { total: 1650, status: 'paid' } },
    { PK: 'ORG#nordic', SK: 'ORDER#2025-03-01#1006', EntityType: 'Order', GSI1PK: 'STATUS#pending', GSI1SK: '2025-03-01', attributes: { total: 2400, status: 'pending' } },
    { PK: 'SENSOR#s99', SK: 'TS#2025-03-01T00:00Z', EntityType: 'Telemetry', attributes: { tempC: 41.2, cpuPct: 68 } },
    { PK: 'SENSOR#s99', SK: 'TS#2025-03-01T00:05Z', EntityType: 'Telemetry', attributes: { tempC: 43.8, cpuPct: 79 } },
  ];
}

function hashPartitionToken(pk: string): { token: number; shard: string } {
  let h = 2166136261;
  for (let i = 0; i < pk.length; i++) {
    h ^= pk.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const token = (h >>> 0) % 1024;
  const shardIdx = Math.floor(token / 256) + 1;
  return { token, shard: `Node-${shardIdx} (Tokens ${(shardIdx - 1) * 256}..${shardIdx * 256 - 1})` };
}

export class InBrowserNoSqlEngine {
  private items: SingleTableItem[] = createSeedTable();

  public reset() {
    this.items = createSeedTable();
  }

  public execute(rawQuery: string): SandboxExecutionResult {
    const start = performance.now();
    const q = rawQuery.trim();
    if (!q) {
      return { ok: false, error: 'Enter a DynamoDB/CQL query (e.g. QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#").', durationMs: 0 };
    }

    // 1. PUT_ITEM { ... }
    if (/^PUT_ITEM\b/i.test(q)) {
      try {
        const jsonPart = q.replace(/^PUT_ITEM\s+/i, '');
        const item = new Function(`return (${jsonPart})`)() as SingleTableItem;
        if (!item.PK || !item.SK) {
          return { ok: false, error: 'PUT_ITEM requires both PK and SK fields.', durationMs: 0 };
        }
        const idx = this.items.findIndex((i) => i.PK === item.PK && i.SK === item.SK);
        const normalized: SingleTableItem = {
          PK: item.PK,
          SK: item.SK,
          EntityType: item.EntityType || 'Custom',
          GSI1PK: item.GSI1PK,
          GSI1SK: item.GSI1SK,
          attributes: item.attributes || {},
        };
        if (idx >= 0) this.items[idx] = normalized;
        else this.items.push(normalized);
        const route = hashPartitionToken(item.PK);
        return {
          ok: true,
          textOutput: `Write committed to LSM Memtable + CommitLog (WAL) on ${route.shard}.`,
          planLines: [
            `HASH(PK="${item.PK}") -> Token #${route.token} -> ${route.shard}`,
            `Replication: QUORUM (2/3 replicas ACKed) · Consumed: 1.0 WCU`,
          ],
          meta: { engine: 'DynamoDB / Cassandra Engine', wcu: 1, token: route.token },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      } catch (err) {
        return { ok: false, error: `Invalid PUT_ITEM JSON: ${String(err)}`, durationMs: 0 };
      }
    }

    // 2. GET_ITEM PK="..." SK="..."
    if (/^GET_ITEM\b/i.test(q)) {
      const pkMatch = q.match(/PK\s*=\s*["']([^"']+)["']/i);
      const skMatch = q.match(/SK\s*=\s*["']([^"']+)["']/i);
      if (!pkMatch || !skMatch) {
        return { ok: false, error: 'Syntax: GET_ITEM PK="ORG#acme" SK="META"', durationMs: 0 };
      }
      const pk = pkMatch[1];
      const sk = skMatch[1];
      const found = this.items.filter((i) => i.PK === pk && i.SK === sk);
      const route = hashPartitionToken(pk);
      return {
        ok: true,
        columns: ['PK', 'SK', 'EntityType', 'Attributes'],
        rows: found.map((i) => [i.PK, i.SK, i.EntityType, JSON.stringify(i.attributes)]),
        planLines: [
          `O(1) Point Lookup: HASH("${pk}") -> Token #${route.token} -> ${route.shard}`,
          `Consumed Capacity: 0.5 RCU (Eventual) / 1.0 RCU (Strongly Consistent)`,
        ],
        meta: { engine: 'DynamoDB / Cassandra Engine', operation: 'GetItem', rcu: 0.5 },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    // 3. QUERY [INDEX=GSI1] PK="..." [SK BEGINS_WITH "..."]
    if (/^(QUERY|SELECT)\b/i.test(q)) {
      const useGsi = /INDEX\s*=\s*GSI1|GSI1PK\s*=/i.test(q);
      const pkMatch = q.match(/(?:GSI1PK|PK)\s*=\s*["']([^"']+)["']/i);
      if (!pkMatch) {
        return {
          ok: false,
          error: 'QUERY requires a partition key predicate: QUERY PK="ORG#acme" [SK BEGINS_WITH "ORDER#"]',
          durationMs: 0,
        };
      }
      const pkVal = pkMatch[1];
      const skPrefixMatch = q.match(/(?:GSI1SK|SK)\s+BEGINS_WITH\s+["']([^"']+)["']/i);
      const skEqMatch = q.match(/(?:GSI1SK|SK)\s*=\s*["']([^"']+)["']/i);

      const matched = this.items.filter((item) => {
        const itemPk = useGsi ? item.GSI1PK : item.PK;
        const itemSk = useGsi ? item.GSI1SK || '' : item.SK;
        if (itemPk !== pkVal) return false;
        if (skPrefixMatch && !itemSk.startsWith(skPrefixMatch[1])) return false;
        if (skEqMatch && itemSk !== skEqMatch[1]) return false;
        return true;
      });

      const route = hashPartitionToken(pkVal);
      return {
        ok: true,
        columns: useGsi ? ['GSI1PK', 'GSI1SK', 'PK', 'EntityType', 'Attributes'] : ['PK', 'SK', 'EntityType', 'Attributes'],
        rows: matched.map((i) =>
          useGsi
            ? [i.GSI1PK || '', i.GSI1SK || '', i.PK, i.EntityType, JSON.stringify(i.attributes)]
            : [i.PK, i.SK, i.EntityType, JSON.stringify(i.attributes)]
        ),
        planLines: [
          `${useGsi ? 'GSI1 Index Query' : 'Primary Partition Query'}: HASH("${pkVal}") -> Token #${route.token} -> ${route.shard}`,
          skPrefixMatch
            ? `B-Tree/SSTable Range Slice: SK BEGINS_WITH "${skPrefixMatch[1]}" -> ${matched.length} items read`
            : `Full Partition Slice -> ${matched.length} items read (1 partition touched, 0 scatter-gather)`,
          `Consumed Capacity: ${Math.max(0.5, Number((matched.length * 0.5).toFixed(1)))} RCU`,
        ],
        meta: {
          engine: 'DynamoDB / Cassandra Engine',
          partitionNode: route.shard.split(' ')[0],
          itemsReturned: matched.length,
        },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    // 4. SCAN [FILTER EntityType="..."]
    if (/^SCAN\b/i.test(q)) {
      const typeMatch = q.match(/EntityType\s*=\s*["']([^"']+)["']/i);
      const matched = typeMatch
        ? this.items.filter((i) => i.EntityType.toLowerCase() === typeMatch[1].toLowerCase())
        : this.items;
      return {
        ok: true,
        columns: ['PK', 'SK', 'EntityType', 'Attributes'],
        rows: matched.map((i) => [i.PK, i.SK, i.EntityType, JSON.stringify(i.attributes)]),
        planLines: [
          `WARNING: FULL TABLE SCAN touched ALL 4 Shards (${this.items.length} items read before FilterExpression!)`,
          `Consumed Capacity: ${(this.items.length * 1.0).toFixed(1)} RCU — avoid SCAN on hot production tables; use PK + GSI instead.`,
        ],
        meta: {
          engine: 'DynamoDB / Cassandra Engine',
          warning: 'FULL_SCAN',
          itemsScanned: this.items.length,
          itemsReturned: matched.length,
        },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    return {
      ok: false,
      error: 'Supported commands: QUERY PK="ORG#acme" SK BEGINS_WITH "ORDER#", QUERY INDEX=GSI1 GSI1PK="STATUS#paid", GET_ITEM PK="..." SK="...", PUT_ITEM {...}, SCAN',
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }
}

export const nosqlSandbox = new InBrowserNoSqlEngine();
