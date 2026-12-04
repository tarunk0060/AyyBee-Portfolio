import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { getDeviceTier, type DeviceTier } from '../hooks/useDeviceTier';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { HERO_PREPARE_EVENT, isIntroActive, signalHeroReady, whenHeroPrepare } from '../lib/intro';
import { prefetchChrome } from '../three/chromeWorkerClient';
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
  // A quick tier first (no test WebGL context while the intro plays); the full check runs
  // once the intro wordmark holds still, just before the live scene mounts.
  const [tier, setTier] = useState<DeviceTier>(() => getDeviceTier({ probe: !isIntroActive() }));
  const reducedMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  const [docVisible, setDocVisible] = useState(true);
  // While AYY and BEE merge, the live scene is not mounted at all (no three.js parsing, WebGL
  // context or shader compiling). It mounts while the merged wordmark holds still (hidden behind
  // the loader), so the page is revealed with the chrome already moving.
  const [introActive, setIntroActive] = useState(isIntroActive);
  useEffect(() => {
    let alive = true;
    void whenHeroPrepare().then(() => {
      if (!alive) return;
      setTier((t) => (t === 'none' ? t : getDeviceTier()));
      setIntroActive(false);
    });
    return () => {
      alive = false;
    };
  }, []);
  // Without a live scene the still is final: tell the loader straight away.
  useEffect(() => {
    if (tier !== 'none') return;
    if (isIntroActive()) window.addEventListener(HERO_PREPARE_EVENT, signalHeroReady, { once: true });
    else signalHeroReady();
    return () => window.removeEventListener(HERO_PREPARE_EVENT, signalHeroReady);
  }, [tier]);

  // Meanwhile the heavy mesh and environment builds run in a Web Worker, off the main thread,
  // so the scene is ready as soon as the intro hands over.
  useEffect(() => {
    if (tier === 'none') return;
    prefetchChrome(tier === 'high' ? 'high' : 'low', ['top-left', 'bottom-right']);
  }, [tier]);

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
      {live && !introActive && (
        <div className={`hero__canvas ${ready ? 'is-ready' : ''}`} aria-hidden>
          <Suspense fallback={null}>
            <LiquidChromeScene
              quality={tier === 'high' ? 'high' : 'low'}
              reducedMotion={reducedMotion}
              paused={!inView || !docVisible}
              onReady={() => {
                setReady(true);
                signalHeroReady();
              }}
              onFallback={() => {
                // `?nofallback` keeps the live scene for testing on slow machines.
                if (new URLSearchParams(window.location.search).has('nofallback')) return;
                setReady(false);
                setTier('none');
                signalHeroReady();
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
