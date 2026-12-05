import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import { whenIntroSettled } from '../lib/intro';
import './GrainOverlay.css';

/**
 * Lightweight film grain: a small procedurally generated noise tile (no image request),
 * repeated across a fixed overlay and nudged a few times per second (CSS steps).
 * Sits above everything with pointer-events: none and low opacity.
 *
 * Its first frame is costly to composite (a full-screen blended layer), so it only appears once
 * the intro and the hero's entrance have played, and then fades in.
 */
export function GrainOverlay() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    let alive = true;
    void whenIntroSettled().then(() => alive && setOn(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const size = 160;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL('image/png');
    if (ref.current) {
      ref.current.style.backgroundImage = `url(${url})`;
      if (prefersReducedMotion()) ref.current.style.animation = 'none';
    }
  }, []);

  return <div ref={ref} className={`grain${on ? ' is-on' : ''}`} aria-hidden />;
}
