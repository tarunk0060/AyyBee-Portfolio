import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { whenHeroPrepare } from '../lib/intro';
import { getStudioData } from './chromeWorkerClient';
import { STUDIO_H, STUDIO_W } from './studioData';

/**
 * Applies the HDR studio environment (see studioData.ts) as scene.environment.
 * The map is painted in a Web Worker; the GPU pre-filtering (PMREM) waits for the intro to
 * finish, so neither step can stutter the intro animation.
 */
export function StudioEnvironment({ animate, onReady }: { animate: boolean; onReady?: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    let cancelled = false;
    let env: THREE.WebGLRenderTarget | null = null;
    Promise.all([getStudioData(), whenHeroPrepare()]).then(([data]) => {
      if (cancelled) return;
      const source = new THREE.DataTexture(data, STUDIO_W, STUDIO_H, THREE.RGBAFormat, THREE.FloatType);
      source.mapping = THREE.EquirectangularReflectionMapping;
      source.colorSpace = THREE.LinearSRGBColorSpace;
      source.magFilter = THREE.LinearFilter;
      source.minFilter = THREE.LinearFilter;
      source.needsUpdate = true;
      const pmrem = new THREE.PMREMGenerator(gl);
      env = pmrem.fromEquirectangular(source);
      scene.environment = env.texture;
      source.dispose();
      pmrem.dispose();
      invalidate();
      onReady?.();
    });
    return () => {
      cancelled = true;
      scene.environment = null;
      env?.dispose();
    };
    // onReady is a stable callback from the parent for the life of the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, invalidate]);

  // Very slow drift of the reflections, so the metal feels liquid even between waves.
  useFrame((state) => {
    if (!animate) return;
    const t = state.clock.elapsedTime;
    scene.environmentRotation.set(Math.sin(t * 0.05) * 0.08, Math.sin(t * 0.035) * 0.22, 0);
  });

  return null;
}
