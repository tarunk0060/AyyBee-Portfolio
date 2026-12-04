import * as THREE from 'three';
import { REF_H, REF_W, toFrameUnits, type SculptureDef, type StrandPoint, type Vec3 } from './shapes';

/**
 * Builds a smooth, closed, volumetric chrome mesh from a sculpture definition.
 *
 * 1. Every strand's control points are interpolated with a Catmull-Rom spline
 *    (position and radius together) into a dense chain of round cones.
 * 2. The chains are merged into one signed-distance field with a smooth union, which
 *    gives organic fillets where strands meet and seamless hollow openings where they part.
 * 3. The zero surface is extracted with Surface Nets; vertex normals come from the
 *    field's gradient, so shading is continuous with no visible facets or seams.
 *
 * The field is evaluated block by block, each block only testing the segments that can
 * reach it, which keeps high-resolution grids fast.
 *
 * For the flowing animation every vertex also records where it sits along its strand:
 * arc length (aFlow), local thickness (aRadius), the strand direction (aTangent) and a
 * weight that fades the motion out where strands fuse (aFlowWeight).
 */

const SAMPLES_PER_SPAN = 10;
const SEGMENT_BLEND = 3; // px: hides the joints between consecutive spline segments
const STRAND_BLEND = 30; // px: organic fillet between strands
const DEPTH_SCALE = 0.8; // cross-sections are slightly flattened, like poured metal
const BLOCK = 8; // cells per block side for culling
const OFFSCREEN_MARGIN = 40; // px kept beyond the frame edges the sculpture leaves through
const FAR = 1e3;

interface Segment {
  ax: number; ay: number; az: number;
  bx: number; by: number; bz: number;
  r1: number; r2: number;
  min: Vec3; max: Vec3;
  /** Arc length at the segment start and the segment length (ref px). */
  s0: number; len: number;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function sampleStrand(points: StrandPoint[]): StrandPoint[] {
  const out: StrandPoint[] = [];
  const n = points.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, n - 1)];
    for (let s = 0; s < SAMPLES_PER_SPAN; s++) {
      const t = s / SAMPLES_PER_SPAN;
      const q = [0, 1, 2, 3].map((c) => catmullRom(p0[c], p1[c], p2[c], p3[c], t));
      out.push([q[0], q[1], q[2], Math.max(q[3], 1)]);
    }
  }
  out.push(points[n - 1]);
  return out;
}

function toSegments(samples: StrandPoint[]): Segment[] {
  const segs: Segment[] = [];
  let s0 = 0;
  for (let i = 0; i < samples.length - 1; i++) {
    const [ax, ay, az, r1] = samples[i];
    const [bx, by, bz, r2] = samples[i + 1];
    const r = Math.max(r1, r2);
    const len = Math.hypot(bx - ax, by - ay, bz - az);
    segs.push({
      ax, ay, az, bx, by, bz, r1, r2,
      min: [Math.min(ax, bx) - r, Math.min(ay, by) - r, Math.min(az, bz) - r],
      max: [Math.max(ax, bx) + r, Math.max(ay, by) + r, Math.max(az, bz) + r],
      s0,
      len,
    });
    s0 += len;
  }
  return segs;
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
  return t * t * (3 - 2 * t);
};

const FLOW_SOFTNESS = 10; // px: blends flow position across neighbouring segments

/**
 * Where a surface point sits along its strand, plus a weight that is 0 inside a fillet
 * between two strands and 1 away from it.
 *
 * Position, thickness and direction are a soft-min blend over the nearest strand's
 * segments rather than the single nearest one: around tight bends of thick sections the
 * nearest segment can jump, which would tear the travelling wave.
 */
function flowAt(px: number, py: number, pz: number, strands: Segment[][]) {
  let bestStrand: Segment[] | null = null;
  let d1 = Infinity;
  let d2 = Infinity;
  for (const segs of strands) {
    let sd = Infinity;
    for (const seg of segs) sd = Math.min(sd, roundCone(px, py, pz, seg));
    if (sd < d1) {
      d2 = d1;
      d1 = sd;
      bestStrand = segs;
    } else if (sd < d2) {
      d2 = sd;
    }
  }
  if (!bestStrand) return { s: 0, r: 0, t: [0, 0, 0] as Vec3, w: 0 };

  let wSum = 0;
  let sAcc = 0;
  let rAcc = 0;
  const tAcc: Vec3 = [0, 0, 0];
  for (const seg of bestStrand) {
    const d = roundCone(px, py, pz, seg);
    const w = Math.exp(-(d - d1) / FLOW_SOFTNESS);
    if (w < 1e-3) continue;
    const bx = seg.bx - seg.ax;
    const by = seg.by - seg.ay;
    const bz = seg.bz - seg.az;
    const l2 = bx * bx + by * by + bz * bz || 1;
    const u = Math.min(Math.max(((px - seg.ax) * bx + (py - seg.ay) * by + (pz - seg.az) * bz) / l2, 0), 1);
    const inv = 1 / Math.sqrt(l2);
    wSum += w;
    sAcc += w * (seg.s0 + u * seg.len);
    rAcc += w * (seg.r1 + (seg.r2 - seg.r1) * u);
    tAcc[0] += w * bx * inv;
    tAcc[1] += w * by * inv;
    tAcc[2] += w * bz * inv;
  }
  const tl = Math.hypot(tAcc[0], tAcc[1], tAcc[2]) || 1;
  return {
    s: sAcc / wSum,
    r: rAcc / wSum,
    t: [tAcc[0] / tl, tAcc[1] / tl, tAcc[2] / tl] as Vec3,
    w: d2 === Infinity ? 1 : smoothstep(0, STRAND_BLEND, d2 - d1),
  };
}

/** Signed distance to a round cone (Inigo Quilez's formulation). */
function roundCone(px: number, py: number, pz: number, s: Segment): number {
  const bax = s.bx - s.ax;
  const bay = s.by - s.ay;
  const baz = s.bz - s.az;
  const l2 = bax * bax + bay * bay + baz * baz;
  if (l2 < 1e-9) return Math.hypot(px - s.ax, py - s.ay, pz - s.az) - Math.max(s.r1, s.r2);
  const rr = s.r1 - s.r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = px - s.ax;
  const pay = py - s.ay;
  const paz = pz - s.az;
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;
  const xx = pax * l2 - bax * y;
  const xy = pay * l2 - bay * y;
  const xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - s.r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - s.r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - s.r1;
}

function smoothMin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Field value at a point, using only the given (culled) strand segment lists. */
function evaluate(px: number, py: number, pz: number, strands: Segment[][]): number {
  let d = Infinity;
  for (const segs of strands) {
    let sd = Infinity;
    for (const s of segs) sd = smoothMin(sd, roundCone(px, py, pz, s), SEGMENT_BLEND);
    d = smoothMin(d, sd, STRAND_BLEND);
  }
  return d === Infinity ? FAR : d;
}

function boxDistance(aMin: Vec3, aMax: Vec3, bMin: Vec3, bMax: Vec3): number {
  let sum = 0;
  for (let c = 0; c < 3; c++) {
    const gap = Math.max(0, aMin[c] - bMax[c], bMin[c] - aMax[c]);
    sum += gap * gap;
  }
  return Math.sqrt(sum);
}

/**
 * Returns a geometry in frame units (1 unit = reference frame height), anchored to the
 * sculpture's viewport corner. `cell` is the grid spacing in reference pixels.
 */
export function buildChromeGeometry(def: SculptureDef, cell: number): THREE.BufferGeometry {
  const strands = def.strands.map((s) => toSegments(sampleStrand(s)));

  // Bounds, padded; trimmed on the off-screen sides the sculpture leaves through.
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const segs of strands) {
    for (const s of segs) {
      for (let c = 0; c < 3; c++) {
        min[c] = Math.min(min[c], s.min[c]);
        max[c] = Math.max(max[c], s.max[c]);
      }
    }
  }
  const pad = STRAND_BLEND * 0.5 + cell * 2;
  for (let c = 0; c < 3; c++) {
    min[c] -= pad;
    max[c] += pad;
  }
  if (def.anchor === 'top-left') {
    min[0] = Math.max(min[0], -OFFSCREEN_MARGIN);
    min[1] = Math.max(min[1], -OFFSCREEN_MARGIN);
  } else {
    max[0] = Math.min(max[0], REF_W + OFFSCREEN_MARGIN);
    max[1] = Math.min(max[1], REF_H + OFFSCREEN_MARGIN);
  }

  const nx = Math.ceil((max[0] - min[0]) / cell);
  const ny = Math.ceil((max[1] - min[1]) / cell);
  const nz = Math.ceil((max[2] - min[2]) / cell);
  const sx = nx + 1;
  const sy = ny + 1;
  const sz = nz + 1;
  const sampleIndex = (i: number, j: number, k: number) => i + sx * (j + sy * k);

  // 1. Sample the field, block by block, with per-block segment culling.
  const bx = Math.ceil(sx / BLOCK);
  const by = Math.ceil(sy / BLOCK);
  const bz = Math.ceil(sz / BLOCK);
  const blockLists: Segment[][][] = new Array(bx * by * bz);
  const values = new Float32Array(sx * sy * sz).fill(FAR);
  const reach = STRAND_BLEND + cell * 3;
  for (let kb = 0; kb < bz; kb++) {
    for (let jb = 0; jb < by; jb++) {
      for (let ib = 0; ib < bx; ib++) {
        const i0 = ib * BLOCK;
        const j0 = jb * BLOCK;
        const k0 = kb * BLOCK;
        const i1 = Math.min(i0 + BLOCK, sx);
        const j1 = Math.min(j0 + BLOCK, sy);
        const k1 = Math.min(k0 + BLOCK, sz);
        const bMin: Vec3 = [min[0] + i0 * cell, min[1] + j0 * cell, min[2] + k0 * cell];
        const bMax: Vec3 = [min[0] + (i1 - 1) * cell, min[1] + (j1 - 1) * cell, min[2] + (k1 - 1) * cell];
        const lists: Segment[][] = [];
        for (const segs of strands) {
          const near = segs.filter((s) => boxDistance(bMin, bMax, s.min, s.max) < reach);
          if (near.length) lists.push(near);
        }
        blockLists[ib + bx * (jb + by * kb)] = lists;
        if (!lists.length) continue;
        for (let k = k0; k < k1; k++) {
          const pz = min[2] + k * cell;
          for (let j = j0; j < j1; j++) {
            const py = min[1] + j * cell;
            for (let i = i0; i < i1; i++) {
              values[sampleIndex(i, j, k)] = evaluate(min[0] + i * cell, py, pz, lists);
            }
          }
        }
      }
    }
  }
  const listsAt = (px: number, py: number, pz: number) => {
    const ib = Math.min(bx - 1, Math.max(0, Math.floor((px - min[0]) / cell / BLOCK)));
    const jb = Math.min(by - 1, Math.max(0, Math.floor((py - min[1]) / cell / BLOCK)));
    const kb = Math.min(bz - 1, Math.max(0, Math.floor((pz - min[2]) / cell / BLOCK)));
    return blockLists[ib + bx * (jb + by * kb)];
  };

  // 2. Surface Nets: one vertex per cell the surface passes through.
  const cellVertex = new Int32Array(nx * ny * nz).fill(-1);
  const cellIndex = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const positions: number[] = [];
  const corners: Vec3[] = [
    [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
    [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
  ];
  const edges: [number, number][] = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        let inside = false;
        let outside = false;
        for (let c = 0; c < 8; c++) {
          const v = values[sampleIndex(i + corners[c][0], j + corners[c][1], k + corners[c][2])];
          cv[c] = v;
          if (v < 0) inside = true;
          else outside = true;
        }
        if (!(inside && outside)) continue;
        let ex = 0;
        let ey = 0;
        let ez = 0;
        let count = 0;
        for (const [a, b] of edges) {
          if (cv[a] < 0 === cv[b] < 0) continue;
          const t = cv[a] / (cv[a] - cv[b]);
          ex += corners[a][0] + t * (corners[b][0] - corners[a][0]);
          ey += corners[a][1] + t * (corners[b][1] - corners[a][1]);
          ez += corners[a][2] + t * (corners[b][2] - corners[a][2]);
          count++;
        }
        cellVertex[cellIndex(i, j, k)] = positions.length / 3;
        positions.push(min[0] + (i + ex / count) * cell, min[1] + (j + ey / count) * cell, min[2] + (k + ez / count) * cell);
      }
    }
  }

  // 3. A quad for every grid edge that crosses the surface.
  const indices: number[] = [];
  const axes: [number, number, number][] = [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
  ];
  const n = [nx, ny, nz];
  const ring: [number, number][] = [
    [-1, -1],
    [0, -1],
    [0, 0],
    [-1, 0],
  ];
  const p = [0, 0, 0];
  const q = [0, 0, 0];
  const c3 = [0, 0, 0];
  for (let k = 0; k < sz; k++) {
    for (let j = 0; j < sy; j++) {
      for (let i = 0; i < sx; i++) {
        p[0] = i;
        p[1] = j;
        p[2] = k;
        const v0 = values[sampleIndex(i, j, k)];
        for (const [a, b, c] of axes) {
          if (p[a] >= n[a] || p[b] < 1 || p[b] > n[b] - 1 || p[c] < 1 || p[c] > n[c] - 1) continue;
          q[0] = i;
          q[1] = j;
          q[2] = k;
          q[a] += 1;
          if (v0 < 0 === values[sampleIndex(q[0], q[1], q[2])] < 0) continue;
          const quad = ring.map(([ob, oc]) => {
            c3[a] = p[a];
            c3[b] = p[b] + ob;
            c3[c] = p[c] + oc;
            return cellVertex[cellIndex(c3[0], c3[1], c3[2])];
          });
          if (quad.some((v) => v < 0)) continue;
          indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
        }
      }
    }
  }

  // 4. Normals from the field gradient, then convert to frame units.
  //    Depth is scaled by DEPTH_SCALE (normals by its inverse) and y is mirrored.
  const count = positions.length / 3;
  const outPos = new Float32Array(positions.length);
  const outNrm = new Float32Array(positions.length);
  const outFlow = new Float32Array(count);
  const outRadius = new Float32Array(count);
  const outWeight = new Float32Array(count);
  const outTangent = new Float32Array(positions.length);
  const eps = cell * 0.3;
  for (let v = 0; v < count; v++) {
    const px = positions[v * 3];
    const py = positions[v * 3 + 1];
    const pz = positions[v * 3 + 2];
    const lists = listsAt(px, py, pz);
    const gx = evaluate(px + eps, py, pz, lists) - evaluate(px - eps, py, pz, lists);
    const gy = evaluate(px, py + eps, pz, lists) - evaluate(px, py - eps, pz, lists);
    const gz = (evaluate(px, py, pz + eps, lists) - evaluate(px, py, pz - eps, lists)) / DEPTH_SCALE;
    const len = Math.hypot(gx, gy, gz) || 1;
    outPos.set(toFrameUnits(def, [px, py, pz * DEPTH_SCALE]), v * 3);
    outNrm[v * 3] = gx / len;
    outNrm[v * 3 + 1] = -gy / len;
    outNrm[v * 3 + 2] = gz / len;

    // Flow attributes, in frame units and in the same mirrored / flattened space.
    const f = flowAt(px, py, pz, lists);
    outFlow[v] = f.s / REF_H;
    outRadius[v] = f.r / REF_H;
    outWeight[v] = f.w;
    const tx = f.t[0];
    const ty = -f.t[1];
    const tz = f.t[2] * DEPTH_SCALE;
    const tl = Math.hypot(tx, ty, tz) || 1;
    outTangent[v * 3] = tx / tl;
    outTangent[v * 3 + 1] = ty / tl;
    outTangent[v * 3 + 2] = tz / tl;
  }

  // 5. Wind every triangle to face along its normals.
  const index = new Uint32Array(indices);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3;
    const b = index[t + 1] * 3;
    const c = index[t + 2] * 3;
    const abx = outPos[b] - outPos[a];
    const aby = outPos[b + 1] - outPos[a + 1];
    const abz = outPos[b + 2] - outPos[a + 2];
    const acx = outPos[c] - outPos[a];
    const acy = outPos[c + 1] - outPos[a + 1];
    const acz = outPos[c + 2] - outPos[a + 2];
    const fx = aby * acz - abz * acy;
    const fy = abz * acx - abx * acz;
    const fz = abx * acy - aby * acx;
    const sx2 = outNrm[a] + outNrm[b] + outNrm[c];
    const sy2 = outNrm[a + 1] + outNrm[b + 1] + outNrm[c + 1];
    const sz2 = outNrm[a + 2] + outNrm[b + 2] + outNrm[c + 2];
    if (fx * sx2 + fy * sy2 + fz * sz2 < 0) {
      const tmp = index[t + 1];
      index[t + 1] = index[t + 2];
      index[t + 2] = tmp;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(outNrm, 3));
  geometry.setAttribute('aFlow', new THREE.BufferAttribute(outFlow, 1));
  geometry.setAttribute('aRadius', new THREE.BufferAttribute(outRadius, 1));
  geometry.setAttribute('aFlowWeight', new THREE.BufferAttribute(outWeight, 1));
  geometry.setAttribute('aTangent', new THREE.BufferAttribute(outTangent, 3));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
