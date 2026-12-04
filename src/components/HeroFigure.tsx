import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import { useLiquidImage } from '../hooks/useLiquidImage';

/**
 * Chrome figure in the hero, set where the bust sits in the reference layout.
 * Entrance fade, slow float, a light sheen sweeping across, and a gentle tilt toward the cursor.
 *
 * The image is drawn through the liquid shader (useLiquidImage): a bulge with rippling rings
 * follows the cursor, as on the chrome sculptures, plus a slow thick-liquid wobble. If WebGL is
 * unavailable the plain image stays. Motion is off for reduced-motion users; the tilt is off
 * on touch screens.
 */
export function HeroFigure({ hostRef }: { hostRef: React.RefObject<HTMLElement> }) {
  const ref = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLiquidImage(imgRef, canvasRef);

  // Tilt toward the cursor (fine pointers only).
  useEffect(() => {
    const el = ref.current;
    const host = hostRef.current;
    if (!el || !host || prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return;

    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const tick = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      el.style.setProperty('--tilt-x', `${(-y * 4).toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${(x * 5).toFixed(2)}deg`);
      raf = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, [hostRef]);

  return (
    <div ref={ref} className="hero-figure" aria-hidden>
      <div className="hero-figure__tilt">
        <div className="hero-figure__zoom">
          <img ref={imgRef} className="hero-figure__img" src="/media/hero-figure.webp" alt="" decoding="async" />
          <canvas ref={canvasRef} className="hero-figure__img hero-figure__gl" style={{ display: 'none' }} />
          <span className="hero-figure__sheen" />
        </div>
      </div>
    </div>
  );
}
