import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../hooks/useReducedMotion';

/**
 * Chrome figure in the hero, set where the bust sits in the reference layout.
 * Entrance fade, slow float, a light sheen sweeping across, and a gentle tilt toward the cursor.
 * Motion is disabled for reduced-motion users; the tilt is disabled on touch screens.
 */
export function HeroFigure({ hostRef }: { hostRef: React.RefObject<HTMLElement> }) {
  const ref = useRef<HTMLDivElement>(null);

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
        <img className="hero-figure__img" src="/media/hero-figure.webp" alt="" decoding="async" />
        <span className="hero-figure__sheen" />
      </div>
    </div>
  );
}
