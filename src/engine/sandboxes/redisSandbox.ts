import { SandboxExecutionResult } from '../../types/game';

type RedisValue =
  | { type: 'string'; value: string }
  | { type: 'hash'; value: Map<string, string> }
  | { type: 'list'; value: string[] }
  | { type: 'set'; value: Set<string> }
  | { type: 'zset'; value: Map<string, number> }
  | { type: 'stream'; value: { id: string; fields: Record<string, string> }[] }
  | { type: 'hll'; value: Set<string> }
  | { type: 'bitmap'; value: Set<number> };

interface RedisEntry {
  data: RedisValue;
  expiresAt: number | null;
}

function tokenizeCommand(line: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

function globToRegex(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`);
}

export class InBrowserRedisEngine {
  private store = new Map<string, RedisEntry>();
  private inMulti = false;
  private multiQueue: string[][] = [];
  private streamSeq = 1;

  constructor() {
    this.seed();
  }

  public seed() {
    this.store.clear();
    this.inMulti = false;
    this.multiQueue = [];
    this.streamSeq = 1;

    this.execSingle(['SET', 'config:cache_ttl', '300']);
    this.execSingle(['SET', 'rate:user:42', '12', 'EX', '60']);
    this.execSingle(['SET', 'session:tok_99', '{"userId":42,"role":"architect"}', 'EX', '1800']);
    this.execSingle(['HSET', 'user:42', 'name', 'Ada Chen', 'plan', 'enterprise', 'credits', '250']);
    this.execSingle(['HSET', 'user:77', 'name', 'Marcus Reed', 'plan', 'pro', 'credits', '90']);
    this.execSingle(['RPUSH', 'queue:emails', 'welcome:42', 'invoice:1001', 'digest:weekly']);
    this.execSingle(['SADD', 'tags:post:1', 'redis', 'caching', 'internals']);
    this.execSingle(['SADD', 'tags:post:2', 'redis', 'streams', 'distributed']);
    this.execSingle(['ZADD', 'leaderboard:global', '1850', 'ada', '1420', 'marcus', '2190', 'priya', '1610', 'kenji']);
    this.execSingle(['XADD', 'events:orders', '*', 'orderId', '1001', 'status', 'paid']);
    this.execSingle(['XADD', 'events:orders', '*', 'orderId', '1002', 'status', 'shipped']);
    this.execSingle(['PFADD', 'uv:2025-03-01', 'u1', 'u2', 'u3', 'u4', 'u2']);
  }

  private getEntry(key: string): RedisEntry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  public getKeyspaceSnapshot(): { key: string; type: string; ttl: string; preview: string }[] {
    const rows: { key: string; type: string; ttl: string; preview: string }[] = [];
    for (const key of Array.from(this.store.keys()).sort()) {
      const entry = this.getEntry(key);
      if (!entry) continue;
      const ttlSec =
        entry.expiresAt === null
          ? '∞'
          : `${Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000))}s`;
      let preview = '';
      switch (entry.data.type) {
        case 'string':
          preview = `"${entry.data.value}"`;
          break;
        case 'hash':
          preview = `{ ${Array.from(entry.data.value.entries())
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ')} }`;
          break;
        case 'list':
          preview = `[${entry.data.value.join(', ')}]`;
          break;
        case 'set':
          preview = `{${Array.from(entry.data.value).join(', ')}}`;
          break;
        case 'zset':
          preview = Array.from(entry.data.value.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([m, s]) => `${m}(${s})`)
            .join(', ');
          break;
        case 'stream':
          preview = `${entry.data.value.length} entries`;
          break;
        case 'hll':
          preview = `~${entry.data.value.size} unique`;
          break;
        case 'bitmap':
          preview = `${entry.data.value.size} bits set`;
          break;
      }
      rows.push({ key, type: entry.data.type, ttl: ttlSec, preview });
    }
    return rows;
  }

  public executeScript(script: string): SandboxExecutionResult {
    const start = performance.now();
    const lines = script
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('//'));

    if (lines.length === 0) {
      return { ok: false, error: 'Enter one or more Redis commands.', durationMs: 0 };
    }

    const outputs: string[] = [];
    for (const line of lines) {
      const tokens = tokenizeCommand(line);
      if (tokens.length === 0) continue;
      const cmd = tokens[0].toUpperCase();
      if (this.inMulti && cmd !== 'EXEC' && cmd !== 'DISCARD') {
        this.multiQueue.push(tokens);
        outputs.push(`> ${line}\nQUEUED`);
        continue;
      }
      const res = this.execSingle(tokens);
      outputs.push(`> ${line}\n${res}`);
    }

    const snapshot = this.getKeyspaceSnapshot();
    return {
      ok: true,
      textOutput: outputs.join('\n\n'),
      columns: ['Key', 'Type', 'TTL', 'Value Preview'],
      rows: snapshot.map((s) => [s.key, s.type, s.ttl, s.preview]),
      meta: {
        engine: 'In-Browser Redis 7 Engine',
        commandsRun: lines.length,
        activeKeys: snapshot.length,
      },
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }

  private execSingle(tokens: string[]): string {
    const cmd = tokens[0].toUpperCase();
    const args = tokens.slice(1);

    switch (cmd) {
      case 'PING':
        return args[0] ? `"${args[0]}"` : 'PONG';

      case 'FLUSHALL':
      case 'FLUSHDB':
        this.store.clear();
        return 'OK';

      case 'SET': {
        const [key, val, ...rest] = args;
        if (!key || val === undefined) return '(error) ERR wrong number of arguments for SET';
        let exSec: number | null = null;
        let nx = false;
        let xx = false;
        for (let i = 0; i < rest.length; i++) {
          const flag = rest[i].toUpperCase();
          if (flag === 'EX' && rest[i + 1]) {
            exSec = Number(rest[++i]);
          } else if (flag === 'PX' && rest[i + 1]) {
            exSec = Number(rest[++i]) / 1000;
          } else if (flag === 'NX') {
            nx = true;
          } else if (flag === 'XX') {
            xx = true;
          }
        }
        const exists = Boolean(this.getEntry(key));
        if (nx && exists) return '(nil)';
        if (xx && !exists) return '(nil)';
        this.store.set(key, {
          data: { type: 'string', value: val },
          expiresAt: exSec !== null ? Date.now() + exSec * 1000 : null,
        });
        return 'OK';
      }

      case 'GET': {
        const entry = this.getEntry(args[0]);
        if (!entry) return '(nil)';
        if (entry.data.type !== 'string') return '(error) WRONGTYPE Operation against a key holding the wrong kind of value';
        return `"${entry.data.value}"`;
      }

      case 'MSET': {
        if (args.length < 2 || args.length % 2 !== 0) return '(error) ERR wrong number of arguments for MSET';
        for (let i = 0; i < args.length; i += 2) {
          this.store.set(args[i], { data: { type: 'string', value: args[i + 1] }, expiresAt: null });
        }
        return 'OK';
      }

      case 'MGET': {
        return args
          .map((k, idx) => {
            const e = this.getEntry(k);
            return `${idx + 1}) ${e && e.data.type === 'string' ? `"${e.data.value}"` : '(nil)'}`;
          })
          .join('\n');
      }

      case 'INCR':
      case 'DECR':
      case 'INCRBY': {
        const key = args[0];
        const delta = cmd === 'INCR' ? 1 : cmd === 'DECR' ? -1 : Number(args[1] || 0);
        const entry = this.getEntry(key);
        const curr = entry && entry.data.type === 'string' ? Number(entry.data.value) : 0;
        if (Number.isNaN(curr)) return '(error) ERR value is not an integer';
        const next = curr + delta;
        this.store.set(key, {
          data: { type: 'string', value: String(next) },
          expiresAt: entry ? entry.expiresAt : null,
        });
        return `(integer) ${next}`;
      }

      case 'DEL': {
        let count = 0;
        for (const k of args) {
          if (this.store.delete(k)) count++;
        }
        return `(integer) ${count}`;
      }

      case 'EXISTS': {
        const count = args.filter((k) => Boolean(this.getEntry(k))).length;
        return `(integer) ${count}`;
      }

      case 'EXPIRE': {
        const [key, secStr] = args;
        const entry = this.getEntry(key);
        if (!entry) return '(integer) 0';
        entry.expiresAt = Date.now() + Number(secStr) * 1000;
        return '(integer) 1';
      }

      case 'TTL': {
        const entry = this.getEntry(args[0]);
        if (!entry) return '(integer) -2';
        if (entry.expiresAt === null) return '(integer) -1';
        return `(integer) ${Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000))}`;
      }

      case 'TYPE': {
        const entry = this.getEntry(args[0]);
        return entry ? entry.data.type : 'none';
      }

      case 'KEYS': {
        const regex = globToRegex(args[0] || '*');
        const matched = Array.from(this.store.keys())
          .filter((k) => Boolean(this.getEntry(k)) && regex.test(k))
          .sort();
        return matched.length ? matched.map((k, i) => `${i + 1}) "${k}"`).join('\n') : '(empty array)';
      }

      case 'HSET': {
        const [key, ...pairs] = args;
        if (!key || pairs.length < 2 || pairs.length % 2 !== 0) return '(error) ERR wrong number of arguments for HSET';
        const existing = this.getEntry(key);
        const map = existing && existing.data.type === 'hash' ? existing.data.value : new Map<string, string>();
        let added = 0;
        for (let i = 0; i < pairs.length; i += 2) {
          if (!map.has(pairs[i])) added++;
          map.set(pairs[i], pairs[i + 1]);
        }
        this.store.set(key, { data: { type: 'hash', value: map }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${added}`;
      }

      case 'HGET': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'hash') return '(nil)';
        const v = entry.data.value.get(args[1]);
        return v !== undefined ? `"${v}"` : '(nil)';
      }

      case 'HGETALL': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'hash') return '(empty array)';
        const out: string[] = [];
        let i = 1;
        for (const [k, v] of entry.data.value.entries()) {
          out.push(`${i++}) "${k}"`);
          out.push(`${i++}) "${v}"`);
        }
        return out.join('\n');
      }

      case 'HINCRBY': {
        const [key, field, deltaStr] = args;
        const existing = this.getEntry(key);
        const map = existing && existing.data.type === 'hash' ? existing.data.value : new Map<string, string>();
        const next = Number(map.get(field) || 0) + Number(deltaStr || 0);
        map.set(field, String(next));
        this.store.set(key, { data: { type: 'hash', value: map }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${next}`;
      }

      case 'LPUSH':
      case 'RPUSH': {
        const [key, ...vals] = args;
        const existing = this.getEntry(key);
        const list = existing && existing.data.type === 'list' ? existing.data.value : [];
        if (cmd === 'LPUSH') {
          vals.forEach((v) => list.unshift(v));
        } else {
          vals.forEach((v) => list.push(v));
        }
        this.store.set(key, { data: { type: 'list', value: list }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${list.length}`;
      }

      case 'LPOP':
      case 'RPOP': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'list' || entry.data.value.length === 0) return '(nil)';
        const popped = cmd === 'LPOP' ? entry.data.value.shift() : entry.data.value.pop();
        return `"${popped}"`;
      }

      case 'LRANGE': {
        const [key, startStr, stopStr] = args;
        const entry = this.getEntry(key);
        if (!entry || entry.data.type !== 'list') return '(empty array)';
        const arr = entry.data.value;
        const startIdx = Number(startStr) < 0 ? Math.max(0, arr.length + Number(startStr)) : Number(startStr);
        const stopIdx = Number(stopStr) < 0 ? arr.length + Number(stopStr) : Number(stopStr);
        const sliced = arr.slice(startIdx, stopIdx + 1);
        return sliced.length ? sliced.map((v, i) => `${i + 1}) "${v}"`).join('\n') : '(empty array)';
      }

      case 'SADD': {
        const [key, ...members] = args;
        const existing = this.getEntry(key);
        const set = existing && existing.data.type === 'set' ? existing.data.value : new Set<string>();
        let added = 0;
        members.forEach((m) => {
          if (!set.has(m)) {
            set.add(m);
            added++;
          }
        });
        this.store.set(key, { data: { type: 'set', value: set }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${added}`;
      }

      case 'SMEMBERS': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'set') return '(empty array)';
        return Array.from(entry.data.value)
          .sort()
          .map((m, i) => `${i + 1}) "${m}"`)
          .join('\n');
      }

      case 'SINTER': {
        const sets = args.map((k) => {
          const e = this.getEntry(k);
          return e && e.data.type === 'set' ? e.data.value : new Set<string>();
        });
        if (sets.length === 0) return '(empty array)';
        const common = Array.from(sets[0]).filter((m) => sets.every((s) => s.has(m))).sort();
        return common.length ? common.map((m, i) => `${i + 1}) "${m}"`).join('\n') : '(empty array)';
      }

      case 'SUNION': {
        const merged = new Set<string>();
        args.forEach((k) => {
          const e = this.getEntry(k);
          if (e && e.data.type === 'set') e.data.value.forEach((m) => merged.add(m));
        });
        const sorted = Array.from(merged).sort();
        return sorted.length ? sorted.map((m, i) => `${i + 1}) "${m}"`).join('\n') : '(empty array)';
      }

      case 'ZADD': {
        const [key, ...pairs] = args;
        if (!key || pairs.length < 2 || pairs.length % 2 !== 0) return '(error) ERR wrong number of arguments for ZADD';
        const existing = this.getEntry(key);
        const zset = existing && existing.data.type === 'zset' ? existing.data.value : new Map<string, number>();
        let added = 0;
        for (let i = 0; i < pairs.length; i += 2) {
          const score = Number(pairs[i]);
          const member = pairs[i + 1];
          if (!zset.has(member)) added++;
          zset.set(member, score);
        }
        this.store.set(key, { data: { type: 'zset', value: zset }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${added}`;
      }

      case 'ZINCRBY': {
        const [key, incStr, member] = args;
        const existing = this.getEntry(key);
        const zset = existing && existing.data.type === 'zset' ? existing.data.value : new Map<string, number>();
        const next = (zset.get(member) || 0) + Number(incStr);
        zset.set(member, next);
        this.store.set(key, { data: { type: 'zset', value: zset }, expiresAt: existing?.expiresAt ?? null });
        return `"${next}"`;
      }

      case 'ZSCORE': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'zset') return '(nil)';
        const score = entry.data.value.get(args[1]);
        return score !== undefined ? `"${score}"` : '(nil)';
      }

      case 'ZRANGE':
      case 'ZREVRANGE': {
        const [key, startStr, stopStr, maybeWithScores] = args;
        const entry = this.getEntry(key);
        if (!entry || entry.data.type !== 'zset') return '(empty array)';
        const withScores =
          maybeWithScores?.toUpperCase() === 'WITHSCORES' ||
          args.some((a) => a.toUpperCase() === 'WITHSCORES');
        const rev = cmd === 'ZREVRANGE' || args.some((a) => a.toUpperCase() === 'REV');
        const sorted = Array.from(entry.data.value.entries()).sort((a, b) =>
          rev ? b[1] - a[1] : a[1] - b[1]
        );
        const startIdx = Number(startStr) < 0 ? Math.max(0, sorted.length + Number(startStr)) : Number(startStr);
        const stopIdx = Number(stopStr) < 0 ? sorted.length + Number(stopStr) : Number(stopStr);
        const sliced = sorted.slice(startIdx, stopIdx + 1);
        const out: string[] = [];
        let idx = 1;
        for (const [m, s] of sliced) {
          out.push(`${idx++}) "${m}"`);
          if (withScores) out.push(`${idx++}) "${s}"`);
        }
        return out.length ? out.join('\n') : '(empty array)';
      }

      case 'XADD': {
        const [key, idArg, ...pairs] = args;
        const existing = this.getEntry(key);
        const stream = existing && existing.data.type === 'stream' ? existing.data.value : [];
        const id = idArg === '*' ? `${Date.now()}-${this.streamSeq++}` : idArg;
        const fields: Record<string, string> = {};
        for (let i = 0; i < pairs.length; i += 2) {
          fields[pairs[i]] = pairs[i + 1] ?? '';
        }
        stream.push({ id, fields });
        this.store.set(key, { data: { type: 'stream', value: stream }, expiresAt: existing?.expiresAt ?? null });
        return `"${id}"`;
      }

      case 'XRANGE': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'stream') return '(empty array)';
        return entry.data.value
          .map((item, i) => `${i + 1}) ${item.id} -> ${JSON.stringify(item.fields)}`)
          .join('\n');
      }

      case 'XLEN': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'stream') return '(integer) 0';
        return `(integer) ${entry.data.value.length}`;
      }

      case 'PFADD': {
        const [key, ...els] = args;
        const existing = this.getEntry(key);
        const hll = existing && existing.data.type === 'hll' ? existing.data.value : new Set<string>();
        let changed = 0;
        els.forEach((e) => {
          if (!hll.has(e)) {
            hll.add(e);
            changed = 1;
          }
        });
        this.store.set(key, { data: { type: 'hll', value: hll }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${changed}`;
      }

      case 'PFCOUNT': {
        const union = new Set<string>();
        args.forEach((k) => {
          const e = this.getEntry(k);
          if (e && e.data.type === 'hll') e.data.value.forEach((v) => union.add(v));
        });
        return `(integer) ${union.size}`;
      }

      case 'SETBIT': {
        const [key, offsetStr, bitStr] = args;
        const existing = this.getEntry(key);
        const bits = existing && existing.data.type === 'bitmap' ? existing.data.value : new Set<number>();
        const offset = Number(offsetStr);
        const prev = bits.has(offset) ? 1 : 0;
        if (bitStr === '1') bits.add(offset);
        else bits.delete(offset);
        this.store.set(key, { data: { type: 'bitmap', value: bits }, expiresAt: existing?.expiresAt ?? null });
        return `(integer) ${prev}`;
      }

      case 'BITCOUNT': {
        const entry = this.getEntry(args[0]);
        if (!entry || entry.data.type !== 'bitmap') return '(integer) 0';
        return `(integer) ${entry.data.value.size}`;
      }

      case 'MULTI':
        this.inMulti = true;
        this.multiQueue = [];
        return 'OK';

      case 'DISCARD':
        this.inMulti = false;
        this.multiQueue = [];
        return 'OK';

      case 'EXEC': {
        if (!this.inMulti) return '(error) ERR EXEC without MULTI';
        this.inMulti = false;
        const queue = [...this.multiQueue];
        this.multiQueue = [];
        return queue.map((q, i) => `${i + 1}) ${this.execSingle(q)}`).join('\n');
      }

      case 'INFO':
        return [
          '# Server',
          'redis_version:7.4.0-browser-sim',
          '# Keyspace',
          `db0:keys=${this.getKeyspaceSnapshot().length}`,
          '# Memory',
          'maxmemory_policy:allkeys-lru',
        ].join('\n');

      default:
        return `(error) ERR unknown command '${cmd}'. Try: SET, GET, INCR, EXPIRE, TTL, HSET, HGETALL, LPUSH, LRANGE, SADD, SINTER, ZADD, ZREVRANGE, XADD, XRANGE, PFADD, PFCOUNT, MULTI, EXEC, KEYS, INFO.`;
    }
  }
}

export const redisSandbox = new InBrowserRedisEngine();
