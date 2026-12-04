import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * HDR studio environment, generated in code as a floating-point equirectangular map
 * (no download). Light comes from a few very large, continuous softboxes with wide
 * feathered edges on a black surround, so a mirror surface shows long, smooth
 * silver-to-black gradients rather than spots or stripes.
 *
 * Directions follow three.js's equirectangular convention. The camera looks down -z:
 * surfaces facing the viewer reflect +z, upward-tilted surfaces reflect +y, and
 * silhouette edges reflect -z (behind the sculpture).
 */

const W = 1024;
const H = 512;

interface Softbox {
  /** Direction of the box centre (any length). */
  dir: Vec;
  /** Half extents in radians, horizontal and vertical. */
  width: number;
  height: number;
  /** Feather as a fraction of the extent: larger = softer edge. */
  feather: number;
  /** Radiance (linear, HDR). */
  intensity: number;
}

type Vec = [number, number, number];

const SOFTBOXES: Softbox[] = [
  // Very large overhead softbox, tilted toward the camera: upward-facing surfaces read as
  // bright silver, fading smoothly to black as they turn toward the viewer.
  { dir: [0, 1, 0.45], width: 1.0, height: 0.6, feather: 0.8, intensity: 3 },
  // Broad, heavily feathered panel high behind the camera: soft silver upper band.
  // Straight ahead (+z) stays dark, which gives front faces their deep black core.
  { dir: [0, 0.75, 1], width: 0.8, height: 0.25, feather: 0.9, intensity: 1.2 },
  // Broad, soft panel low in front: the second, softer band on the lower curvature.
  { dir: [0, -0.5, 1], width: 0.9, height: 0.22, feather: 0.9, intensity: 0.8 },
  // Tall side panels.
  { dir: [-1, 0.2, 0.3], width: 0.35, height: 0.6, feather: 0.8, intensity: 1.4 },
  { dir: [1, 0.1, 0.2], width: 0.3, height: 0.6, feather: 0.8, intensity: 0.8 },
  // Wide panel behind the sculptures: bright rims along the silhouettes.
  { dir: [0, 0.05, -1], width: 1.4, height: 0.25, feather: 0.5, intensity: 3 },
];

const normalize = (v: Vec): Vec => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
  return t * t * (3 - 2 * t);
};

function paintStudio(): THREE.DataTexture {
  const boxes = SOFTBOXES.map((b) => {
    const c = normalize(b.dir);
    const helper: Vec = Math.abs(c[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const right = normalize(cross(helper, c));
    const up = cross(c, right);
    return { ...b, c, right, up };
  });

  const data = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const lat = ((y + 0.5) / H - 0.5) * Math.PI;
    for (let x = 0; x < W; x++) {
      const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
      const d: Vec = [Math.cos(phi) * Math.cos(lat), Math.sin(lat), Math.sin(phi) * Math.cos(lat)];
      // Very dim upper ambience so nothing is perfectly flat black above the horizon.
      let r = 0.01 * smoothstep(-0.2, 0.4, d[1]);
      for (const b of boxes) {
        const f = dot(d, b.c);
        if (f <= 0) continue;
        const u = Math.abs(Math.atan2(dot(d, b.right), f));
        const v = Math.abs(Math.atan2(dot(d, b.up), f));
        const fu = 1 - smoothstep(b.width * (1 - b.feather), b.width * (1 + b.feather * 0.5), u);
        const fv = 1 - smoothstep(b.height * (1 - b.feather), b.height * (1 + b.feather * 0.5), v);
        r += b.intensity * fu * fv;
      }
      const i = (y * W + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = r;
      data[i + 3] = 1;
    }
  }

  const texture = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function StudioEnvironment({ animate }: { animate: boolean }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    const source = paintStudio();
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromEquirectangular(source);
    scene.environment = env.texture;
    source.dispose();
    pmrem.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene, invalidate]);

  // Very slow drift of the reflections, so the metal feels liquid even between waves.
  useFrame((state) => {
    if (!animate) return;
    const t = state.clock.elapsedTime;
    scene.environmentRotation.set(Math.sin(t * 0.05) * 0.08, Math.sin(t * 0.035) * 0.22, 0);
  });

  return null;
}
