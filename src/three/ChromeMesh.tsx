import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { SculptureDef } from './shapes';
import type { ChromeArrays } from './sdfMesh';
import { getChromeArrays } from './chromeWorkerClient';
import { createChromeMaterial } from './chromeMaterial';

interface ChromeMeshProps {
  def: SculptureDef;
  quality: 'high' | 'low';
  /** false = reduced motion: a single still frame. */
  animate: boolean;
  /** Called once the mesh has been built and is on screen. */
  onReady?: () => void;
}

function toGeometry(a: ChromeArrays): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 3));
  g.setAttribute('aFlow', new THREE.BufferAttribute(a.aFlow, 1));
  g.setAttribute('aRadius', new THREE.BufferAttribute(a.aRadius, 1));
  g.setAttribute('aFlowWeight', new THREE.BufferAttribute(a.aFlowWeight, 1));
  g.setAttribute('aTangent', new THREE.BufferAttribute(a.aTangent, 3));
  g.setIndex(new THREE.BufferAttribute(a.index, 1));
  g.computeBoundingSphere();
  return g;
}

/** Fixed moment shown when motion is off (a pleasing, mid-wave pose). */
const STILL_TIME = 4;

/**
 * One liquid chrome sculpture, anchored to a viewport corner and scaled with the viewport.
 * Thick liquid waves flow along it (see chromeMaterial.ts).
 */
export function ChromeMesh({ def, quality, animate, onReady }: ChromeMeshProps) {
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  // The mesh is built in a Web Worker (see chrome.worker.ts), so the main thread never blocks.
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);
  useEffect(() => {
    let cancelled = false;
    let built: THREE.BufferGeometry | null = null;
    getChromeArrays(def.anchor, quality).then((arrays) => {
      if (cancelled) return;
      built = toGeometry(arrays);
      setGeometry(built);
      invalidate();
      onReady?.();
    });
    return () => {
      cancelled = true;
      built?.dispose();
    };
    // onReady is a stable callback from the parent for the life of the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def.anchor, quality, invalidate]);
  const { material, uniforms } = useMemo(createChromeMaterial, []);

  useEffect(() => () => material.dispose(), [material]);

  // Pointer tracking (fine pointers only, while animating). Hovering over the canvas
  // eases the bulge in; leaving the canvas eases it out.
  const pointer = useRef<{ x: number; y: number; inside: boolean }>({ x: 0, y: 0, inside: false });
  useEffect(() => {
    if (!animate || window.matchMedia('(pointer: coarse)').matches) return;
    const canvas = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      pointer.current.inside = inside;
      pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.current.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };
    const onLeave = () => (pointer.current.inside = false);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, [animate, gl]);

  const hoverWorld = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, delta) => {
    uniforms.uTime.value = animate ? STILL_TIME + state.clock.elapsedTime : STILL_TIME;

    const target = animate && pointer.current.inside ? 1 : 0;
    uniforms.uHover.value = THREE.MathUtils.damp(uniforms.uHover.value, target, 3.5, delta);

    // Cursor position in the sculpture's local frame units (mesh is offset and scaled by layout).
    hoverWorld.set((pointer.current.x * viewport.width) / 2, (pointer.current.y * viewport.height) / 2, 0);
    uniforms.uHoverPos.value.set(
      (hoverWorld.x - layout.x) / layout.unit,
      (hoverWorld.y - layout.y) / layout.unit,
    );
  });

  // Responsive layout: keep the reference composition on desktop,
  // shrink and tuck the sculptures into the corners on narrow screens.
  const layout = useMemo(() => {
    const W = viewport.width;
    const H = viewport.height;
    const aspect = W / H;
    let unit = aspect >= 1.78 ? H : W / 1.78;
    if (size.width < 1024 && aspect < 1.2) {
      unit = aspect < 0.8 ? W * 1.3 : W * 0.85;
    }
    const x = def.anchor === 'top-left' ? -W / 2 : W / 2;
    const y = def.anchor === 'top-left' ? H / 2 : -H / 2;
    return { x, y, unit };
  }, [viewport.width, viewport.height, size.width, def.anchor]);

  if (!geometry) return null;
  return (
    <mesh geometry={geometry} material={material} position={[layout.x, layout.y, 0]} scale={layout.unit} frustumCulled={false} />
  );
}
