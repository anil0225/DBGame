import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Visual3DArchetype } from '../types/game';

interface Engine3DStageProps {
  archetype: Visual3DArchetype;
  accentColor: string;
  stepIndex: number;
  quality: 'ultra' | 'lite';
  heightClass?: string;
  caption?: string;
}

export const Engine3DStage: React.FC<Engine3DStageProps> = ({
  archetype,
  accentColor,
  stepIndex,
  quality,
  heightClass = 'h-60 sm:h-72',
  caption,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef(stepIndex);
  stepRef.current = stepIndex;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: quality === 'ultra',
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 260;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'ultra' ? 2 : 1));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 3.2, 7.6);
    camera.lookAt(0, 0, 0);

    // Lighting
    const accent = new THREE.Color(accentColor);
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.9);
    scene.add(ambient);
    const keyLight = new THREE.PointLight(accent, 3.2, 24);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x6366f1, 2.0, 20);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    // Subtle floor grid
    const grid = new THREE.GridHelper(14, 18, accent.getHex(), 0x1e293b);
    grid.position.y = -2.0;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.28;
    scene.add(grid);

    const root = new THREE.Group();
    scene.add(root);

    const animatedNodes: THREE.Mesh[] = [];
    const pulseLines: THREE.Line[] = [];

    const makeBox = (w: number, h: number, d: number, color: number, emissiveHex: number) =>
      new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
          color,
          emissive: emissiveHex,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.55,
        })
      );

    const makeSphere = (r: number, color: number, emissiveHex: number) =>
      new THREE.Mesh(
        new THREE.SphereGeometry(r, 20, 20),
        new THREE.MeshStandardMaterial({
          color,
          emissive: emissiveHex,
          emissiveIntensity: 0.65,
          roughness: 0.2,
          metalness: 0.4,
        })
      );

    const addEdge = (a: THREE.Vector3, b: THREE.Vector3, colorHex: number) => {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65 });
      const line = new THREE.Line(geo, mat);
      root.add(line);
      pulseLines.push(line);
    };

    const hexNum = accent.getHex();

    if (archetype === 'btree') {
      const rootPos = new THREE.Vector3(0, 1.5, 0);
      const rootNode = makeBox(1.5, 0.48, 0.7, 0x0f172a, hexNum);
      rootNode.position.copy(rootPos);
      root.add(rootNode);
      animatedNodes.push(rootNode);

      const branchXs = [-1.9, 0, 1.9];
      branchXs.forEach((bx) => {
        const bp = new THREE.Vector3(bx, 0.2, 0);
        const branch = makeBox(1.1, 0.42, 0.6, 0x1e293b, hexNum);
        branch.position.copy(bp);
        root.add(branch);
        animatedNodes.push(branch);
        addEdge(rootPos, bp, hexNum);
      });

      const leafXs = [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0];
      leafXs.forEach((lx, i) => {
        const lp = new THREE.Vector3(lx, -1.1, 0);
        const leaf = makeBox(0.85, 0.36, 0.55, 0x0f172a, 0x10b981);
        leaf.position.copy(lp);
        root.add(leaf);
        animatedNodes.push(leaf);
        const parentX = branchXs[Math.floor(i / 2)];
        addEdge(new THREE.Vector3(parentX, 0.2, 0), lp, 0x38bdf8);
        if (i > 0) {
          addEdge(new THREE.Vector3(leafXs[i - 1], -1.1, 0), lp, 0x10b981);
        }
      });
    } else if (archetype === 'mvcc') {
      [-1.1, 0, 1.1].forEach((y, i) => {
        const slab = makeBox(2.8 - i * 0.2, 0.35, 1.4, 0x0f172a, i === 2 ? hexNum : 0x6366f1);
        slab.position.set(0, y, 0);
        root.add(slab);
        animatedNodes.push(slab);
      });
      const lens = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.06, 12, 64),
        new THREE.MeshStandardMaterial({ color: hexNum, emissive: hexNum, emissiveIntensity: 0.9 })
      );
      lens.rotation.x = Math.PI / 2.2;
      root.add(lens);
      animatedNodes.push(lens);
    } else if (archetype === 'redis-memory') {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 1),
        new THREE.MeshStandardMaterial({
          color: 0x1e1b4b,
          emissive: hexNum,
          emissiveIntensity: 0.7,
          wireframe: false,
          roughness: 0.15,
          metalness: 0.7,
        })
      );
      root.add(core);
      animatedNodes.push(core);
      [1.75, 2.5].forEach((radius, rIdx) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.04, 10, 64),
          new THREE.MeshStandardMaterial({ color: hexNum, emissive: hexNum, emissiveIntensity: 0.8 })
        );
        ring.rotation.x = Math.PI / 2 + (rIdx === 0 ? 0.35 : -0.35);
        root.add(ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const orb = makeSphere(0.2, 0x0f172a, rIdx === 0 ? hexNum : 0xf59e0b);
          orb.position.set(Math.cos(ang) * radius, Math.sin(ang) * 0.4, Math.sin(ang) * radius);
          root.add(orb);
          animatedNodes.push(orb);
        }
      });
    } else if (archetype === 'hash-ring' || archetype === 'redis-cluster') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.3, 0.07, 14, 72),
        new THREE.MeshStandardMaterial({ color: hexNum, emissive: hexNum, emissiveIntensity: 0.75 })
      );
      ring.rotation.x = Math.PI / 2;
      root.add(ring);
      const count = 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const pos = new THREE.Vector3(Math.cos(ang) * 2.3, 0.2, Math.sin(ang) * 2.3);
        const pillar = makeBox(0.65, 1.1, 0.65, 0x0f172a, i === 0 ? 0xf43f5e : hexNum);
        pillar.position.copy(pos);
        root.add(pillar);
        animatedNodes.push(pillar);
        addEdge(new THREE.Vector3(0, 0.2, 0), pos, hexNum);
      }
      const router = makeSphere(0.42, 0x0f172a, 0x22d3ee);
      router.position.set(0, 0.2, 0);
      root.add(router);
      animatedNodes.push(router);
    } else if (archetype === 'mongo-pipeline') {
      const xs = [-2.7, -0.9, 0.9, 2.7];
      xs.forEach((x, idx) => {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.55, 0.55, 0.9, 6),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            emissive: hexNum,
            emissiveIntensity: 0.4 + idx * 0.14,
            metalness: 0.6,
            roughness: 0.25,
          })
        );
        cyl.position.set(x, 0, 0);
        root.add(cyl);
        animatedNodes.push(cyl);
        if (idx > 0) {
          addEdge(new THREE.Vector3(xs[idx - 1], 0, 0), new THREE.Vector3(x, 0, 0), hexNum);
        }
      });
    } else if (archetype === 'mongo-shards') {
      const shardXs = [-2.2, 0, 2.2];
      shardXs.forEach((x, idx) => {
        const primary = makeBox(0.95, 1.35, 0.95, 0x0f172a, hexNum);
        primary.position.set(x, 0.3, -0.4);
        root.add(primary);
        animatedNodes.push(primary);
        const replica = makeBox(0.65, 0.85, 0.65, 0x1e293b, 0x38bdf8);
        replica.position.set(x, -0.35, 1.15);
        root.add(replica);
        animatedNodes.push(replica);
        addEdge(primary.position, replica.position, hexNum);
        if (idx > 0) {
          addEdge(new THREE.Vector3(shardXs[idx - 1], 0.3, -0.4), primary.position, 0x34d399);
        }
      });
    } else if (archetype === 'lsm-tree') {
      // Memtable top funneling down into widening immutable SSTable levels
      const levels = [
        { y: 1.4, w: 1.5, color: 0x22d3ee },
        { y: 0.45, w: 2.5, color: hexNum },
        { y: -0.45, w: 3.7, color: 0xf97316 },
        { y: -1.35, w: 5.0, color: 0xef4444 },
      ];
      levels.forEach((lv, i) => {
        const slab = makeBox(lv.w, 0.42, 1.15, 0x0f172a, lv.color);
        slab.position.set(0, lv.y, 0);
        root.add(slab);
        animatedNodes.push(slab);
        if (i > 0) {
          addEdge(new THREE.Vector3(0, levels[i - 1].y, 0), new THREE.Vector3(0, lv.y, 0), hexNum);
        }
      });
    } else if (archetype === 'graph-mesh') {
      const pts = [
        new THREE.Vector3(0, 1.1, 0),
        new THREE.Vector3(-2.1, 0.4, 0.9),
        new THREE.Vector3(2.0, 0.5, 0.8),
        new THREE.Vector3(-1.4, -0.9, -1.0),
        new THREE.Vector3(1.5, -0.8, -1.1),
        new THREE.Vector3(0, -0.2, 1.8),
        new THREE.Vector3(0, -1.2, 0),
      ];
      pts.forEach((p, idx) => {
        const node = makeSphere(idx === 0 ? 0.42 : 0.3, 0x0f172a, idx % 2 === 0 ? hexNum : 0xec4899);
        node.position.copy(p);
        root.add(node);
        animatedNodes.push(node);
      });
      const pairs = [
        [0, 1], [0, 2], [0, 5], [1, 3], [2, 4], [1, 5], [2, 5], [3, 6], [4, 6], [3, 4],
      ];
      pairs.forEach(([a, b]) => addEdge(pts[a], pts[b], hexNum));
    } else if (archetype === 'inverted-index') {
      for (let i = 0; i < 4; i++) {
        const termNode = makeBox(1.1, 0.36, 0.5, 0x0f172a, hexNum);
        termNode.position.set(-2.2, 1.2 - i * 0.8, 0);
        root.add(termNode);
        animatedNodes.push(termNode);

        const docNode = makeBox(1.3, 0.36, 0.7, 0x1e293b, 0x10b981);
        docNode.position.set(2.2, 1.2 - i * 0.8, 0);
        root.add(docNode);
        animatedNodes.push(docNode);

        addEdge(termNode.position, docNode.position, hexNum);
        if (i < 3) {
          addEdge(termNode.position, new THREE.Vector3(2.2, 1.2 - (i + 1) * 0.8, 0), 0x818cf8);
        }
      }
    } else {
      // vector-hnsw: 3 hierarchical small-world layers
      const layerYs = [1.3, 0.0, -1.3];
      layerYs.forEach((y, li) => {
        const plane = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.06, 2.8),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            emissive: hexNum,
            emissiveIntensity: 0.22,
            transparent: true,
            opacity: 0.5,
          })
        );
        plane.position.y = y;
        root.add(plane);

        const count = li === 0 ? 3 : li === 1 ? 5 : 7;
        const layerPts: THREE.Vector3[] = [];
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + li * 0.5;
          const r = 0.8 + (i % 2) * 0.85;
          const pos = new THREE.Vector3(Math.cos(ang) * r, y + 0.18, Math.sin(ang) * (r * 0.6));
          layerPts.push(pos);
          const orb = makeSphere(0.18, 0x0f172a, li === 0 ? 0xf59e0b : hexNum);
          orb.position.copy(pos);
          root.add(orb);
          animatedNodes.push(orb);
        }
        for (let i = 0; i < layerPts.length - 1; i++) {
          addEdge(layerPts[i], layerPts[i + 1], hexNum);
        }
      });
    }

    // Drag-to-orbit pointer support
    let isDragging = false;
    let prevX = 0;
    let targetRotY = 0;
    let currentRotY = 0;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      targetRotY += (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
    };
    const onUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!isDragging) {
        targetRotY += quality === 'ultra' ? 0.0045 : 0.0025;
      }
      currentRotY += (targetRotY - currentRotY) * 0.08;
      root.rotation.y = currentRotY;

      const activeIdx = stepRef.current % Math.max(1, animatedNodes.length);
      animatedNodes.forEach((mesh, idx) => {
        const isHighlighted = idx === activeIdx || idx % 3 === stepRef.current % 3;
        const scale = isHighlighted ? 1.12 + Math.sin(t * 4.2 + idx) * 0.07 : 0.96;
        mesh.scale.setScalar(scale);
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity = isHighlighted ? 0.95 + Math.sin(t * 5) * 0.25 : 0.35;
        }
      });

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, [archetype, accentColor, quality]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-700/70 bg-slate-950/90`}>
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute top-2.5 left-3 flex items-center gap-2">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-slate-900/85 border border-slate-700/80 text-slate-300">
          3D Internals · {archetype}
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-2.5 right-3 text-[10px] font-mono text-slate-400 bg-slate-900/80 px-2 py-0.5 rounded-md border border-slate-800">
        {caption || 'Drag to orbit 3D architecture'}
      </div>
    </div>
  );
};
