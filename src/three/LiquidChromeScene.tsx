import { Suspense, useCallback, useRef, useState } from 'react';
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

  // `?only=top-left` (or bottom-right) renders a single sculpture: used to capture the hero stills.
  const [shown] = useState(() => {
    const only = new URLSearchParams(window.location.search).get('only');
    return only ? sculptures.filter((d) => d.anchor === only) : sculptures;
  });

  // Ready once the environment and every sculpture mesh are in (they are built in a worker),
  // then two frames later so they are actually on screen.
  const pending = useRef(shown.length + 1);
  const markReady = useCallback(() => {
    pending.current -= 1;
    if (pending.current === 0) requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()));
  }, [onReady]);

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
      }}
      aria-hidden
    >
      <Suspense fallback={null}>
        <StudioEnvironment animate={animate} onReady={markReady} />
        {shown.map((def) => (
          <ChromeMesh key={def.anchor} def={def} quality={quality} animate={animate} onReady={markReady} />
        ))}
      </Suspense>
    </Canvas>
  );
}
