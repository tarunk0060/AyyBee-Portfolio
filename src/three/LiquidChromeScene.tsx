import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { sculptures } from './shapes';
import { ChromeMesh } from './ChromeMesh';
import { StudioEnvironment } from './StudioEnvironment';

export interface LiquidChromeSceneProps {
  quality: 'high' | 'low';
  reducedMotion: boolean;
  /** Pause rendering entirely (e.g. hero scrolled out of view). */
  paused: boolean;
  onReady?: () => void;
  /** Called when the device can't sustain the scene, so the static fallback can take over. */
  onFallback?: () => void;
}

/**
 * Full-viewport WebGL canvas holding both liquid chrome sculptures.
 * Animated continuously (a single still frame with reduced motion); paused off-screen.
 * No post-processing: tone mapping is done by the renderer.
 */
export default function LiquidChromeScene({ quality, reducedMotion, paused, onReady }: LiquidChromeSceneProps) {
  const animate = !reducedMotion;
  const [dpr] = useState(() => Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));

  return (
    <Canvas
      className="chrome-canvas"
      frameloop={paused ? 'never' : animate ? 'always' : 'demand'}
      dpr={dpr}
      camera={{ fov: 28, position: [0, 0, 12], near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.setClearColor('#000000', 1);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        // Two frames later the environment and the meshes are on screen.
        requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()));
      }}
      aria-hidden
    >
      <Suspense fallback={null}>
        <StudioEnvironment animate={animate} />
        {sculptures.map((def) => (
          <ChromeMesh key={def.anchor} def={def} quality={quality} animate={animate} />
        ))}
      </Suspense>
    </Canvas>
  );
}
