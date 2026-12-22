import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { MessageSquareQuote, Sparkles } from 'lucide-react';
import { buildBossTitan, buildDataSovereignHero, buildSchemaCompanion } from './characterBuilder';
import { buildCinematicStageEnvironment, createGameEnginePipeline } from './enginePipeline';

interface Boss3DStageProps {
  bossName: string;
  accentColor: string;
  quality: 'ultra' | 'lite';
  shieldsBroken: [boolean, boolean, boolean];
  defeated: boolean;
  lastEvent: { type: 'intro' | 'crack' | 'deflect' | 'victory'; seq: number };
  dialogueLine: string;
}

interface ShardParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rot: THREE.Vector3;
  life: number;
}

interface PlasmaBolt {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  t: number;
  speed: number;
}

/**
 * Full 3D Boss Combat Arena:
 * Kael (Data Sovereign) + Schema-7 on the left vs Towering Armored Boss Titan
 * wrapped in 3 GLSL Fresnel Energy Shield Domes on the right!
 * Fires homing plasma bolts, shatters shields into 3D physics shards, shakes the camera,
 * and triggers glowing shockwave rings!
 */
export const Boss3DStage: React.FC<Boss3DStageProps> = ({
  bossName,
  accentColor,
  quality,
  shieldsBroken,
  defeated,
  lastEvent,
  dialogueLine,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [callout, setCallout] = useState<{ text: string; tone: string } | null>(null);
  const [edgeFlash, setEdgeFlash] = useState<'none' | 'emerald' | 'crimson'>('none');

  const combatRef = useRef({
    shieldAlive: [true, true, true] as [boolean, boolean, boolean],
    slain: false,
    shake: 0,
    hitFlash: 0,
    shockwaveT: -1,
    burstQueue: [] as { color: number; count: number }[],
    fireBolts: 0,
  });

  useEffect(() => {
    combatRef.current.shieldAlive = [!shieldsBroken[0], !shieldsBroken[1], !shieldsBroken[2]];
    combatRef.current.slain = defeated;
  }, [shieldsBroken, defeated]);

  useEffect(() => {
    if (lastEvent.seq === 0) return;
    if (lastEvent.type === 'crack') {
      combatRef.current.fireBolts = 5;
      combatRef.current.hitFlash = 1.0;
      combatRef.current.shake = 0.38;
      combatRef.current.shockwaveT = 0;
      combatRef.current.burstQueue.push({ color: 0x22d3ee, count: 48 });
      setCallout({ text: 'SHIELD SHATTERED! -333 HP', tone: 'text-cyan-300 border-cyan-400/50 bg-cyan-950/80' });
      setEdgeFlash('emerald');
    } else if (lastEvent.type === 'victory') {
      combatRef.current.fireBolts = 9;
      combatRef.current.hitFlash = 1.2;
      combatRef.current.shake = 0.65;
      combatRef.current.shockwaveT = 0;
      combatRef.current.burstQueue.push({ color: 0x10b981, count: 95 });
      combatRef.current.burstQueue.push({ color: 0xf59e0b, count: 65 });
      setCallout({ text: 'BOSS OBLITERATED! ★ VICTORY!', tone: 'text-amber-300 border-amber-400/60 bg-amber-950/80' });
      setEdgeFlash('emerald');
    } else if (lastEvent.type === 'deflect') {
      combatRef.current.hitFlash = 0.7;
      combatRef.current.shake = 0.25;
      setCallout({ text: 'SHIELD HELD! COUNTER-PULSE!', tone: 'text-rose-300 border-rose-400/60 bg-rose-950/85' });
      setEdgeFlash('crimson');
    }

    const t1 = window.setTimeout(() => setEdgeFlash('none'), 520);
    const t2 = window.setTimeout(() => setCallout(null), 2200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [lastEvent]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const accent = new THREE.Color(accentColor);
    const hexNum = accent.getHex();
    const pipe = createGameEnginePipeline(container, {
      fov: 40,
      quality,
      bloomStrength: 0.42,
      bloomRadius: 0.45,
      bloomThreshold: 0.68,
      fogDensity: 0.02,
      bgHex: 0x070612,
    });
    if (!pipe) return;

    const { scene, camera } = pipe;
    const baseCamPos = new THREE.Vector3(0, 2.35, 9.6);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 0.2, 0);

    const env = buildCinematicStageEnvironment(scene, hexNum, 0xf43f5e, 6.8);

    // Left: Hero + Schema-7
    const heroRig = buildDataSovereignHero(hexNum);
    heroRig.group.position.set(-3.45, -1.9, 0.4);
    heroRig.group.rotation.y = Math.PI * 0.42;
    heroRig.group.scale.setScalar(1.3);
    scene.add(heroRig.group);

    const droneRig = buildSchemaCompanion(hexNum);
    droneRig.group.position.set(-2.3, 0.75, 1.3);
    scene.add(droneRig.group);

    // Right: Towering 3D Boss Titan
    const bossRig = buildBossTitan(hexNum);
    bossRig.group.position.set(2.85, 0.45, -0.2);
    bossRig.group.rotation.y = -Math.PI * 0.35;
    scene.add(bossRig.group);

    // Expanding 3D Shockwave Ring on Shield Break
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.65, 48), shockMat);
    shockRing.position.set(2.85, 0.45, -0.2);
    shockRing.rotation.x = Math.PI / 2;
    scene.add(shockRing);

    const shards: ShardParticle[] = [];
    const bolts: PlasmaBolt[] = [];
    const castOrigin = new THREE.Vector3();
    const bossCenter = new THREE.Vector3(2.85, 0.45, -0.2);

    const spawnBurst = (color: number, count: number) => {
      const geo = new THREE.OctahedronGeometry(0.11, 0);
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 2.2,
      });
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(bossCenter);
        scene.add(m);
        shards.push({
          mesh: m,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 0.28,
            (Math.random() - 0.25) * 0.26,
            (Math.random() - 0.5) * 0.28
          ),
          rot: new THREE.Vector3(Math.random() * 0.2, Math.random() * 0.2, Math.random() * 0.2),
          life: 1.0,
        });
      }
    };

    const spawnBolt = () => {
      heroRig.getCastOrigin(castOrigin);
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: hexNum,
          emissiveIntensity: 3.0,
        })
      );
      m.position.copy(castOrigin);
      scene.add(m);
      bolts.push({
        mesh: m,
        start: castOrigin.clone(),
        end: bossCenter.clone().add(new THREE.Vector3(0, (Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.6)),
        t: 0,
        speed: 0.065 + Math.random() * 0.03,
      });
    };

    const onResize = () => {
      if (!container) return;
      pipe.resize(container.clientWidth || 720, container.clientHeight || 280);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const droneTarget = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const c = combatRef.current;

      env.updateEnv(t);

      // Hero & Drone combat poses
      heroRig.update(t, c.slain ? 'celebrate' : c.fireBolts > 0 ? 'casting' : 'combat');
      droneTarget.set(-2.1 + Math.sin(t * 1.8) * 0.35, 0.85 + Math.cos(t * 2.2) * 0.2, 1.35);
      droneRig.update(t, droneTarget, c.slain);

      // Boss & 3 Fresnel Shields
      bossRig.update(t, c.shieldAlive, c.hitFlash, c.slain);
      c.hitFlash = Math.max(0, c.hitFlash - 0.035);

      // Spawn queued bursts & plasma bolts
      while (c.burstQueue.length > 0) {
        const b = c.burstQueue.shift()!;
        spawnBurst(b.color, b.count);
      }
      if (c.fireBolts > 0 && Math.random() < 0.35) {
        spawnBolt();
        c.fireBolts--;
      }

      // Update plasma bolts
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.t += b.speed;
        b.mesh.position.lerpVectors(b.start, b.end, Math.min(1, b.t));
        b.mesh.position.y += Math.sin(b.t * Math.PI) * 0.65;
        if (b.t >= 1) {
          scene.remove(b.mesh);
          bolts.splice(i, 1);
        }
      }

      // Update shatter physics shards
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.mesh.position.add(s.vel);
        s.vel.y -= 0.006;
        s.mesh.rotation.x += s.rot.x;
        s.mesh.rotation.y += s.rot.y;
        s.life -= 0.022;
        s.mesh.scale.setScalar(Math.max(0.01, s.life));
        if (s.life <= 0) {
          scene.remove(s.mesh);
          shards.splice(i, 1);
        }
      }

      // Shockwave ring
      if (c.shockwaveT >= 0) {
        c.shockwaveT += 0.045;
        const sc = 1 + c.shockwaveT * 8.5;
        shockRing.scale.set(sc, sc, 1);
        shockMat.opacity = Math.max(0, 1 - c.shockwaveT);
        if (c.shockwaveT >= 1) {
          c.shockwaveT = -1;
          shockMat.opacity = 0;
        }
      }

      // Camera shake & subtle breathing
      if (c.shake > 0.01) {
        camera.position.set(
          baseCamPos.x + (Math.random() - 0.5) * c.shake,
          baseCamPos.y + (Math.random() - 0.5) * c.shake,
          baseCamPos.z
        );
        c.shake *= 0.88;
      } else {
        camera.position.set(baseCamPos.x + Math.sin(t * 0.45) * 0.35, baseCamPos.y, baseCamPos.z);
      }
      camera.lookAt(0, 0.25, 0);

      pipe.render();
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      pipe.dispose();
    };
  }, [accentColor, quality]);

  return (
    <div
      className={`relative w-full h-60 sm:h-72 rounded-2xl overflow-hidden border transition-all duration-300 ${
        edgeFlash === 'emerald'
          ? 'border-emerald-400 shadow-[0_0_35px_rgba(16,185,129,0.45)]'
          : edgeFlash === 'crimson'
            ? 'border-rose-500 shadow-[0_0_35px_rgba(244,63,94,0.45)]'
            : 'border-rose-500/35'
      } bg-[#070612]`}
    >
      <div ref={mountRef} className="w-full h-full" />

      {/* Top HUD */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
        <span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase bg-slate-950/80 border border-cyan-400/40 text-cyan-200 backdrop-blur-md">
          Kael · Data Sovereign
        </span>
        <span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase bg-rose-950/85 border border-rose-400/50 text-rose-200 backdrop-blur-md">
          Boss Titan · {bossName}
        </span>
      </div>

      {/* Floating Combat Callout */}
      {callout && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className={`px-4 py-2 rounded-xl border font-display font-bold text-sm sm:text-base tracking-wide shadow-2xl animate-bounce ${callout.tone}`}>
            <Sparkles className="w-4 h-4 inline mr-1.5" />
            {callout.text}
          </div>
        </div>
      )}

      {/* Boss Spoken Banter Bar */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3">
        <div className="rounded-xl bg-slate-950/85 border border-slate-700/80 backdrop-blur-md px-3.5 py-2 flex items-start gap-2 text-xs text-slate-200">
          <MessageSquareQuote className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span className="italic">
            <strong className="not-italic text-rose-300">{bossName}: </strong>“{dialogueLine}”
          </span>
        </div>
      </div>
    </div>
  );
};
