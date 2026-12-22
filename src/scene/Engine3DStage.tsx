import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Visual3DArchetype } from '../types/game';
import { buildDataSovereignHero, buildSchemaCompanion } from './characterBuilder';
import { buildCinematicStageEnvironment, createGameEnginePipeline } from './enginePipeline';

interface Engine3DStageProps {
  archetype: Visual3DArchetype;
  accentColor: string;
  stepIndex: number;
  quality: 'ultra' | 'lite';
  heightClass?: string;
  caption?: string;
  heroPose?: 'idle' | 'casting' | 'celebrate';
}

interface DataPacket {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
}

export const Engine3DStage: React.FC<Engine3DStageProps> = ({
  archetype,
  accentColor,
  stepIndex,
  quality,
  heightClass = 'h-64 sm:h-80',
  caption,
  heroPose = 'casting',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef(stepIndex);
  stepRef.current = stepIndex;
  const poseRef = useRef(heroPose);
  poseRef.current = heroPose;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const accent = new THREE.Color(accentColor);
    const hexNum = accent.getHex();
    const secondary = accent.clone().offsetHSL(0.14, 0, -0.05).getHex();

    const pipe = createGameEnginePipeline(container, {
      fov: 40,
      quality,
      bloomStrength: 0.36,
      bloomRadius: 0.42,
      bloomThreshold: 0.72,
      fogDensity: 0.022,
    });
    if (!pipe) return;

    const { scene, camera } = pipe;
    camera.position.set(0.4, 3.3, 8.8);
    camera.lookAt(0, 0.05, 0);

    const env = buildCinematicStageEnvironment(scene, hexNum, secondary, 6.2);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. Articulated 3D Hero ("Kael — Data Sovereign") on left command pedestal
    const heroRig = buildDataSovereignHero(hexNum);
    heroRig.group.position.set(-3.75, -1.9, 1.35);
    heroRig.group.rotation.y = 0.62;
    heroRig.group.scale.setScalar(1.22);
    worldGroup.add(heroRig.group);

    // 2. Expressive 3D Companion Drone ("Schema-7") flying dynamically to active architecture nodes!
    const companionRig = buildSchemaCompanion(hexNum);
    companionRig.group.position.set(-2.3, 0.3, 1.5);
    companionRig.group.scale.setScalar(0.95);
    worldGroup.add(companionRig.group);

    // 3. Architecture Core Group (offset slightly right to frame hero + diorama cinematically)
    const archGroup = new THREE.Group();
    archGroup.position.set(0.75, 0.1, 0);
    worldGroup.add(archGroup);

    const focusNodes: { mesh: THREE.Mesh; worldPos: THREE.Vector3 }[] = [];
    const packets: DataPacket[] = [];

    const obsidianMat = (emissive: number, intensity = 0.42) =>
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        emissive,
        emissiveIntensity: intensity,
        metalness: 0.68,
        roughness: 0.24,
        clearcoat: 0.65,
      });

    const addNode = (mesh: THREE.Mesh, pos: THREE.Vector3) => {
      mesh.position.copy(pos);
      mesh.castShadow = true;
      archGroup.add(mesh);
      focusNodes.push({ mesh, worldPos: pos.clone().add(archGroup.position) });
    };

    const addConduit = (pts: THREE.Vector3[], colorHex: number, packetCount = 2, speed = 0.38) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.028, 8, false),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.85,
          transparent: true,
          opacity: 0.65,
        })
      );
      archGroup.add(tube);

      const pktMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: colorHex,
        emissiveIntensity: 2.6,
      });
      for (let i = 0; i < packetCount; i++) {
        const pkt = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), pktMat);
        archGroup.add(pkt);
        packets.push({ mesh: pkt, curve, offset: i / packetCount, speed });
      }
    };

    if (archetype === 'btree') {
      const rootP = new THREE.Vector3(0, 1.55, 0);
      addNode(new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 0.78), obsidianMat(hexNum, 0.75)), rootP);

      const branches = [new THREE.Vector3(-1.95, 0.2, 0), new THREE.Vector3(0, 0.2, 0), new THREE.Vector3(1.95, 0.2, 0)];
      branches.forEach((bp, i) => {
        addNode(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.44, 0.64), obsidianMat(hexNum, 0.48)), bp);
        addConduit([rootP, rootP.clone().lerp(bp, 0.5).add(new THREE.Vector3(0, 0.12, 0.25)), bp], hexNum, i === 1 ? 2 : 1, 0.45);
      });

      const leafXs = [-2.75, -1.65, -0.55, 0.55, 1.65, 2.75];
      leafXs.forEach((lx, i) => {
        const lp = new THREE.Vector3(lx, -1.15, 0);
        addNode(new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.38, 0.58), obsidianMat(0x10b981, 0.55)), lp);
        const parent = branches[Math.floor(i / 2)];
        addConduit([parent, lp], 0x38bdf8, 1, 0.52);
        if (i > 0) {
          addConduit([new THREE.Vector3(leafXs[i - 1], -1.15, 0), lp], 0x10b981, 1, 0.65);
        }
      });
    } else if (archetype === 'mvcc') {
      const slabs = [-1.15, 0.0, 1.15];
      slabs.forEach((y, i) => {
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(3.2 - i * 0.25, 0.38, 1.55),
          obsidianMat(i === 2 ? hexNum : i === 1 ? 0x818cf8 : 0x475569, i === 2 ? 0.8 : 0.4)
        );
        addNode(slab, new THREE.Vector3(0, y, 0));
      });
      const lens = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.06, 12, 72),
        new THREE.MeshStandardMaterial({ color: hexNum, emissive: hexNum, emissiveIntensity: 1.9 })
      );
      lens.rotation.x = Math.PI / 2.25;
      archGroup.add(lens);
      addConduit([new THREE.Vector3(-2.4, 1.15, 0), new THREE.Vector3(0, 1.15, 0.9), new THREE.Vector3(2.4, 1.15, 0)], hexNum, 3, 0.42);
      addConduit([new THREE.Vector3(-2.1, 0, 0), new THREE.Vector3(0, -1.15, 0.8), new THREE.Vector3(2.1, -1.15, 0)], 0x818cf8, 2, 0.36);
    } else if (archetype === 'redis-memory') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), obsidianMat(hexNum, 1.1));
      addNode(core, new THREE.Vector3(0, 0.15, 0));
      [1.8, 2.65].forEach((r, ri) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(r, 0.045, 12, 72),
          new THREE.MeshStandardMaterial({ color: ri === 0 ? hexNum : 0xf59e0b, emissive: ri === 0 ? hexNum : 0xf59e0b, emissiveIntensity: 1.6 })
        );
        ring.rotation.x = Math.PI / 2 + (ri === 0 ? 0.3 : -0.28);
        archGroup.add(ring);

        const ringPts: THREE.Vector3[] = [];
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const p = new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * 0.45 + 0.15, Math.sin(ang) * r);
          ringPts.push(p);
          addNode(new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), obsidianMat(ri === 0 ? hexNum : 0xf59e0b, 0.9)), p);
        }
        ringPts.push(ringPts[0].clone());
        addConduit(ringPts, ri === 0 ? hexNum : 0xf59e0b, 3, 0.45 + ri * 0.15);
      });
    } else if (archetype === 'hash-ring' || archetype === 'redis-cluster') {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.075, 14, 80),
        new THREE.MeshStandardMaterial({ color: hexNum, emissive: hexNum, emissiveIntensity: 1.55 })
      );
      ring.rotation.x = Math.PI / 2;
      archGroup.add(ring);

      const router = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), obsidianMat(0x22d3ee, 1.4));
      addNode(router, new THREE.Vector3(0, 0.25, 0));

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const pos = new THREE.Vector3(Math.cos(ang) * 2.35, 0.15, Math.sin(ang) * 2.35);
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 1.25, 0.68),
          obsidianMat(i === 0 ? 0xf43f5e : hexNum, i === 0 ? 1.1 : 0.6)
        );
        addNode(pillar, pos);
        addConduit([new THREE.Vector3(0, 0.25, 0), pos.clone().multiplyScalar(0.5).add(new THREE.Vector3(0, 0.45, 0)), pos], i === 0 ? 0xf43f5e : hexNum, 1, 0.55);
      }
    } else if (archetype === 'mongo-pipeline') {
      const xs = [-2.55, -0.85, 0.85, 2.55];
      const pts = xs.map((x, idx) => new THREE.Vector3(x, Math.sin(idx * 0.9) * 0.25, 0));
      pts.forEach((p, idx) => {
        const gate = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.05, 6), obsidianMat(hexNum, 0.5 + idx * 0.18));
        addNode(gate, p);
      });
      addConduit(pts, hexNum, 5, 0.34);
    } else if (archetype === 'mongo-shards') {
      const shardXs = [-2.1, 0, 2.1];
      shardXs.forEach((x, idx) => {
        const pPos = new THREE.Vector3(x, 0.35, -0.45);
        const rPos = new THREE.Vector3(x, -0.45, 1.25);
        addNode(new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.45, 1.0), obsidianMat(hexNum, 0.85)), pPos);
        addNode(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.9, 0.68), obsidianMat(0x38bdf8, 0.55)), rPos);
        addConduit([pPos, pPos.clone().lerp(rPos, 0.5).add(new THREE.Vector3(0, 0.4, 0)), rPos], hexNum, 2, 0.48);
        if (idx > 0) {
          addConduit([new THREE.Vector3(shardXs[idx - 1], 0.35, -0.45), pPos], 0x34d399, 1, 0.4);
        }
      });
    } else if (archetype === 'lsm-tree') {
      const levels = [
        { y: 1.45, w: 1.65, c: 0x22d3ee },
        { y: 0.48, w: 2.65, c: hexNum },
        { y: -0.48, w: 3.85, c: 0xf97316 },
        { y: -1.42, w: 5.0, c: 0xef4444 },
      ];
      const pts: THREE.Vector3[] = [];
      levels.forEach((lv) => {
        const p = new THREE.Vector3(0, lv.y, 0);
        pts.push(p);
        addNode(new THREE.Mesh(new THREE.BoxGeometry(lv.w, 0.42, 1.2), obsidianMat(lv.c, 0.72)), p);
      });
      addConduit(pts, hexNum, 4, 0.42);
    } else if (archetype === 'graph-mesh') {
      const pts = [
        new THREE.Vector3(0, 1.2, 0),
        new THREE.Vector3(-2.1, 0.45, 0.85),
        new THREE.Vector3(2.05, 0.55, 0.8),
        new THREE.Vector3(-1.45, -0.9, -0.95),
        new THREE.Vector3(1.5, -0.85, -1.05),
        new THREE.Vector3(0, -0.15, 1.75),
        new THREE.Vector3(0, -1.25, 0),
      ];
      pts.forEach((p, idx) => {
        addNode(
          new THREE.Mesh(new THREE.IcosahedronGeometry(idx === 0 ? 0.44 : 0.32, 1), obsidianMat(idx % 2 === 0 ? hexNum : 0xec4899, 1.0)),
          p
        );
      });
      const edges = [
        [0, 1], [0, 2], [0, 5], [1, 3], [2, 4], [1, 5], [2, 5], [3, 6], [4, 6], [3, 4],
      ];
      edges.forEach(([a, b], i) => addConduit([pts[a], pts[b]], i % 2 === 0 ? hexNum : 0xec4899, 1, 0.46));
    } else if (archetype === 'inverted-index') {
      for (let i = 0; i < 4; i++) {
        const tPos = new THREE.Vector3(-2.1, 1.25 - i * 0.85, 0);
        const dPos = new THREE.Vector3(2.1, 1.25 - i * 0.85, 0);
        addNode(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.38, 0.55), obsidianMat(hexNum, 0.85)), tPos);
        addNode(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.38, 0.72), obsidianMat(0x10b981, 0.65)), dPos);
        addConduit([tPos, new THREE.Vector3(0, tPos.y + 0.2, 0.35), dPos], hexNum, 2, 0.52);
        if (i < 3) {
          addConduit([tPos, new THREE.Vector3(2.1, 1.25 - (i + 1) * 0.85, 0)], 0x818cf8, 1, 0.42);
        }
      }
    } else {
      // vector-hnsw: 3 glowing semantic layers + greedy descent laser trail
      const layerYs = [1.35, 0.0, -1.35];
      const descentPts: THREE.Vector3[] = [];
      layerYs.forEach((y, li) => {
        const plane = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.06, 2.8),
          new THREE.MeshPhysicalMaterial({
            color: 0x0f172a,
            emissive: hexNum,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.48,
            clearcoat: 0.8,
          })
        );
        plane.position.y = y;
        archGroup.add(plane);

        const count = li === 0 ? 3 : li === 1 ? 5 : 7;
        const lPts: THREE.Vector3[] = [];
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + li * 0.55;
          const r = 0.85 + (i % 2) * 0.85;
          const pos = new THREE.Vector3(Math.cos(ang) * r, y + 0.2, Math.sin(ang) * (r * 0.62));
          lPts.push(pos);
          addNode(new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), obsidianMat(li === 0 ? 0xf59e0b : hexNum, 1.2)), pos);
        }
        descentPts.push(lPts[0]);
        for (let i = 0; i < lPts.length - 1; i++) {
          addConduit([lPts[i], lPts[i + 1]], hexNum, 1, 0.36);
        }
      });
      addConduit(descentPts, 0xf59e0b, 3, 0.58);
    }

    // Smooth Drag-to-Orbit controls
    let isDragging = false;
    let prevX = 0;
    let targetRotY = -0.14;
    let currentRotY = -0.14;

    const onDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!isDragging) return;
      targetRotY += (e.clientX - prevX) * 0.0085;
      prevX = e.clientX;
    };
    const onUp = () => {
      isDragging = false;
    };

    const dom = pipe.renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      pipe.resize(container.clientWidth || 720, container.clientHeight || 320);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const companionGoal = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      env.updateEnv(t);

      if (!isDragging) {
        // Gentle cinematic breathing sway instead of dizzying constant spinning
        targetRotY = -0.12 + Math.sin(t * 0.38) * 0.24;
      }
      currentRotY += (targetRotY - currentRotY) * 0.06;
      worldGroup.rotation.y = currentRotY;

      heroRig.update(t, poseRef.current);

      const activeIdx = stepRef.current % Math.max(1, focusNodes.length);
      const activeTarget = focusNodes[activeIdx];

      focusNodes.forEach((entry, idx) => {
        const isHit = idx === activeIdx;
        const targetScale = isHit ? 1.18 + Math.sin(t * 5) * 0.06 : 0.96;
        entry.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
        const mat = entry.mesh.material as THREE.MeshPhysicalMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity = isHit ? 1.65 + Math.sin(t * 6) * 0.35 : 0.45;
        }
      });

      // Fly Schema-7 companion drone right beside the active highlighted node!
      if (activeTarget) {
        companionGoal.copy(activeTarget.worldPos).add(new THREE.Vector3(-0.75, 0.72, 0.95));
      } else {
        companionGoal.set(-1.8, 0.6, 1.4);
      }
      companionRig.update(t, companionGoal, poseRef.current === 'celebrate');

      // Stream glowing data packets along conduits
      packets.forEach((p) => {
        const u = (t * p.speed + p.offset) % 1;
        p.curve.getPointAt(u, p.mesh.position);
      });

      pipe.render();
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      pipe.dispose();
    };
  }, [archetype, accentColor, quality]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-700/80 bg-[#050814] shadow-2xl`}>
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-slate-950/85 border border-cyan-400/35 text-cyan-200 backdrop-blur-md">
          Live 3D Engine · {archetype}
        </span>
        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-950/80 border border-slate-700/80 text-amber-300 backdrop-blur-md">
          Kael + Schema-7 Active
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-200 bg-slate-950/80 px-2.5 py-1 rounded-lg border border-slate-700/80 backdrop-blur-md truncate">
          {caption || 'Drag to orbit 3D architecture'}
        </span>
        <span className="hidden sm:inline text-[10px] font-mono text-slate-400 bg-slate-950/80 px-2 py-1 rounded-lg border border-slate-800">
          Drag to Orbit
        </span>
      </div>
    </div>
  );
};
