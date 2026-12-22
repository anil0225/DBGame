import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface GameEnginePipeline {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  render: () => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

/**
 * Real-engine inspired Three.js PBR + Post-Processing pipeline:
 * - ACESFilmicToneMapping for crisp HDR highlights
 * - RoomEnvironment PMREM studio reflections for brushed metal, velvet coat sheen & ceramic clearcoat
 * - Selective UnrealBloomPass in 'ultra' mode, direct fast path in 'lite' mode
 * - Atmospheric FogExp2 & volumetric-style floating ambient energy motes
 */
export function createGameEnginePipeline(
  container: HTMLElement,
  opts: {
    fov?: number;
    quality?: 'ultra' | 'lite';
    bloomStrength?: number;
    bloomRadius?: number;
    bloomThreshold?: number;
    fogDensity?: number;
    bgHex?: number;
  } = {}
): GameEnginePipeline | null {
  const {
    fov = 40,
    quality = 'ultra',
    bloomStrength = 0.36,
    bloomRadius = 0.42,
    bloomThreshold = 0.72,
    fogDensity = 0.024,
    bgHex = 0x050814,
  } = opts;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  const width = container.clientWidth || 720;
  const height = container.clientHeight || 340;
  const isCompact = typeof window !== 'undefined' && window.innerWidth < 640;
  const dpr = Math.min(window.devicePixelRatio || 1, quality === 'ultra' && !isCompact ? 2 : 1.35);

  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height);
  renderer.setClearColor(bgHex, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = quality === 'ultra';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bgHex);
  if (fogDensity > 0) {
    scene.fog = new THREE.FogExp2(bgHex, fogDensity);
  }

  // Studio environment reflections (gives real-engine PBR gleam on armor, visor, clearcoat, gold)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = quality === 'ultra' ? 0.92 : 0.62;

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 140);

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;

  if (quality === 'ultra') {
    composer = new EffectComposer(renderer);
    composer.setSize(width, height);
    composer.setPixelRatio(dpr);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(64, Math.floor(width / 2)), Math.max(64, Math.floor(height / 2))),
      bloomStrength,
      bloomRadius,
      bloomThreshold
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
  }

  return {
    renderer,
    scene,
    camera,
    render: () => {
      if (composer) composer.render();
      else renderer.render(scene, camera);
    },
    resize: (w: number, h: number) => {
      const safeW = Math.max(120, w);
      const safeH = Math.max(120, h);
      camera.aspect = safeW / safeH;
      camera.updateProjectionMatrix();
      renderer.setSize(safeW, safeH);
      if (composer) composer.setSize(safeW, safeH);
      if (bloomPass) {
        bloomPass.setSize(Math.max(64, Math.floor(safeW / 2)), Math.max(64, Math.floor(safeH / 2)));
      }
    },
    dispose: () => {
      envTex.dispose();
      pmrem.dispose();
      composer?.dispose();
      renderer.dispose();
    },
  };
}

/**
 * Custom GLSL Fresnel Hex-Scan Energy Shield Material for Bosses & Core Forcefields.
 */
export function createFresnelShieldMaterial(colorHex: number): THREE.ShaderMaterial {
  const color = new THREE.Color(colorHex);
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: color },
      uOpacity: { value: 0.44 },
      uFlash: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPosition.xyz);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uFlash;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;
      void main() {
        float fresnel = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewDir))), 2.35);
        float scan = 0.5 + 0.5 * sin(vLocalPos.y * 16.0 - uTime * 4.5);
        float hexGrid = 0.5 + 0.5 * sin(vLocalPos.x * 18.0 + uTime * 1.4) * cos(vLocalPos.z * 18.0 - uTime * 1.4);
        vec3 col = mix(uColor, vec3(1.0, 0.96, 0.9), uFlash * 0.78);
        float alpha = clamp((fresnel * 0.88 + scan * 0.14 + hexGrid * 0.08 + uFlash * 0.45) * uOpacity, 0.0, 0.95);
        gl_FragColor = vec4(col * (1.25 + uFlash * 1.5), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Adds rich 3-point dramatic studio lighting + reflective obsidian pedestal + drifting ambient energy motes.
 */
export function buildCinematicStageEnvironment(
  scene: THREE.Scene,
  accentHex: number,
  secondaryHex: number,
  radius = 6.2
): {
  motes: THREE.Points;
  floorRing: THREE.Mesh;
  updateEnv: (t: number) => void;
} {
  const ambient = new THREE.HemisphereLight(0x94a3b8, 0x090d1c, 0.85);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.8);
  keyLight.position.set(6, 10, 7);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const accentLight = new THREE.PointLight(accentHex, 4.2, 26);
  accentLight.position.set(-4.5, 4.5, 4.5);
  scene.add(accentLight);

  const rimLight = new THREE.PointLight(secondaryHex, 3.2, 24);
  rimLight.position.set(5.5, 3.2, -5.5);
  scene.add(rimLight);

  // Dark obsidian reflective stage floor disc
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.06, 0.24, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x0a1020,
      metalness: 0.65,
      roughness: 0.28,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    })
  );
  floor.position.y = -2.05;
  floor.receiveShadow = true;
  scene.add(floor);

  // Glowing perimeter ring
  const floorRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius - 0.15, 0.045, 12, 96),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    })
  );
  floorRing.rotation.x = Math.PI / 2;
  floorRing.position.y = -1.91;
  scene.add(floorRing);

  // Subtle concentric holographic inner ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.56, 0.02, 8, 72),
    new THREE.MeshStandardMaterial({
      color: secondaryHex,
      emissive: secondaryHex,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.55,
    })
  );
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.y = -1.9;
  scene.add(innerRing);

  // Polar grid lines
  const grid = new THREE.PolarGridHelper(radius - 0.2, 12, 5, 64, accentHex, 0x1e293b);
  grid.position.y = -1.915;
  const gMat = grid.material as THREE.Material;
  gMat.transparent = true;
  gMat.opacity = 0.24;
  scene.add(grid);

  // Floating ambient energy motes (stardust)
  const moteCount = 110;
  const pos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const r = 1.5 + Math.random() * 8.5;
    const ang = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(ang) * r;
    pos[i * 3 + 1] = -1.6 + Math.random() * 6.2;
    pos[i * 3 + 2] = Math.sin(ang) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      color: accentHex,
      size: 0.08,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(motes);

  return {
    motes,
    floorRing,
    updateEnv: (t: number) => {
      motes.rotation.y = t * 0.055;
      motes.position.y = Math.sin(t * 0.7) * 0.14;
      accentLight.intensity = 3.8 + Math.sin(t * 2.1) * 0.55;
    },
  };
}
