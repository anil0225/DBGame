import * as THREE from 'three';
import { createFresnelShieldMaterial } from './enginePipeline';

export interface ArticulatedHeroRig {
  group: THREE.Group;
  update: (t: number, mode: 'idle' | 'casting' | 'combat' | 'celebrate') => void;
  getCastOrigin: (target: THREE.Vector3) => THREE.Vector3;
}

/**
 * High-detail stylized humanoid "Kael — The Data Sovereign":
 * Sculpted LatheGeometry tailored exo-coat with velvet sheen, brushed gold epaulettes,
 * flowing articulated energy cape, sculpted human head with expressive glowing visor-eyes,
 * articulated arms, hovering crystalline Query Core, and dynamic combat/casting animations.
 */
export function buildDataSovereignHero(accentHex: number): ArticulatedHeroRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    emissive: 0x452b02,
    emissiveIntensity: 0.25,
    metalness: 0.9,
    roughness: 0.2,
  });
  const coatMat = new THREE.MeshPhysicalMaterial({
    color: 0x172038,
    roughness: 0.44,
    metalness: 0.22,
    sheen: 0.9,
    sheenColor: new THREE.Color(accentHex),
    clearcoat: 0.25,
  });
  const darkArmorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0c1324,
    metalness: 0.72,
    roughness: 0.26,
    clearcoat: 0.6,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xeec1a0,
    roughness: 0.58,
    metalness: 0.04,
  });
  const neonMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.9,
    roughness: 0.12,
  });

  // Legs & Armored Boots
  [-0.12, 0.12].forEach((x) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0.28, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.44, 14), darkArmorMat);
    thigh.position.y = 0.06;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.22), darkArmorMat);
    boot.position.set(0, -0.19, 0.035);
    boot.castShadow = true;
    legGroup.add(boot);

    const bootTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.035, 14), goldMat);
    bootTrim.position.set(0, -0.11, 0.01);
    legGroup.add(bootTrim);

    body.add(legGroup);
  });

  // Tailored Flared Exo-Coat (LatheGeometry silhouette)
  const coatPts = [
    new THREE.Vector2(0.28, 0.0),
    new THREE.Vector2(0.23, 0.18),
    new THREE.Vector2(0.18, 0.42),
    new THREE.Vector2(0.22, 0.7),
    new THREE.Vector2(0.14, 0.8),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatPts, 24), coatMat);
  coat.position.y = 0.36;
  coat.castShadow = true;
  body.add(coat);

  // Chest Circuit Core & Gold Sash
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.026, 10, 28), goldMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.78;
  body.add(sash);

  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), neonMat);
  chestCore.position.set(0, 0.94, 0.2);
  body.add(chestCore);

  // High Armored Collar & Shoulder Pauldrons
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.14, 18, 1, true, Math.PI * 0.2, Math.PI * 1.6), darkArmorMat);
  collar.position.set(0, 1.15, -0.02);
  collar.rotation.y = Math.PI;
  body.add(collar);

  [-0.27, 0.27].forEach((sx) => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), goldMat);
    pauldron.position.set(sx, 1.12, 0);
    pauldron.rotation.z = sx < 0 ? 0.35 : -0.35;
    pauldron.castShadow = true;
    body.add(pauldron);
  });

  // Flowing Articulated Holographic Cape
  const capeGeo = new THREE.PlaneGeometry(0.56, 0.95, 4, 8);
  const capeMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    emissive: accentHex,
    emissiveIntensity: 0.28,
    roughness: 0.4,
    metalness: 0.3,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.12, -0.17);
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.y = -0.46;
  capePivot.add(cape);
  body.add(capePivot);

  // Head + Hair + Holographic Tactician Visor
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32, 0);
  body.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.12, 12), skinMat);
  neck.position.y = -0.11;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 22), skinMat);
  head.scale.set(0.94, 1.06, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  // Sculpted Hair Crest
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.168, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    new THREE.MeshStandardMaterial({ color: 0x181825, roughness: 0.55 })
  );
  hairCap.position.set(0, 0.025, -0.025);
  hairCap.rotation.x = -0.25;
  headGroup.add(hairCap);

  // Sleek Glowing AR Visor Band
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.055, 20, 1, true, -Math.PI * 0.36, Math.PI * 0.72),
    neonMat
  );
  visor.position.set(0, 0.015, 0.01);
  headGroup.add(visor);

  // Articulated Arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.27, 1.06, 0);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.34, 12), coatMat);
    upper.position.y = -0.16;
    upper.castShadow = true;
    shoulder.add(upper);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.26, 12), darkArmorMat);
    gauntlet.position.y = -0.42;
    shoulder.add(gauntlet);

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 16), goldMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.32;
    shoulder.add(cuff);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), skinMat);
    hand.position.y = -0.57;
    shoulder.add(hand);

    body.add(shoulder);
    return shoulder;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Floating Holographic Query Core in front of Hero's casting hand
  const coreGroup = new THREE.Group();
  coreGroup.position.set(0.32, 0.92, 0.45);
  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), neonMat);
  coreGroup.add(coreCrystal);
  const coreHalo = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.014, 8, 32), goldMat);
  coreGroup.add(coreHalo);
  body.add(coreGroup);

  // Subtle Levitation / Pedestal Ring at Hero's feet
  const footAura = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.022, 10, 48),
    neonMat
  );
  footAura.rotation.x = Math.PI / 2;
  footAura.position.y = 0.04;
  root.add(footAura);

  return {
    group: root,
    getCastOrigin: (target: THREE.Vector3) => {
      coreGroup.getWorldPosition(target);
      return target;
    },
    update: (t, mode) => {
      // Natural breathing & heroic stance
      body.position.y =
        mode === 'celebrate'
          ? 0.24 + Math.sin(t * 5) * 0.08
          : Math.sin(t * 2.1) * 0.022;

      headGroup.rotation.y = Math.sin(t * 0.9) * 0.18;
      headGroup.rotation.x = mode === 'casting' ? -0.06 : Math.sin(t * 1.4) * 0.04;

      capePivot.rotation.x =
        mode === 'celebrate'
          ? 0.52 + Math.sin(t * 8) * 0.1
          : 0.18 + Math.sin(t * 2.5) * 0.06;

      if (mode === 'celebrate') {
        leftArm.rotation.x = -2.45 + Math.sin(t * 10) * 0.2;
        rightArm.rotation.x = -2.45 - Math.sin(t * 10) * 0.2;
        leftArm.rotation.z = 0.3;
        rightArm.rotation.z = -0.3;
      } else if (mode === 'casting' || mode === 'combat') {
        leftArm.rotation.x = -0.75 + Math.sin(t * 3.5) * 0.1;
        leftArm.rotation.z = 0.14;
        rightArm.rotation.x = -1.25 + Math.sin(t * 5.2) * 0.14;
        rightArm.rotation.z = -0.18;
      } else {
        leftArm.rotation.x = Math.sin(t * 1.8) * 0.08;
        rightArm.rotation.x = -0.82 + Math.sin(t * 2.4) * 0.08;
        leftArm.rotation.z = 0.14;
        rightArm.rotation.z = -0.14;
      }

      coreCrystal.rotation.y = t * 2.4;
      coreCrystal.rotation.x = t * 1.5;
      coreHalo.rotation.x = t * 2.0;
      coreHalo.rotation.y = t * 1.3;
      coreGroup.position.y = 0.94 + Math.sin(t * 3.6) * 0.055;
      footAura.rotation.z = t * 1.4;
      const auraScale = mode === 'casting' || mode === 'celebrate' ? 1.15 + Math.sin(t * 6) * 0.08 : 1.0;
      footAura.scale.setScalar(auraScale);
    },
  };
}

export interface CompanionDroneRig {
  group: THREE.Group;
  update: (t: number, targetPos: THREE.Vector3, excited?: boolean) => void;
}

/**
 * Expressive 3D AI Familiar Drone ("Schema-7"):
 * Clearcoat ceramic-titanium head & capsule torso, blinking glowing visor eyes,
 * twin orbiting holographic hands, golden gyroscope ring & plasma hover jet.
 */
export function buildSchemaCompanion(accentHex: number): CompanionDroneRig {
  const root = new THREE.Group();

  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    metalness: 0.28,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const darkVisorMat = new THREE.MeshPhysicalMaterial({
    color: 0x060914,
    metalness: 0.85,
    roughness: 0.1,
    clearcoat: 1.0,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 2.3,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5c451,
    metalness: 0.9,
    roughness: 0.18,
  });

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.18, 10, 20), ceramicMat);
  torso.position.y = -0.06;
  torso.castShadow = true;
  root.add(torso);

  // Head + Dark Curved Visor + Twin Expressive Eyes
  const head = new THREE.Group();
  head.position.y = 0.28;
  root.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), ceramicMat);
  skull.castShadow = true;
  head.add(skull);

  const faceVisor = new THREE.Mesh(new THREE.SphereGeometry(0.205, 20, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.28, Math.PI * 0.42), darkVisorMat);
  faceVisor.rotation.y = Math.PI / 2;
  faceVisor.position.z = 0.04;
  head.add(faceVisor);

  const leftEye = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.032, 6, 10), eyeMat);
  leftEye.position.set(-0.072, 0.01, 0.215);
  head.add(leftEye);

  const rightEye = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.032, 6, 10), eyeMat);
  rightEye.position.set(0.072, 0.01, 0.215);
  head.add(rightEye);

  // Gyroscope Halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.015, 8, 36), goldMat);
  halo.rotation.x = Math.PI / 2.4;
  halo.position.y = 0.38;
  root.add(halo);

  // Twin Floating Hands
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), ceramicMat);
  leftHand.position.set(-0.28, -0.02, 0.06);
  root.add(leftHand);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), ceramicMat);
  rightHand.position.set(0.28, -0.02, 0.06);
  root.add(rightHand);

  // Hover Thruster Ring
  const jet = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 10, 28), eyeMat);
  jet.rotation.x = Math.PI / 2;
  jet.position.y = -0.32;
  root.add(jet);

  return {
    group: root,
    update: (t, targetPos, excited = false) => {
      root.position.lerp(targetPos, 0.06);
      root.position.y += Math.sin(t * 3.4) * 0.008;

      if (excited) {
        root.rotation.y += 0.14;
      } else {
        root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, Math.sin(t * 1.1) * 0.45, 0.06);
      }
      head.rotation.z = Math.sin(t * 2.0) * 0.1;
      halo.rotation.z = t * 2.2;
      halo.rotation.y = t * 1.4;
      leftHand.position.y = -0.02 + Math.sin(t * 3.2) * 0.06;
      rightHand.position.y = -0.02 - Math.sin(t * 3.2) * 0.06;

      // Occasional cute eye blink
      const blink = Math.sin(t * 1.7) > 0.97 ? 0.15 : 1.0;
      leftEye.scale.y = blink;
      rightEye.scale.y = blink;

      const jetPulse = 0.92 + Math.sin(t * 10) * 0.1;
      jet.scale.set(jetPulse, jetPulse, 1);
    },
  };
}

export interface BossConstructRig {
  group: THREE.Group;
  shields: THREE.Mesh[];
  shieldMats: THREE.ShaderMaterial[];
  update: (t: number, shieldAlive: [boolean, boolean, boolean], hitFlash: number, slain: boolean) => void;
}

/**
 * Towering Multi-Part 3D Database Boss Titan wrapped in 3 layered GLSL Fresnel Energy Shield Domes.
 */
export function buildBossTitan(accentHex: number): BossConstructRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const armorMat = new THREE.MeshPhysicalMaterial({
    color: 0x161c2e,
    metalness: 0.82,
    roughness: 0.24,
    clearcoat: 0.5,
    flatShading: true,
  });
  const crimsonCoreMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Armored Torso Carapace
  const torso = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), armorMat);
  torso.scale.set(1.05, 1.35, 0.88);
  torso.castShadow = true;
  body.add(torso);

  // Glowing Boss Heart Core
  const heart = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), crimsonCoreMat);
  heart.position.set(0, 0.1, 0.56);
  body.add(heart);

  // Menacing Horned Crown / Crest
  const crown = new THREE.Group();
  crown.position.y = 1.25;
  [-0.45, 0.45].forEach((hx) => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 6), armorMat);
    horn.position.set(hx, 0.25, 0);
    horn.rotation.z = hx < 0 ? 0.42 : -0.42;
    crown.add(horn);
  });
  const eyeBar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.2), crimsonCoreMat);
  eyeBar.position.set(0, -0.1, 0.35);
  crown.add(eyeBar);
  body.add(crown);

  // Floating Articulated Wing-Blades
  const wings: THREE.Mesh[] = [];
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95 - i * 0.18, 0.32), armorMat);
      blade.position.set(side * (1.28 + i * 0.22), 0.35 - i * 0.32, -0.25);
      blade.rotation.z = side * (0.3 + i * 0.18);
      body.add(blade);
      wings.push(blade);
    }
  });

  // Orbiting Gyroscopic Ring
  const gyroRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.045, 10, 48), accentMat);
  gyroRing.rotation.x = Math.PI / 2.6;
  body.add(gyroRing);

  // 3 Concentric GLSL Fresnel Energy Shield Domes
  const shieldColors = [0x22d3ee, 0xf59e0b, 0xf43f5e];
  const shieldRadii = [1.85, 2.12, 2.38];
  const shields: THREE.Mesh[] = [];
  const shieldMats: THREE.ShaderMaterial[] = [];

  shieldRadii.forEach((r, idx) => {
    const mat = createFresnelShieldMaterial(shieldColors[idx]);
    const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), mat);
    root.add(dome);
    shields.push(dome);
    shieldMats.push(mat);
  });

  return {
    group: root,
    shields,
    shieldMats,
    update: (t, shieldAlive, hitFlash, slain) => {
      if (slain) {
        body.scale.lerp(new THREE.Vector3(0.01, 0.01, 0.01), 0.08);
        body.rotation.y += 0.16;
      } else {
        body.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
        body.position.y = Math.sin(t * 2.1) * 0.16;
        body.rotation.y = Math.sin(t * 0.7) * 0.25;
        body.position.x = hitFlash > 0.05 ? Math.sin(t * 55) * hitFlash * 0.22 : 0;
      }

      heart.rotation.y = -t * 1.8;
      heart.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
      gyroRing.rotation.z = t * 1.4;
      gyroRing.rotation.y = t * 0.8;

      wings.forEach((w, i) => {
        w.position.y += Math.sin(t * 3 + i) * 0.0025;
      });

      shields.forEach((dome, idx) => {
        dome.visible = shieldAlive[idx] && !slain;
        dome.rotation.y = (idx % 2 === 0 ? 1 : -1) * t * (0.35 + idx * 0.12);
        shieldMats[idx].uniforms.uTime.value = t;
        shieldMats[idx].uniforms.uFlash.value = hitFlash;
      });
    },
  };
}
