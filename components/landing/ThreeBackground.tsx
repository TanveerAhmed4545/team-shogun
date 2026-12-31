"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { onIntroDone } from "@/lib/intro";
import {
  createContactShadow,
  createSamuraiLights,
  createStudioEnvironment,
  dressSamurai,
  loadSurfaceData,
} from "@/lib/samurai/surface";

// ─── Staging: where the samurai stands for each [data-stage] section ───────────
// x = fraction of half the screen width, ry = turn (radians), opacity = how strongly he reads
// dist = camera distance, look = height the camera aims at (0 = middle of the figure),
// solo = 1 when he is the subject of the screen rather than the backdrop
type Pose = { x: number; y: number; z: number; ry: number; opacity: number; dist: number; look: number; solo: number };

const FULL_TURN = Math.PI * 2;
const BACKDROP = { dist: 15, look: 0, solo: 0 };
const CLOSE = { x: 0.36, y: 0, z: 0, opacity: 1, solo: 1 };

const STAGES: Record<string, Omit<Pose, "dist" | "look" | "solo">> = {
  hero:         { x: 0.46,  y: 0,    z: -0.5, ry: -0.4, opacity: 1 },
  marquee:      { x: 0.3,   y: -0.3, z: 0,    ry: 0.3,  opacity: 0.8 },
  services:     { x: 0.66,  y: -0.6, z: -1,   ry: -0.9, opacity: 0.4 },
  process:      { x: 0.66,  y: -0.4, z: -0.5, ry: 0.7,  opacity: 0.4 },
  platforms:    { x: 0.66,  y: -0.6, z: -1,   ry: -0.5, opacity: 0.35 },
  work:         { x: 0.68,  y: -0.5, z: -1,   ry: 0.9,  opacity: 0.3 },
  showcase:     { x: 0.68,  y: -0.5, z: -1,   ry: -0.8, opacity: 0.35 },
  metrics:      { x: 0.68,  y: -0.5, z: -0.5, ry: 0.5,  opacity: 0.35 },
  testimonials: { x: -0.8,  y: -0.5, z: -1,   ry: 0.8,  opacity: 0.4 },
  faq:          { x: 0.8,   y: -0.5, z: -1,   ry: -0.8, opacity: 0.4 },
  contact:      { x: 0,     y: -0.9, z: -2,   ry: 0,    opacity: 0.3 },
};
const POSES: Record<string, Pose> = Object.fromEntries(
  Object.entries(STAGES).map(([name, stage]) => [name, { ...BACKDROP, ...stage }])
);

// The full circle, spread over the "turn" section. at = share of its scroll; equal poses = he holds still.
const HELMET = { ...CLOSE, ry: 0,             dist: 6.6, look: 3.0 };
const ARMOUR = { ...CLOSE, ry: Math.PI,       dist: 9,   look: 1.1 };
const KATANA = { ...CLOSE, ry: Math.PI * 1.5, dist: 10.5, look: -0.3 };
const TURN_KEYS: { at: number; pose: Pose }[] = [
  { at: 0, pose: HELMET },
  { at: 0.25, pose: HELMET },
  { at: 0.42, pose: ARMOUR },
  { at: 0.58, pose: ARMOUR },
  { at: 0.74, pose: KATANA },
  { at: 0.88, pose: KATANA },
  { at: 1, pose: { ...CLOSE, ...BACKDROP, solo: 1, ry: FULL_TURN } },
];

const EMBER_VERTEX = `
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;
  uniform float uTime;
  uniform float uScale;
  varying float vAlpha;
  varying float vWarm;

  void main() {
    vec3 pos = position;
    pos.y = mod(pos.y + uTime * aSpeed + 12.0, 24.0) - 12.0;
    pos.x += sin(uTime * 0.4 + aSeed * 20.0) * 0.6;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uScale * (14.0 / -mv.z);
    float twinkle = 0.6 + 0.4 * sin(uTime * 2.0 + aSeed * 40.0);
    vAlpha = twinkle * smoothstep(12.0, 6.0, abs(pos.y));
    vWarm = step(0.82, aSeed);
  }
`;

const EMBER_FRAGMENT = `
  varying float vAlpha;
  varying float vWarm;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float glow = pow(max(1.0 - d, 0.0), 2.0);
    vec3 color = mix(vec3(0.20, 0.90, 0.64), vec3(1.0, 0.68, 0.30), vWarm);
    gl_FragColor = vec4(color, glow * vAlpha * 0.85);
  }
`;

// Soft rising-sun halo and ensō ring behind the figure
const HALO_FRAGMENT = `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float glow = pow(max(1.0 - r, 0.0), 2.2) * 0.42;
    float angle = atan(p.y, p.x);
    float brush = 0.35 + 0.65 * smoothstep(-1.0, 1.0, sin(angle + uTime * 0.25));
    float ring = smoothstep(0.014, 0.0, abs(r - 0.74)) * 0.5 * brush;
    gl_FragColor = vec4(0.06, 0.73, 0.51, (glow + ring) * uOpacity);
  }
`;

const HALO_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

type ScanUniforms = { uScan: { value: number } };

// Adds the materialise scan (and, for solid armour, an emerald edge light) on top of a material
function addScan(material: THREE.Material, uniforms: ScanUniforms, ghost: boolean) {
  const surface = material.onBeforeCompile.bind(material);
  const surfaceKey = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    surface(shader, renderer);
    shader.uniforms.uScan = uniforms.uScan;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vScanY;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvScanY = (modelMatrix * vec4(transformed, 1.0)).y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uScan;\nvarying float vScanY;")
      .replace(
        "#include <opaque_fragment>",
        ghost
          ? "if (vScanY < uScan || vScanY > uScan + 1.6) discard;\n#include <opaque_fragment>"
          : `if (vScanY > uScan) discard;
             float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
             outgoingLight += vec3(0.05, 0.85, 0.55) * rim * 0.16;
             outgoingLight += vec3(0.1, 1.0, 0.65) * smoothstep(uScan - 0.35, uScan, vScanY) * 2.0;
             #include <opaque_fragment>`
      );
  };
  material.customProgramCacheKey = () => (ghost ? "scan-ghost" : "scan-solid:" + surfaceKey);
}

export default function ThreeBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the page stays readable on its dark background
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 15);

    const envTexture = createStudioEnvironment(renderer);
    scene.environment = envTexture;
    scene.environmentIntensity = 0.75;

    // ─── Figure ───────────────────────────────────────────────────────────
    const stage = new THREE.Group(); // scroll position
    const turntable = new THREE.Group(); // scroll turn + pointer
    stage.add(turntable);
    scene.add(stage);

    const haloUniforms = { uTime: { value: 0 }, uOpacity: { value: 0 } };
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 13),
      new THREE.ShaderMaterial({
        uniforms: haloUniforms,
        vertexShader: HALO_VERTEX,
        fragmentShader: HALO_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.position.set(0, 0.9, -3);
    stage.add(halo);

    const HEIGHT = 8.4;
    // Lights travel with him, so his shadows stay put while the page scrolls
    stage.add(createSamuraiLights(HEIGHT, 0x4fe8b4, isMobile ? 1024 : 2048));
    const ground = createContactShadow(7);
    stage.add(ground);
    const scan: ScanUniforms = { uScan: { value: -10 } };
    const ghostMaterial = new THREE.MeshBasicMaterial({ color: 0x34f5b0, wireframe: true, transparent: true, opacity: 0.3 });
    addScan(ghostMaterial, scan, true);
    const ghosts: THREE.Object3D[] = [];

    let disposed = false;
    let loaded = false;
    let introStarted = false;
    let introTime = 0;
    const stopListening = onIntroDone(() => (introStarted = true));

    Promise.all([new GLTFLoader().loadAsync("/shadowflame_samurai.glb"), loadSurfaceData()])
      .then(([gltf, surface]) => {
        if (disposed) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const scale = HEIGHT / Math.max(size.x, size.y, size.z);
        model.scale.setScalar(scale);
        model.position.copy(center).multiplyScalar(-scale);
        // Turn him around his body, not around the middle of body plus outstretched sword
        model.updateMatrixWorld(true);
        model.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material.name === "armor_mat") {
            const body = new THREE.Box3().setFromObject(child).getCenter(new THREE.Vector3());
            model.position.x -= body.x;
            model.position.z -= body.z;
          }
        });
        ground.position.y = (-size.y * scale) / 2 + 0.02;

        dressSamurai(model, surface).forEach((mesh) => {
          addScan(mesh.material as THREE.Material, scan, false);

          let ghost: THREE.Mesh;
          if (mesh instanceof THREE.SkinnedMesh) {
            const skinned = new THREE.SkinnedMesh(mesh.geometry, ghostMaterial);
            skinned.bind(mesh.skeleton, mesh.bindMatrix);
            ghost = skinned;
          } else {
            ghost = new THREE.Mesh(mesh.geometry, ghostMaterial);
          }
          ghost.position.copy(mesh.position);
          ghost.quaternion.copy(mesh.quaternion);
          ghost.scale.copy(mesh.scale);
          ghost.frustumCulled = false;
          mesh.parent?.add(ghost);
          ghosts.push(ghost);
        });

        turntable.add(model);
        loaded = true;
        if (reduceMotion) draw(0);
      })
      .catch((error) => console.warn("Could not load the samurai model", error));

    // ─── Embers ───────────────────────────────────────────────────────────
    const count = isMobile ? 160 : 380;
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions.set([(Math.random() - 0.5) * 30, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 12 - 2], i * 3);
      speeds[i] = 0.15 + Math.random() * 0.55;
      sizes[i] = Math.random() < 0.06 ? 11 + Math.random() * 7 : 2.5 + Math.random() * 4;
      seeds[i] = Math.random();
    }
    const emberGeometry = new THREE.BufferGeometry();
    emberGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    emberGeometry.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));
    emberGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    emberGeometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    const emberUniforms = { uTime: { value: 0 }, uScale: { value: 1 } };
    const embers = new THREE.Points(
      emberGeometry,
      new THREE.ShaderMaterial({
        uniforms: emberUniforms,
        vertexShader: EMBER_VERTEX,
        fragmentShader: EMBER_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    embers.frustumCulled = false;
    scene.add(embers);

    // ─── Scroll staging ───────────────────────────────────────────────────
    let anchors: { top: number; pose: Pose }[] = [];
    const measure = () => {
      // After the turn section every pose is a full circle further on, so he never spins back
      let turned = 0;
      anchors = Array.from(document.querySelectorAll<HTMLElement>("[data-stage]")).flatMap((el) => {
        const { top, height } = el.getBoundingClientRect();
        const start = top + window.scrollY;
        if (el.dataset.stage === "turn") {
          turned = FULL_TURN;
          return TURN_KEYS.map(({ at, pose }) => ({ top: start + at * (height - window.innerHeight), pose }));
        }
        const pose = POSES[el.dataset.stage!] ?? POSES.hero;
        return [{ top: start, pose: { ...pose, ry: pose.ry + turned } }];
      });
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      anchors.forEach((a) => (a.top = Math.min(a.top, maxScroll)));
    };

    const target: Pose = { ...POSES.hero };
    const readTarget = () => {
      if (!anchors.length) return;
      const y = window.scrollY;
      let i = 0;
      while (i < anchors.length - 1 && y >= anchors[i + 1].top) i++;
      const from = anchors[i];
      const to = anchors[Math.min(i + 1, anchors.length - 1)];
      const t = THREE.MathUtils.smoothstep(y, from.top, to.top > from.top ? to.top : from.top + 1);
      (Object.keys(target) as (keyof Pose)[]).forEach((k) => {
        target[k] = THREE.MathUtils.lerp(from.pose[k], to.pose[k], t);
      });
    };

    const current: Pose = { ...POSES.hero };
    const pointer = new THREE.Vector2();
    const smoothed = new THREE.Vector2();
    const handlePointer = (e: PointerEvent) => {
      pointer.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    };
    if (!reduceMotion) window.addEventListener("pointermove", handlePointer, { passive: true });

    // ─── Drag to turn (hero and turn sections) ────────────────────────────
    let spin = 0;
    let velocity = 0;
    let drag: { id: number; x: number; y: number; active: boolean } | null = null;
    let returning = false;

    const canGrab = (e: PointerEvent) => {
      const el = e.target as Element;
      if (!el.closest('[data-stage="hero"], [data-stage="turn"]') || el.closest("a, button, input, textarea, select")) return false;
      // a mouse has to be over the figure; a finger can swipe sideways anywhere
      if (e.pointerType !== "mouse" || current.solo > 0.5) return true;
      return e.clientX > window.innerWidth * 0.55;
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !canGrab(e)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
      velocity = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !drag) document.body.style.cursor = canGrab(e) ? "grab" : "";
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!drag.active) {
        const dy = e.clientY - drag.y;
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return;
        drag.active = true;
        returning = false;
        document.body.style.cursor = "grabbing";
        document.body.style.userSelect = "none";
        window.getSelection()?.removeAllRanges();
      }
      const turn = (dx / window.innerWidth) * FULL_TURN;
      spin += turn;
      velocity = turn * 30;
      drag.x = e.clientX;
      if (reduceMotion) draw(0);
    };
    const onUp = () => {
      drag = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    // scrolling hands him back to the page
    const onScroll = () => {
      if (!drag) returning = true;
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("scroll", onScroll, { passive: true });

    let elapsed = 0;
    function draw(delta: number) {
      elapsed += delta;
      readTarget();
      const ease = reduceMotion ? 1 : 1 - Math.exp(-delta * 4);
      (Object.keys(current) as (keyof Pose)[]).forEach((k) => {
        current[k] += (target[k] - current[k]) * ease;
      });
      smoothed.lerp(pointer, ease);

      if (!drag) {
        spin += velocity * delta; // a flick keeps him turning for a moment
        velocity *= Math.exp(-delta * 4);
        if (returning) spin += (Math.round(spin / FULL_TURN) * FULL_TURN - spin) * ease;
      }

      // Phones: as a backdrop he sits centred and quiet; as the subject he stands above the text
      const backdrop = isMobile ? 1 - current.solo : 0;
      const phoneSolo = isMobile ? current.solo : 0;
      const dist = current.dist * (1 + phoneSolo * 0.55);
      const look = current.look - phoneSolo * dist * 0.07;

      const halfWidth = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist * camera.aspect;
      const x = isMobile ? 0 : current.x * halfWidth;
      const float = reduceMotion ? 0 : Math.sin(elapsed * 0.9) * 0.07 * (1 - current.solo * 0.7);
      stage.position.set(x, current.y + backdrop * 1.4 + float, current.z - backdrop * 3);
      turntable.rotation.set(smoothed.y * 0.08 * (1 - current.solo), current.ry + spin + smoothed.x * 0.45 * (1 - current.solo * 0.6), 0);
      container!.style.opacity = String(current.opacity * (1 - backdrop * 0.45));

      camera.position.set(smoothed.x * 0.5, look - smoothed.y * 0.3, dist);
      camera.lookAt(0, look, 0);

      if (loaded && (introStarted || reduceMotion)) introTime += delta;
      const progress = reduceMotion ? 1 : Math.min(introTime / 2.4, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      // the scan sweeps from below the feet to above the helmet, in world space
      scan.uScan.value = stage.position.y - HEIGHT / 2 - 0.6 + eased * (HEIGHT + 2);
      if (progress === 1) {
        scan.uScan.value = 100;
        ghosts.forEach((g) => (g.visible = false));
      }
      (ground.material as THREE.MeshBasicMaterial).opacity = eased;
      haloUniforms.uOpacity.value = eased * (1 - current.solo * 0.6);
      haloUniforms.uTime.value = elapsed;
      emberUniforms.uTime.value = elapsed;

      renderer.render(scene, camera);
    }

    const resize = () => {
      isMobile = window.innerWidth < 768;
      const ratio = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75);
      renderer.setPixelRatio(ratio);
      renderer.setSize(window.innerWidth, window.innerHeight);
      emberUniforms.uScale.value = ratio;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      measure();
      if (reduceMotion) draw(0);
    };
    resize();
    window.addEventListener("resize", resize);

    const bodyObserver = new ResizeObserver(() => {
      measure();
      if (reduceMotion) draw(0);
    });
    bodyObserver.observe(document.body);

    const clock = new THREE.Timer();
    clock.connect(document); // no time jump after the tab was hidden
    const redrawOnScroll = () => draw(0);
    if (reduceMotion) {
      window.addEventListener("scroll", redrawOnScroll, { passive: true });
    } else {
      renderer.setAnimationLoop((time) => {
        clock.update(time);
        draw(Math.min(clock.getDelta(), 0.05));
      });
    }

    return () => {
      disposed = true;
      stopListening();
      renderer.setAnimationLoop(null);
      clock.dispose();
      bodyObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", redrawOnScroll);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll);
      onUp();
      (ground.material as THREE.MeshBasicMaterial).map?.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.DirectionalLight) object.dispose();
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          object.geometry.dispose();
          (object.material as THREE.Material).dispose();
        }
      });
      ghostMaterial.dispose();
      envTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#020403]">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
