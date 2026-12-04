import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { getDeviceTier, type DeviceTier } from '../hooks/useDeviceTier';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { HeroContent } from './HeroContent';
import { HeroFigure } from './HeroFigure';
import './Hero.css';

const LiquidChromeScene = lazy(() => import('../three/LiquidChromeScene'));

/**
 * Full-viewport hero. Only the two liquid chrome sculptures + grain live here;
 * the centre is intentionally empty and reserved for <HeroContent />.
 *
 * A pre-rendered still of the same scene (/media/hero-fallback.jpg) shows instantly,
 * stays as the fallback without WebGL / on very weak devices, and cross-fades to the
 * live canvas once it has rendered.
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const [tier, setTier] = useState<DeviceTier>(() => getDeviceTier());
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const [docVisible, setDocVisible] = useState(true);

  // Pause the render loop when the hero is off-screen or the tab is hidden.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    const onVis = () => setDocVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const live = tier !== 'none';

  return (
    <section ref={sectionRef} className="hero" id="top" aria-label="AyyBee — introduction">
      <div className={`hero__still ${ready ? 'is-hidden' : ''}`} aria-hidden />
      {live && (
        <div className={`hero__canvas ${ready ? 'is-ready' : ''}`} aria-hidden>
          <Suspense fallback={null}>
            <LiquidChromeScene
              quality={tier === 'high' ? 'high' : 'low'}
              reducedMotion={reducedMotion}
              paused={!inView || !docVisible}
              onReady={() => setReady(true)}
              onFallback={() => {
                // `?nofallback` keeps the live scene for testing on slow machines.
                if (new URLSearchParams(window.location.search).has('nofallback')) return;
                setReady(false);
                setTier('none');
              }}
            />
          </Suspense>
        </div>
      )}
      <HeroFigure hostRef={sectionRef} />
      <div className="hero__vignette" aria-hidden />
      <div className="hero__content">
        <HeroContent />
      </div>
    </section>
  );
}
