// Pre-computes surface data for the samurai model, so the browser does not have to.
// For every vertex: how open it is (ambient occlusion) and how sharp an outer edge it sits on.
// Run again after changing the model:  node scripts/bake-samurai.mjs
import { readFileSync, writeFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const RAYS = 96;
const root = new URL("../public/", import.meta.url);

globalThis.self = globalThis;
const file = readFileSync(new URL("shadowflame_samurai.glb", root));
const gltf = await new Promise((resolve, reject) =>
  new GLTFLoader().parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "", resolve, reject)
);
gltf.scene.updateMatrixWorld(true);

const meshes = [];
gltf.scene.traverse((o) => o.isMesh && meshes.push(o));

// ─── Posed vertices and triangles of the whole figure ─────────────────────────
const bounds = new THREE.Box3();
const parts = meshes.map((mesh) => {
  mesh.skeleton?.update();
  const count = mesh.geometry.attributes.position.count;
  const points = [];
  for (let i = 0; i < count; i++) {
    const p = mesh.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
    bounds.expandByPoint(p);
    points.push(p);
  }
  const index = mesh.geometry.index ? Array.from(mesh.geometry.index.array) : points.map((_, i) => i);
  return { mesh, points, index };
});
const height = bounds.getSize(new THREE.Vector3()).y;
const reach = height * 0.07; // how far away something can be and still shade a point

const triangles = [];
for (const { points, index } of parts) {
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [points[index[i]], points[index[i + 1]], points[index[i + 2]]];
    triangles.push({ a, b, c, mid: new THREE.Vector3().add(a).add(b).add(c).divideScalar(3) });
  }
}

// ─── Bounding volume tree for fast ray tests ──────────────────────────────────
function build(list) {
  const box = new THREE.Box3();
  for (const t of list) box.expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c);
  if (list.length <= 6) return { box, list };
  const size = box.getSize(new THREE.Vector3());
  const axis = size.x > size.y && size.x > size.z ? "x" : size.y > size.z ? "y" : "z";
  list.sort((p, q) => p.mid[axis] - q.mid[axis]);
  const half = list.length >> 1;
  return { box, left: build(list.slice(0, half)), right: build(list.slice(half)) };
}
const tree = build(triangles);

const hit = new THREE.Vector3();
function nearest(ray, node, best) {
  if (!ray.intersectBox(node.box, hit)) return best;
  if (!node.box.containsPoint(ray.origin) && hit.distanceTo(ray.origin) >= best) return best;
  if (node.list) {
    for (const t of node.list) {
      if (ray.intersectTriangle(t.a, t.b, t.c, false, hit)) best = Math.min(best, hit.distanceTo(ray.origin));
    }
    return best;
  }
  return nearest(ray, node.right, nearest(ray, node.left, best));
}

// ─── Per-vertex bake ──────────────────────────────────────────────────────────
const ray = new THREE.Ray();
const chunks = [];
const table = {};
let offset = 0;

for (const { mesh, points, index } of parts) {
  // Vertices split along hard edges are welded back together for normals and sharpness
  const keys = points.map((p) => p.toArray().map((v) => Math.round((v / height) * 20000)).join(","));
  const welded = new Map();
  const get = (k) => welded.get(k) ?? welded.set(k, { n: new THREE.Vector3(), near: new Set() }).get(k);
  for (let i = 0; i < index.length; i += 3) {
    const ids = [index[i], index[i + 1], index[i + 2]];
    const [a, b, c] = ids.map((v) => points[v]);
    const n = new THREE.Vector3().subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b));
    ids.forEach((v, k) => {
      const w = get(keys[v]);
      w.n.add(n);
      w.near.add(ids[(k + 1) % 3]).add(ids[(k + 2) % 3]);
    });
  }

  const data = new Uint8Array(points.length * 2);
  const done = new Map();
  points.forEach((p, i) => {
    let value = done.get(keys[i]);
    if (!value) {
      const w = get(keys[i]);
      const n = w.n.clone().normalize();

      // Sharpness: neighbours falling away below the surface mean an outer edge
      let fall = 0;
      for (const j of w.near) fall -= n.dot(new THREE.Vector3().subVectors(points[j], p).normalize());
      const edge = w.near.size ? THREE.MathUtils.clamp((fall / w.near.size) * 2.2, 0, 1) : 0;

      // Occlusion: share of the hemisphere that is blocked, nearer blockers counting more
      const side = new THREE.Vector3(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize();
      const up = new THREE.Vector3().crossVectors(n, side);
      let blocked = 0;
      for (let r = 0; r < RAYS; r++) {
        const u = (r + 0.5) / RAYS;
        const phi = r * 2.399963;
        const s = Math.sqrt(u);
        ray.direction.set(0, 0, 0)
          .addScaledVector(side, Math.cos(phi) * s)
          .addScaledVector(up, Math.sin(phi) * s)
          .addScaledVector(n, Math.sqrt(1 - u));
        ray.origin.copy(p).addScaledVector(n, height * 0.0015);
        const d = nearest(ray, tree, reach);
        if (d < reach) blocked += 1 - d / reach;
      }
      value = [Math.round((1 - blocked / RAYS) * 255), Math.round(edge * 255)];
      done.set(keys[i], value);
    }
    data.set(value, i * 2);
  });

  // material name + vertex count identifies a mesh in the browser too
  table[`${mesh.material.name}:${points.length}`] = offset;
  chunks.push(data);
  offset += data.length;
  console.log("baked", mesh.name, points.length);
}

let header = JSON.stringify(table);
const length = Buffer.alloc(4);
length.writeUInt32LE(Buffer.byteLength(header));
writeFileSync(new URL("samurai-surface.bin", root), Buffer.concat([length, Buffer.from(header), ...chunks]));
console.log("written", offset, "bytes of surface data");
