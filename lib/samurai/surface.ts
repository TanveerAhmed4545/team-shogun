// Surfaces, lighting and shadows for the samurai. The model ships without textures, so
// lacquer, cloth and metal are generated in the shader, guided by data pre-computed from
// the mesh (scripts/bake-samurai.mjs): crevice shading and worn outer edges.
import * as THREE from "three";

// ─── Finishes ────────────────────────────────────────────────────────────────
const PATTERN = { lacquer: 0, cloth: 1, metal: 2, blade: 3, leather: 4 } as const;

type Finish = {
  pattern: keyof typeof PATTERN;
  color: number;
  wearColor: number; // what shows through where edges are rubbed
  wear: number;
  metalness: number;
  roughness: number;
  clearcoat?: number;
  sheen?: number;
  sheenColor?: number;
};

const LACQUER: Finish = { pattern: "lacquer", color: 0x0f1112, wearColor: 0x8a5a3c, wear: 0.75, metalness: 0.12, roughness: 0.55, clearcoat: 0.65 };

const FINISHES: Record<string, Finish> = {
  armor_mat: LACQUER,
  top_mat: { ...LACQUER, color: 0x121415, wearColor: 0x7d7268, wear: 0.6 }, // helmet and shoulders
  body_mat: { pattern: "cloth", color: 0x1b2438, wearColor: 0x56607a, wear: 0.35, metalness: 0, roughness: 0.92, sheen: 0.6, sheenColor: 0x4a5a8c },
  legs_mat: { pattern: "cloth", color: 0x1d2029, wearColor: 0x3c3d46, wear: 0.2, metalness: 0.05, roughness: 0.85, sheen: 0.45, sheenColor: 0x555a6e },
  details_mat: { pattern: "metal", color: 0x4e3c22, wearColor: 0xb8955a, wear: 0.75, metalness: 0.9, roughness: 0.55 }, // aged bronze trim
  weapon_mat: { pattern: "blade", color: 0xc9d1d6, wearColor: 0xf2f5f7, wear: 0.4, metalness: 1, roughness: 0.2 },
};
// Scabbard, gourd and straps share the blade's material slot in the model
const GEAR: Finish = { pattern: "leather", color: 0x3a120d, wearColor: 0x9a6a48, wear: 0.7, metalness: 0.1, roughness: 0.46, clearcoat: 0.6 };

// ─── Shader ──────────────────────────────────────────────────────────────────
const NOISE = `
  uniform float uPattern;
  uniform float uWear;
  uniform vec3 uWearColor;
  varying vec3 vRest;
  varying vec2 vBake;
  float sHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float sNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(sHash(i), sHash(i + vec3(1, 0, 0)), f.x), mix(sHash(i + vec3(0, 1, 0)), sHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(sHash(i + vec3(0, 0, 1)), sHash(i + vec3(1, 0, 1)), f.x), mix(sHash(i + vec3(0, 1, 1)), sHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  // 1 while a detail of this frequency is big enough on screen to draw, 0 before it shimmers
  float sVisible(float frequency) {
    return 1.0 - smoothstep(0.25, 0.7, length(fwidth(vRest)) * frequency);
  }
`;

const SURFACE = `#include <color_fragment>
  float sBroad = sNoise(vRest * 2.3);
  float sMid = sNoise(vRest * 9.0);
  float sFine = sNoise(vRest * 34.0);
  float sCavity = 1.0 - vBake.x;
  float sRub = smoothstep(0.32, 0.7, vBake.y + (sMid - 0.5) * 0.55 + (sFine - 0.5) * 0.35) * uWear;
  float sScratch = smoothstep(0.78, 0.9, sNoise(vec3(vRest.x * 4.0 + vRest.y * 22.0, vRest.y * 3.0, vRest.z * 14.0))) * sVisible(22.0);
  float sHeight = 0.0;
  float sRough = (sBroad - 0.5) * 0.28;

  if (uPattern < 0.5) {          // lacquer: hand-brushed layers, scratches
    sHeight = sMid * 0.006 + sFine * 0.0022 * sVisible(34.0);
    sRough += sScratch * 0.25;
  } else if (uPattern < 1.5) {   // cloth: woven threads
    float weave = sin((vRest.x + vRest.z) * 95.0) * sin(vRest.y * 95.0);
    sHeight = weave * 0.006 * sVisible(30.0) + sMid * 0.012;
    diffuseColor.rgb *= 1.0 + weave * 0.22 * sVisible(30.0) + (sBroad - 0.5) * 0.45;
  } else if (uPattern < 2.5) {   // bronze: hammered, darkened in the hollows
    sHeight = sNoise(vRest * 8.0) * 0.006 * sVisible(8.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.075, 0.055), smoothstep(0.55, 0.9, sBroad + sCavity * 0.6) * 0.6);
  } else if (uPattern < 3.5) {   // steel: brushed along the blade, wavy temper line
    float brush = sNoise(vec3(vRest.x * 60.0, vRest.y * 60.0, vRest.z * 3.0));
    sRough = (brush - 0.5) * 0.16 * sVisible(40.0);
    diffuseColor.rgb *= 0.92 + 0.16 * sNoise(vRest * 6.0 + sin(vRest.x * 26.0) * 0.6);
  } else {                       // leather and wood: grain
    sHeight = sNoise(vRest * 26.0) * 0.008 * sVisible(26.0) + sMid * 0.006;
    diffuseColor.rgb *= 0.8 + 0.4 * sBroad;
  }

  diffuseColor.rgb *= 1.0 + (sFine - 0.5) * 0.18 * sVisible(34.0);
  diffuseColor.rgb = mix(diffuseColor.rgb, uWearColor, max(sRub, sScratch * uWear * step(uPattern, 0.5) * 0.35));
  // grime settles where the surface is enclosed
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.022, 0.016, 0.011), smoothstep(0.18, 0.75, sCavity + (sMid - 0.5) * 0.3) * 0.65);
  sRough += smoothstep(0.2, 0.7, sCavity) * 0.25;
`;

function surfaceShader(finish: Finish) {
  return (shader: THREE.WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uPattern = { value: PATTERN[finish.pattern] };
    shader.uniforms.uWear = { value: finish.wear };
    shader.uniforms.uWearColor = { value: new THREE.Color(finish.wearColor) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aRest;\nattribute vec2 aBake;\nvarying vec3 vRest;\nvarying vec2 vBake;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvRest = aRest;\nvBake = aBake;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\n" + NOISE)
      .replace("#include <color_fragment>", SURFACE)
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + sRough - sRub * 0.15, 0.08, 1.0);"
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
         if (uPattern < 0.5) metalnessFactor = mix(metalnessFactor, 0.85, sRub);`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
         {
           vec3 dpdx = dFdx(-vViewPosition), dpdy = dFdy(-vViewPosition);
           vec3 r1 = cross(dpdy, normal), r2 = cross(normal, dpdx);
           float det = dot(dpdx, r1) * faceDirection;
           vec3 grad = sign(det) * (dFdx(sHeight) * r1 + dFdy(sHeight) * r2);
           normal = normalize(abs(det) * normal - grad);
         }`
      )
      .replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>
         float sOpen = vBake.x * vBake.x;
         reflectedLight.indirectDiffuse *= sOpen;
         reflectedLight.indirectSpecular *= mix(1.0, sOpen, 0.85);
         reflectedLight.directDiffuse *= mix(1.0, sOpen, 0.45);
         reflectedLight.directSpecular *= mix(1.0, sOpen, 0.6);
         #ifdef USE_CLEARCOAT
           clearcoatSpecularIndirect *= sOpen;
         #endif`
      );
  };
}

// ─── Dressing the model ──────────────────────────────────────────────────────
export type SurfaceData = { table: Record<string, number>; bytes: Uint8Array };

export async function loadSurfaceData(url = "/samurai-surface.bin"): Promise<SurfaceData | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const buffer = await response.arrayBuffer();
    const length = new DataView(buffer).getUint32(0, true);
    const table = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
    return { table, bytes: new Uint8Array(buffer, 4 + length) };
  } catch {
    return null; // the figure still renders, only without crevice shading and edge wear
  }
}

/**
 * Gives every mesh of the model its finish. Call once, after the model has been scaled
 * and centred and before it is added to a moving parent.
 */
export function dressSamurai(model: THREE.Object3D, data: SurfaceData | null) {
  const meshes: THREE.Mesh[] = [];
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) meshes.push(child);
  });
  model.updateMatrixWorld(true);
  const point = new THREE.Vector3();

  meshes.forEach((mesh) => {
    const geometry = mesh.geometry as THREE.BufferGeometry;
    const count = geometry.attributes.position.count;
    const source = mesh.material as THREE.Material;
    const name = source.name;

    // Posed position of every vertex: patterns have the same size on every part and follow the figure
    if (mesh instanceof THREE.SkinnedMesh) mesh.skeleton.update();
    const rest = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).toArray(rest, i * 3);
    }
    geometry.setAttribute("aRest", new THREE.BufferAttribute(rest, 3));

    const offset = data?.table[`${name}:${count}`];
    const bake =
      offset === undefined
        ? new Uint8Array(count * 2).map((_, i) => (i % 2 ? 0 : 255))
        : data!.bytes.slice(offset, offset + count * 2);
    geometry.setAttribute("aBake", new THREE.BufferAttribute(bake, 2, true));

    const finish = name === "weapon_mat" && !mesh.name.startsWith("katana") ? GEAR : FINISHES[name] ?? LACQUER;
    const material = new THREE.MeshPhysicalMaterial({
      color: finish.color,
      metalness: finish.metalness,
      roughness: finish.roughness,
      clearcoat: finish.clearcoat ?? 0,
      clearcoatRoughness: 0.3,
      sheen: finish.sheen ?? 0,
      sheenColor: finish.sheenColor ?? 0,
      sheenRoughness: 0.5,
      side: THREE.DoubleSide,
    });
    material.onBeforeCompile = surfaceShader(finish);
    material.customProgramCacheKey = () => "samurai-surface";

    source.dispose();
    mesh.material = material;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });

  return meshes;
}

// ─── Light ───────────────────────────────────────────────────────────────────
/** A photo studio to reflect: soft boxes give lacquer and steel their long highlights. */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x26282b);
  const panel = (w: number, h: number, strength: number, color: number, x: number, y: number, z: number) => {
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    material.color.multiplyScalar(strength);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  panel(5, 9, 4, 0xfff4e4, -7, 3, 5); // key box
  panel(1.2, 10, 5, 0xffffff, 8, 1, -3); // strip behind
  panel(1.2, 10, 3, 0xdfe8ff, -8, 1, -5);
  panel(10, 10, 1.4, 0xffffff, 0, 10, 0); // ceiling
  panel(14, 6, 0.55, 0xd9d4c8, 0, -7, 3); // floor bounce
  panel(6, 4, 0.8, 0xffffff, 1, 1, 10); // front fill

  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(studio, 0.02).texture;
  pmrem.dispose();
  studio.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      (object.material as THREE.Material).dispose();
    }
  });
  return texture;
}

/** Key, rim and fill. Add the returned group to whatever moves the figure, so shadows follow him. */
export function createSamuraiLights(height: number, rimColor: number, shadowSize: number) {
  const group = new THREE.Group();
  const key = new THREE.DirectionalLight(0xfff0dc, 2.8);
  key.position.set(-5, 7, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.radius = 3;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  const half = height * 0.68;
  Object.assign(key.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 30 });

  const rim = new THREE.DirectionalLight(rimColor, 2.6);
  rim.position.set(6, 3, -6);
  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.6);
  fill.position.set(-7, 0, -4);

  group.add(key, key.target, rim, fill);
  return group;
}

/** Soft ink-coloured shadow under the feet. */
export function createContactShadow(width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "rgba(8,8,10,0.7)");
  gradient.addColorStop(0.45, "rgba(8,8,10,0.3)");
  gradient.addColorStop(1, "rgba(8,8,10,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(canvas);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, width * 0.6),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}
