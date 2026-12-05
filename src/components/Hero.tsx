import { useEffect, useRef, useState } from 'react';
import { hero } from '../config/site';
import { isIntroActive, signalHeroReady, whenHeroPrepare, whenIntroLand } from '../lib/intro';
import { ChromePiece } from './HeroChrome';
import { HeroContent } from './HeroContent';
import './Hero.css';

/**
 * Full-viewport hero, built from the design frame: the liquid chrome (cut from the design, see
 * HeroChrome), the centred wordmark block (<HeroContent />, which also carries the ribbon that
 * wraps the wordmark), and the small labels in the top corners.
 * The hero assembles while the intro wordmark flies into place: the chrome slides in first,
 * then the text and buttons rise as the wordmark lands (see `.hero.is-in` in Hero.css).
 */
export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    let alive = true;
    void whenIntroLand().then(() => alive && setEntered(true));
    return () => {
      alive = false;
    };
  }, []);

  // The loader holds the merged wordmark until the hero is ready: here that is once the chrome
  // images are decoded (the liquid canvases start right after, at the same moment).
  useEffect(() => {
    let alive = true;
    const ready = () => {
      const imgs = [...(sectionRef.current?.querySelectorAll<HTMLImageElement>('img.hero-chrome__img') ?? [])];
      void Promise.all(imgs.map((img) => img.decode().catch(() => undefined))).then(() => {
        if (alive) requestAnimationFrame(() => requestAnimationFrame(signalHeroReady));
      });
    };
    if (isIntroActive()) void whenHeroPrepare().then(ready);
    else ready();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`hero ${entered ? 'is-in' : ''}`}
      id="top"
      aria-label={`${hero.role} — introduction`}
    >
      {/* Chrome pinned to the frame edges: the drip from the top, the wave over the rock. */}
      <ChromePiece src="/media/chrome-drip.webp" className="hero-chrome--drip" liquid={{ idle: 2, flow: 1.6, swim: 0.6, radius: 0.08, sheen: 0.6 }} />
      <ChromePiece src="/media/chrome-wave.webp" className="hero-chrome--wave" liquid={{ idle: 1.5, flow: 2.6, swim: 1.2, radius: 0.03, sheen: 0.7, still: '/media/chrome-wave-still.png' }} />
      <div className="hero__vignette" aria-hidden />

      <div className="hero__content">
        <HeroContent />
      </div>

      {/* Corner labels. */}
      <p className="hero-label hero-label--tl">
        <span>
          {hero.eyebrow.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </span>
        <i className="hero-label__rule" aria-hidden />
      </p>
      <p className="hero-label hero-label--tr">
        {hero.established.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </p>
    </section>
  );
}
