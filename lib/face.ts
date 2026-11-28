import { Box3, Mesh, MeshStandardMaterial, Object3D, Raycaster, Vector3 } from "three";

type Spot = { x: number; y: number; z: number; r: number };

/** A cute decoration, in the local space of the model part (node) it sits on. */
export type Decoration = {
  kind: "eye" | "cheek";
  node: string;
  position: [number, number, number];
  radius: number;
};

/** Brightness band of the pupils in the Cube Pets palette texture. */
const PUPIL = [0.27, 0.36];

const cache = new WeakMap<Object3D, Decoration[]>();

type Sampler = (u: number, v: number) => number; // luma 0..1

function textureSampler(mesh: Mesh): Sampler | null {
  const map = (mesh.material as MeshStandardMaterial).map;
  const img = map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  if (!img || !img.width) return null;
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, img.width, img.height);
  const flip = map!.flipY;
  return (u, v) => {
    u = ((u % 1) + 1) % 1;
    v = ((v % 1) + 1) % 1;
    const x = Math.min(width - 1, Math.floor(u * width));
    const y = Math.min(height - 1, Math.floor((flip ? 1 - v : v) * height));
    const i = (y * width + x) * 4;
    return (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
  };
}

/**
 * Find the eyes on the front (+Z) of a model by shooting a grid of rays at
 * it and looking for dark texels (pupils) in the upper part of the body.
 * Cheeks go just below and outside the eyes. Falls back to a sensible guess.
 */
export function analyzeFace(scene: Object3D): Decoration[] {
  const hit = cache.get(scene);
  if (hit) return hit;

  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene);
  const size = box.getSize(new Vector3());
  const meshes: Mesh[] = [];
  scene.traverse((o) => (o as Mesh).isMesh && meshes.push(o as Mesh));
  const samplers = new Map<Mesh, Sampler | null>();
  const sample = (m: Mesh, u: number, v: number) => {
    if (!samplers.has(m)) samplers.set(m, textureSampler(m));
    return samplers.get(m)?.(u, v);
  };

  const ray = new Raycaster();
  const dir = new Vector3(0, 0, -1);
  const N = 56;
  const cx = (box.min.x + box.max.x) / 2;
  const hitAt = (x: number, y: number) => {
    ray.set(new Vector3(x, y, box.max.z + 1), dir);
    return ray.intersectObjects(meshes, false)[0];
  };

  // 1. Scan the front of the upper body: which grid cells are dark (pupil-ish)?
  const cell = { x: (size.x * 0.9) / (N - 1), y: (size.y * 0.75) / (N - 1) };
  const grid: (Vector3 | null)[][] = [];
  for (let iy = 0; iy < N; iy++) {
    const row: (Vector3 | null)[] = [];
    const y = box.min.y + size.y * 0.25 + iy * cell.y;
    for (let ix = 0; ix < N; ix++) {
      const x = box.min.x + size.x * 0.05 + ix * cell.x;
      const h = hitAt(x, y);
      const l = h?.uv ? sample(h.object as Mesh, h.uv.x, h.uv.y) : undefined;
      row.push(l !== undefined && l > PUPIL[0] && l < PUPIL[1] ? h!.point.clone() : null);
    }
    grid.push(row);
  }

  // 2. Group dark cells into connected blobs.
  type Blob = { pts: Vector3[]; c: Vector3; w: number; h: number };
  const seen = new Set<number>();
  const blobs: Blob[] = [];
  for (let iy = 0; iy < N; iy++) {
    for (let ix = 0; ix < N; ix++) {
      if (!grid[iy][ix] || seen.has(iy * N + ix)) continue;
      const pts: Vector3[] = [];
      const stack = [[ix, iy]];
      seen.add(iy * N + ix);
      while (stack.length) {
        const [x, y] = stack.pop()!;
        pts.push(grid[y][x]!);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= N || ny >= N || !grid[ny][nx] || seen.has(ny * N + nx)) continue;
          seen.add(ny * N + nx);
          stack.push([nx, ny]);
        }
      }
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const c = pts.reduce((a, p) => a.add(p), new Vector3()).divideScalar(pts.length);
      blobs.push({ pts, c, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) });
    }
  }

  // 3. Eyes = the most symmetric pair of small, roundish blobs (prefer higher).
  const small = blobs.filter(
    (b) => b.pts.length >= 3 && b.pts.length < N * N * 0.03 && b.w < size.x * 0.3 && b.h < size.y * 0.25,
  );
  let best: [Blob, Blob] | null = null as [Blob, Blob] | null;
  let bestScore = Infinity;
  for (const a of small) {
    for (const b of small) {
      if (a.c.x - cx >= 0 || b.c.x - cx <= 0) continue; // a left, b right
      const mirror = Math.abs(a.c.x - cx + (b.c.x - cx)) / size.x;
      const level = Math.abs(a.c.y - b.c.y) / size.y;
      const sizeDiff = Math.abs(a.pts.length - b.pts.length) / Math.max(a.pts.length, b.pts.length);
      const gap = (b.c.x - a.c.x) / size.x; // eyes are apart, not touching
      if (gap < 0.15) continue;
      const score = mirror * 3 + level * 3 + sizeDiff - (a.c.y - box.min.y) / size.y * 0.3;
      if (score < bestScore) {
        bestScore = score;
        best = [a, b];
      }
    }
  }

  // Fallback A: a symmetric pair of bigger blobs (e.g. panda eye patches).
  if (!best) {
    for (const a of blobs) {
      for (const b of blobs) {
        if (a.c.x - cx >= 0 || b.c.x - cx <= 0) continue;
        const mirror = Math.abs(a.c.x - cx + (b.c.x - cx)) / size.x;
        const level = Math.abs(a.c.y - b.c.y) / size.y;
        if (mirror < 0.05 && level < 0.05 && (b.c.x - a.c.x) / size.x > 0.2 && a.c.y > box.min.y + size.y * 0.4 && a.c.y < box.min.y + size.y * 0.82) {
          // The pupil is the part of the patch closest to its middle.
          const pupil = (blob: Blob): Blob => {
            const near = blob.pts.filter((p) => Math.hypot(p.x - blob.c.x, p.y - blob.c.y) < Math.max(blob.w, blob.h) * 0.3);
            if (near.length < 2) return blob;
            const c = near.reduce((acc, p) => acc.add(p), new Vector3()).divideScalar(near.length);
            return { pts: near, c, w: blob.w * 0.4, h: blob.h * 0.4 };
          };
          best = [pupil(a), pupil(b)];
        }
      }
    }
  }
  // Fallback B: eyes merged with a nose / brow band into one central blob:
  // split it, dropping the middle strip and the lower part.
  if (!best) {
    const wide = blobs
      .filter((b) => b.w > size.x * 0.2 && Math.abs(b.c.x - cx) < size.x * 0.08)
      .sort((p, q) => q.pts.length - p.pts.length)[0];
    if (wide) {
      const top = Math.max(...wide.pts.map((p) => p.y));
      const upper = wide.pts.filter((p) => top - p.y < Math.max(wide.h * 0.6, cell.y * 3));
      const half = (side: number): Blob | null => {
        const pts = upper.filter((p) => (p.x - cx) * side > size.x * 0.07);
        if (pts.length < 2) return null;
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
        const c = pts.reduce((a, p) => a.add(p), new Vector3()).divideScalar(pts.length);
        return { pts, c, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      };
      const l = half(-1), r = half(1);
      if (l && r) best = [l, r];
    }
  }

  const maxR = size.x * 0.085;
  const eyes: Spot[] = best
    ? best.map((b) => ({ x: b.c.x, y: b.c.y, z: b.c.z, r: Math.min(Math.max(b.w, b.h, cell.x * 2) / 2, maxR) }))
    : [];

  let cheeks: Spot[];
  if (eyes.length === 2) {
    cheeks = eyes.map((e) => {
      const out = Math.sign(e.x - cx);
      const x = e.x + out * e.r * 1.1;
      const y = e.y - e.r * 2.1;
      const h = hitAt(x, y);
      return { x, y, z: h ? h.point.z : e.z, r: Math.max(e.r * 1.0, size.x * 0.06) };
    });
  } else {
    // Fallback: no eyes found, guess cheeks on the front face.
    const y = box.min.y + size.y * 0.55;
    cheeks = [-1, 1].map((s) => {
      const x = cx + s * size.x * 0.3;
      const h = hitAt(x, y);
      return { x, y, z: h ? h.point.z : box.max.z, r: size.x * 0.08 };
    });
  }

  // 4. Attach each spot to the named part under it so it follows the animation.
  const toLocal = (kind: Decoration["kind"], s: Spot): Decoration | null => {
    const h = hitAt(s.x, s.y);
    let node: Object3D | null = h?.object ?? null;
    while (node && !node.name) node = node.parent;
    if (!node) return null;
    const z = (h ? h.point.z : s.z) + size.z * 0.004;
    const p = node.worldToLocal(new Vector3(s.x, s.y, z));
    const scale = node.getWorldScale(new Vector3()).x || 1;
    return { kind, node: node.name, position: [p.x, p.y, p.z], radius: s.r / scale };
  };
  const decorations = [
    ...eyes.map((e) => toLocal("eye", e)),
    ...cheeks.map((c) => toLocal("cheek", c)),
  ].filter((d): d is Decoration => d !== null);
  cache.set(scene, decorations);
  return decorations;
}
