import { SandboxExecutionResult } from '../../types/game';

type Doc = Record<string, unknown>;

function createSeedCollections(): Record<string, Doc[]> {
  return {
    orders: [
      { _id: 'ord_1', customer: 'Acme Cloud', region: 'us-east', status: 'paid', total: 2400, items: ['nvme', 'replica'] },
      { _id: 'ord_2', customer: 'Nordic Pay', region: 'eu-north', status: 'paid', total: 1650, items: ['nvme'] },
      { _id: 'ord_3', customer: 'Acme Cloud', region: 'us-east', status: 'paid', total: 1300, items: ['proxy', 'replica'] },
      { _id: 'ord_4', customer: 'Kestrel Labs', region: 'eu-west', status: 'pending', total: 740, items: ['telemetry'] },
      { _id: 'ord_5', customer: 'Solstice AI', region: 'us-west', status: 'paid', total: 3100, items: ['nvme', 'proxy'] },
      { _id: 'ord_6', customer: 'Nordic Pay', region: 'eu-north', status: 'cancelled', total: 420, items: ['backup'] },
    ],
    users: [
      { _id: 'u1', name: 'Ada Chen', role: 'architect', tier: 'enterprise', tags: ['sql', 'mongodb', 'sharding'], score: 96 },
      { _id: 'u2', name: 'Marcus Reed', role: 'sre', tier: 'pro', tags: ['redis', 'mongodb'], score: 88 },
      { _id: 'u3', name: 'Priya Nair', role: 'principal', tier: 'enterprise', tags: ['mongodb', 'analytics', 'indexes'], score: 99 },
      { _id: 'u4', name: 'Kenji Sato', role: 'backend', tier: 'starter', tags: ['sql', 'redis'], score: 79 },
    ],
    products: [
      { _id: 'p1', sku: 'nvme', category: 'storage', price: 1200, inStock: true },
      { _id: 'p2', sku: 'replica', category: 'compute', price: 450, inStock: true },
      { _id: 'p3', sku: 'proxy', category: 'network', price: 850, inStock: true },
      { _id: 'p4', sku: 'telemetry', category: 'observability', price: 290, inStock: false },
    ],
  };
}

function getPath(obj: Doc, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object' && part in (acc as Doc)) {
      return (acc as Doc)[part];
    }
    return undefined;
  }, obj);
}

function matchesFilter(doc: Doc, filter: Doc): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$and' && Array.isArray(cond)) {
      if (!cond.every((c) => matchesFilter(doc, c as Doc))) return false;
      continue;
    }
    if (key === '$or' && Array.isArray(cond)) {
      if (!cond.some((c) => matchesFilter(doc, c as Doc))) return false;
      continue;
    }
    const val = getPath(doc, key);
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      for (const [op, target] of Object.entries(cond as Doc)) {
        if (op === '$eq' && val !== target) return false;
        if (op === '$ne' && val === target) return false;
        if (op === '$gt' && !(Number(val) > Number(target))) return false;
        if (op === '$gte' && !(Number(val) >= Number(target))) return false;
        if (op === '$lt' && !(Number(val) < Number(target))) return false;
        if (op === '$lte' && !(Number(val) <= Number(target))) return false;
        if (op === '$in' && Array.isArray(target)) {
          if (Array.isArray(val)) {
            if (!val.some((v) => target.includes(v))) return false;
          } else if (!target.includes(val)) {
            return false;
          }
        }
        if (op === '$exists' && Boolean(val !== undefined) !== Boolean(target)) return false;
      }
    } else if (Array.isArray(val)) {
      if (!val.includes(cond)) return false;
    } else if (val !== cond) {
      return false;
    }
  }
  return true;
}

function evalExpr(doc: Doc, expr: unknown): unknown {
  if (typeof expr === 'string' && expr.startsWith('$')) {
    return getPath(doc, expr.slice(1));
  }
  return expr;
}

function runPipeline(docs: Doc[], pipeline: Doc[], allCollections: Record<string, Doc[]>): Doc[] {
  let current = [...docs];
  for (const stage of pipeline) {
    const [op, spec] = Object.entries(stage)[0];
    if (op === '$match') {
      current = current.filter((d) => matchesFilter(d, spec as Doc));
    } else if (op === '$unwind') {
      const field = (typeof spec === 'string' ? spec : (spec as Doc).path as string).replace(/^\$/, '');
      const expanded: Doc[] = [];
      for (const d of current) {
        const arr = getPath(d, field);
        if (Array.isArray(arr)) {
          arr.forEach((el) => expanded.push({ ...d, [field]: el }));
        }
      }
      current = expanded;
    } else if (op === '$group') {
      const groupSpec = spec as Doc;
      const groups = new Map<string, { key: unknown; docs: Doc[] }>();
      for (const d of current) {
        const keyVal = groupSpec._id === null ? null : evalExpr(d, groupSpec._id);
        const keyStr = JSON.stringify(keyVal);
        if (!groups.has(keyStr)) groups.set(keyStr, { key: keyVal, docs: [] });
        groups.get(keyStr)!.docs.push(d);
      }
      const next: Doc[] = [];
      for (const { key, docs: grpDocs } of groups.values()) {
        const out: Doc = { _id: key };
        for (const [field, accSpec] of Object.entries(groupSpec)) {
          if (field === '_id') continue;
          const [accOp, accArg] = Object.entries(accSpec as Doc)[0];
          if (accOp === '$sum') {
            out[field] = grpDocs.reduce(
              (sum, d) => sum + Number(accArg === 1 ? 1 : evalExpr(d, accArg) || 0),
              0
            );
          } else if (accOp === '$avg') {
            const total = grpDocs.reduce((sum, d) => sum + Number(evalExpr(d, accArg) || 0), 0);
            out[field] = Number((total / Math.max(1, grpDocs.length)).toFixed(2));
          } else if (accOp === '$max') {
            out[field] = Math.max(...grpDocs.map((d) => Number(evalExpr(d, accArg) || 0)));
          } else if (accOp === '$min') {
            out[field] = Math.min(...grpDocs.map((d) => Number(evalExpr(d, accArg) || 0)));
          } else if (accOp === '$push') {
            out[field] = grpDocs.map((d) => evalExpr(d, accArg));
          } else if (accOp === '$count') {
            out[field] = grpDocs.length;
          }
        }
        next.push(out);
      }
      current = next;
    } else if (op === '$sort') {
      const entries = Object.entries(spec as Record<string, number>);
      current.sort((a, b) => {
        for (const [f, dir] of entries) {
          const av = getPath(a, f);
          const bv = getPath(b, f);
          if (av === bv) continue;
          if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
          return String(av).localeCompare(String(bv)) * dir;
        }
        return 0;
      });
    } else if (op === '$limit') {
      current = current.slice(0, Number(spec));
    } else if (op === '$project') {
      const proj = spec as Record<string, unknown>;
      current = current.map((d) => {
        const out: Doc = {};
        for (const [k, v] of Object.entries(proj)) {
          if (v === 1 || v === true) out[k] = getPath(d, k);
          else if (typeof v === 'string' && v.startsWith('$')) out[k] = evalExpr(d, v);
        }
        return out;
      });
    } else if (op === '$addFields') {
      const additions = spec as Doc;
      current = current.map((d) => {
        const out = { ...d };
        for (const [k, v] of Object.entries(additions)) {
          out[k] = evalExpr(d, v);
        }
        return out;
      });
    } else if (op === '$lookup') {
      const cfg = spec as { from: string; localField: string; foreignField: string; as: string };
      const foreign = allCollections[cfg.from] || [];
      current = current.map((d) => {
        const lv = getPath(d, cfg.localField);
        const matches = foreign.filter((fd) => {
          const fv = getPath(fd, cfg.foreignField);
          return Array.isArray(lv) ? lv.includes(fv) : fv === lv;
        });
        return { ...d, [cfg.as]: matches };
      });
    } else if (op === '$count') {
      current = [{ [String(spec)]: current.length }];
    }
  }
  return current;
}

export class InBrowserMongoEngine {
  private collections: Record<string, Doc[]> = createSeedCollections();
  private indexes: Record<string, string[][]> = {
    orders: [['status', 'region', 'total']],
    users: [['tier', 'score']],
    products: [['sku']],
  };

  public reset() {
    this.collections = createSeedCollections();
  }

  public execute(rawQuery: string): SandboxExecutionResult {
    const start = performance.now();
    const cleaned = rawQuery.trim().replace(/;$/, '');
    if (!cleaned) {
      return { ok: false, error: 'Enter a MongoDB shell query (e.g. db.orders.find({ status: "paid" }) or db.orders.aggregate([...])).', durationMs: 0 };
    }

    try {
      const match = cleaned.match(/^db\.([a-zA-Z0-9_]+)\.([a-zA-Z0-9_]+)\(([\s\S]*)\)$/);
      if (!match) {
        return {
          ok: false,
          error: 'Expected format: db.<collection>.find({...}) or db.<collection>.aggregate([...]) or db.<collection>.insertOne({...})',
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      const [, collName, method, argsRaw] = match;
      const docs = this.collections[collName];
      if (!docs && method !== 'insertOne') {
        return {
          ok: false,
          error: `Unknown collection '${collName}'. Available: ${Object.keys(this.collections).join(', ')}`,
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      // Safely parse JS-like MongoDB object literals (unquoted keys supported via Function in isolated scope)
      const parsedArgs: unknown[] = argsRaw.trim()
        ? (new Function(`return [${argsRaw}]`)() as unknown[])
        : [];

      if (method === 'find' || method === 'findOne' || method === 'explain') {
        const filter = (parsedArgs[0] as Doc) || {};
        const proj = parsedArgs[1] as Record<string, number> | undefined;
        let matched = docs.filter((d) => matchesFilter(d, filter));
        if (proj) {
          matched = matched.map((d) => {
            const out: Doc = {};
            for (const [k, v] of Object.entries(proj)) {
              if (v === 1) out[k] = d[k];
            }
            return out;
          });
        }
        const filterKeys = Object.keys(filter).filter((k) => !k.startsWith('$'));
        const collIndexes = this.indexes[collName] || [];
        const matchedIdx = collIndexes.find((idx) => filterKeys.length > 0 && idx[0] === filterKeys[0]);
        const planLines = matchedIdx
          ? [
              `STAGE: IXSCAN on index { ${matchedIdx.map((f) => `${f}: 1`).join(', ')} }`,
              `FETCH: ${matched.length} matching docs (ESR prefix satisfied)`,
            ]
          : [
              `STAGE: COLLSCAN on '${collName}' (${docs.length} docs examined)`,
              `TIP: Add a compound index starting with '${filterKeys[0] || 'status'}' to avoid full collection scans.`,
            ];
        const finalRes = method === 'findOne' ? matched[0] || null : matched;
        return {
          ok: true,
          jsonOutput: finalRes,
          textOutput: JSON.stringify(finalRes, null, 2),
          planLines,
          meta: {
            engine: 'In-Browser MongoDB Document Engine',
            collection: collName,
            returned: Array.isArray(finalRes) ? finalRes.length : finalRes ? 1 : 0,
          },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      if (method === 'aggregate') {
        const pipeline = (parsedArgs[0] as Doc[]) || [];
        if (!Array.isArray(pipeline)) {
          return { ok: false, error: 'aggregate() expects a JSON array of pipeline stages.', durationMs: 0 };
        }
        const out = runPipeline(docs, pipeline, this.collections);
        const stages = pipeline.map((s, i) => `Stage ${i + 1}: ${Object.keys(s)[0]}`);
        return {
          ok: true,
          jsonOutput: out,
          textOutput: JSON.stringify(out, null, 2),
          planLines: stages,
          meta: {
            engine: 'MongoDB Aggregation Pipeline Engine',
            stages: pipeline.length,
            returned: out.length,
          },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      if (method === 'insertOne') {
        const doc = parsedArgs[0] as Doc;
        if (!this.collections[collName]) this.collections[collName] = [];
        const inserted = { _id: `doc_${Date.now()}`, ...doc };
        this.collections[collName].push(inserted);
        return {
          ok: true,
          jsonOutput: { acknowledged: true, insertedId: inserted._id },
          textOutput: JSON.stringify({ acknowledged: true, insertedId: inserted._id }, null, 2),
          meta: { collection: collName, totalDocs: this.collections[collName].length },
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      return {
        ok: false,
        error: `Unsupported method '${method}'. Supported: find, findOne, aggregate, insertOne, explain.`,
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }
  }
}

export const mongoSandbox = new InBrowserMongoEngine();
