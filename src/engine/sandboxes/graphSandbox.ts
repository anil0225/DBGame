import { SandboxExecutionResult } from '../../types/game';

export interface GraphNode {
  id: string;
  label: string;
  props: Record<string, string | number | boolean>;
}

export interface GraphEdge {
  from: string;
  to: string;
  type: string;
  props: Record<string, string | number>;
}

function createSeedGraph(): { nodes: GraphNode[]; edges: GraphEdge[] } {
  return {
    nodes: [
      { id: 'u1', label: 'User', props: { name: 'Ada', role: 'architect', risk: 10 } },
      { id: 'u2', label: 'User', props: { name: 'Marcus', role: 'sre', risk: 15 } },
      { id: 'u3', label: 'User', props: { name: 'Priya', role: 'principal', risk: 5 } },
      { id: 'u4', label: 'User', props: { name: 'Viktor', role: 'trader', risk: 85 } },
      { id: 'u5', label: 'User', props: { name: 'Zara', role: 'trader', risk: 90 } },
      { id: 'd1', label: 'Device', props: { name: 'iPhone-X99', fingerprint: 'fp_shared_77' } },
      { id: 'p1', label: 'Product', props: { name: 'NVMe Node', category: 'storage' } },
      { id: 'p2', label: 'Product', props: { name: 'Shard Proxy', category: 'network' } },
      { id: 'p3', label: 'Product', props: { name: 'Vector Index', category: 'ai' } },
    ],
    edges: [
      { from: 'u1', to: 'u2', type: 'FOLLOWS', props: { since: 2022 } },
      { from: 'u2', to: 'u3', type: 'FOLLOWS', props: { since: 2023 } },
      { from: 'u1', to: 'p1', type: 'PURCHASED', props: { amount: 1200 } },
      { from: 'u2', to: 'p1', type: 'PURCHASED', props: { amount: 1200 } },
      { from: 'u2', to: 'p2', type: 'PURCHASED', props: { amount: 850 } },
      { from: 'u3', to: 'p3', type: 'PURCHASED', props: { amount: 950 } },
      { from: 'u4', to: 'd1', type: 'USES_DEVICE', props: { logins: 14 } },
      { from: 'u5', to: 'd1', type: 'USES_DEVICE', props: { logins: 9 } },
      { from: 'u4', to: 'u5', type: 'TRANSFERRED', props: { amount: 9800 } },
      { from: 'u5', to: 'u4', type: 'TRANSFERRED', props: { amount: 9750 } },
    ],
  };
}

export class InBrowserGraphEngine {
  private graph = createSeedGraph();

  public reset() {
    this.graph = createSeedGraph();
  }

  public execute(rawQuery: string): SandboxExecutionResult {
    const start = performance.now();
    const q = rawQuery.trim();
    if (!q) {
      return { ok: false, error: 'Enter a Cypher query (e.g. MATCH (u:User)-[:FOLLOWS]->(f:User) RETURN u.name, f.name).', durationMs: 0 };
    }

    const nodeMap = new Map(this.graph.nodes.map((n) => [n.id, n]));

    // 1. Shortest path query: MATCH p = shortestPath((a:User {name:"Ada"})-[:FOLLOWS*..4]->(b:User {name:"Priya"}))
    if (/shortestPath/i.test(q)) {
      const fromName = q.match(/name\s*:\s*["']([^"']+)["']/)?.[1] || 'Ada';
      const allNames = Array.from(q.matchAll(/name\s*:\s*["']([^"']+)["']/g)).map((m) => m[1]);
      const toName = allNames[1] || 'Priya';
      const relType = q.match(/\[:([A-Z_]+)/)?.[1] || 'FOLLOWS';

      const startNode = this.graph.nodes.find((n) => n.props.name === fromName);
      const endNode = this.graph.nodes.find((n) => n.props.name === toName);
      if (!startNode || !endNode) {
        return { ok: false, error: `Could not find nodes '${fromName}' or '${toName}'.`, durationMs: 0 };
      }

      // BFS using index-free adjacency
      const queue: string[][] = [[startNode.id]];
      const visited = new Set<string>([startNode.id]);
      let foundPath: string[] | null = null;
      while (queue.length > 0) {
        const path = queue.shift()!;
        const last = path[path.length - 1];
        if (last === endNode.id) {
          foundPath = path;
          break;
        }
        for (const e of this.graph.edges) {
          if (e.from === last && (!relType || e.type === relType) && !visited.has(e.to)) {
            visited.add(e.to);
            queue.push([...path, e.to]);
          }
        }
      }

      if (!foundPath) {
        return {
          ok: true,
          columns: ['Path', 'Hops'],
          rows: [],
          textOutput: `No directed path found from ${fromName} to ${toName}.`,
          durationMs: Number((performance.now() - start).toFixed(2)),
        };
      }

      const namesPath = foundPath.map((id) => String(nodeMap.get(id)?.props.name || id)).join(' -> ');
      return {
        ok: true,
        columns: ['ShortestPath', 'Hops', 'Traversal'],
        rows: [[namesPath, foundPath.length - 1, 'Index-Free Adjacency BFS O(V_local + E_local)']],
        planLines: [
          `NodeIndexSeek(User.name = "${fromName}")`,
          `Expand(All) via :${relType} pointer hops (${visited.size} local nodes touched, 0 global JOINs)`,
        ],
        meta: { engine: 'In-Browser Cypher Graph Engine', hops: foundPath.length - 1 },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    // 2. Shared-node / 2-hop fraud or recommendation pattern:
    // MATCH (a:Label)-[r1:REL1]->(m:Label)<-[r2:REL2]-(b:Label)
    const twoHop = q.match(
      /MATCH\s*\((\w+):(\w+)\)-\[:?([A-Z_]*)\]->\((\w+):(\w+)\)<-\[:?([A-Z_]*)\]-\((\w+):(\w+)\)/i
    );
    if (twoHop) {
      const [, , labelA, rel1, , labelM, rel2, , labelB] = twoHop;
      const rows: (string | number)[][] = [];
      for (const e1 of this.graph.edges) {
        if (rel1 && e1.type !== rel1) continue;
        const a = nodeMap.get(e1.from);
        const m = nodeMap.get(e1.to);
        if (!a || !m || a.label !== labelA || m.label !== labelM) continue;
        for (const e2 of this.graph.edges) {
          if (e2.to !== m.id || e2.from === a.id) continue;
          if (rel2 && e2.type !== rel2) continue;
          const b = nodeMap.get(e2.from);
          if (!b || b.label !== labelB) continue;
          rows.push([String(a.props.name), m.label + ':' + String(m.props.name), String(b.props.name)]);
        }
      }
      return {
        ok: true,
        columns: ['Source', 'SharedNode', 'LinkedPeer'],
        rows,
        planLines: [
          `NodeByLabelScan(:${labelA})`,
          `Expand(Out :${rel1 || '*'}) -> :${labelM} -> Expand(In :${rel2 || '*'}) -> :${labelB}`,
          `Matched ${rows.length} 2-hop graph patterns via direct pointer traversal.`,
        ],
        meta: { engine: 'In-Browser Cypher Graph Engine', patternsMatched: rows.length },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    // 3. Standard 1-hop or variable-length traversal: MATCH (a:Label)-[r:REL*1..2]->(b:Label)
    const oneHop = q.match(
      /MATCH\s*\((\w+)(?::(\w+))?(?:\s*\{[^}]*\})?\)\s*-\[(?:\w+)?(?::([A-Z_]+))?(?:\*(\d+)\.\.(\d+))?\]->\s*\((\w+)(?::(\w+))?\)/i
    );
    if (oneHop) {
      const [, , labelA, relType, minHopStr, maxHopStr, , labelB] = oneHop;
      const minHops = minHopStr ? Number(minHopStr) : 1;
      const maxHops = maxHopStr ? Number(maxHopStr) : 1;
      const whereName = q.match(/name\s*[:=]\s*["']([^"']+)["']/i)?.[1];
      const whereRiskGt = q.match(/risk\s*>\s*(\d+)/i)?.[1];

      const rows: (string | number)[][] = [];
      const starts = this.graph.nodes.filter((n) => {
        if (labelA && n.label !== labelA) return false;
        if (whereName && n.props.name !== whereName) return false;
        if (whereRiskGt && !(Number(n.props.risk || 0) > Number(whereRiskGt))) return false;
        return true;
      });

      for (const s of starts) {
        const stack: { id: string; depth: number; rels: string[] }[] = [{ id: s.id, depth: 0, rels: [] }];
        const seenAtDepth = new Set<string>();
        while (stack.length > 0) {
          const curr = stack.pop()!;
          if (curr.depth >= minHops) {
            const target = nodeMap.get(curr.id);
            if (target && (!labelB || target.label === labelB)) {
              rows.push([
                String(s.props.name),
                curr.rels.join(' -> '),
                String(target.props.name),
                curr.depth,
              ]);
            }
          }
          if (curr.depth < maxHops) {
            for (const e of this.graph.edges) {
              if (e.from !== curr.id) continue;
              if (relType && e.type !== relType) continue;
              const key = `${e.to}:${curr.depth + 1}`;
              if (!seenAtDepth.has(key)) {
                seenAtDepth.add(key);
                stack.push({ id: e.to, depth: curr.depth + 1, rels: [...curr.rels, e.type] });
              }
            }
          }
        }
      }

      return {
        ok: true,
        columns: ['From', 'Relationship', 'To', 'Hops'],
        rows,
        planLines: [
          `Anchor: ${labelA ? `:${labelA}` : 'AllNodes'}${whereName ? ` {name: "${whereName}"}` : ''}`,
          `Pointer Chase: :${relType || 'ANY'} (depth ${minHops}..${maxHops}) -> ${rows.length} paths`,
        ],
        meta: { engine: 'In-Browser Cypher Graph Engine', matchedPaths: rows.length },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    // 4. Single node scan: MATCH (n:Label) RETURN ...
    const nodeScan = q.match(/MATCH\s*\((\w+)(?::(\w+))?\)/i);
    if (nodeScan) {
      const label = nodeScan[2];
      const riskGt = q.match(/risk\s*>\s*(\d+)/i)?.[1];
      const matched = this.graph.nodes.filter((n) => {
        if (label && n.label !== label) return false;
        if (riskGt && !(Number(n.props.risk || 0) > Number(riskGt))) return false;
        return true;
      });
      return {
        ok: true,
        columns: ['ID', 'Label', 'Properties'],
        rows: matched.map((n) => [n.id, n.label, JSON.stringify(n.props)]),
        planLines: [`NodeByLabelScan(:${label || '*'}) -> ${matched.length} nodes`],
        meta: { engine: 'In-Browser Cypher Graph Engine', nodesReturned: matched.length },
        durationMs: Number((performance.now() - start).toFixed(2)),
      };
    }

    return {
      ok: false,
      error: 'Try a Cypher query like: MATCH (u:User)-[:PURCHASED]->(p:Product) RETURN u.name, p.name',
      durationMs: Number((performance.now() - start).toFixed(2)),
    };
  }
}

export const graphSandbox = new InBrowserGraphEngine();
