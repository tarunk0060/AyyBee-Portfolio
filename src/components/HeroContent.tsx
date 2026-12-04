import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { site } from '../config/site';
import { useLiquidImage } from '../hooks/useLiquidImage';

/**
 * Hero intro, set on the right-hand side: the AYYBEE wordmark (the intro lands here),
 * the two-sentence line and the booking button.
 *
 * The wordmark behaves like the liquid chrome: it flows slowly, a light glint sweeps across it,
 * and on hover a bulge with rippling rings follows the cursor. The plain image shows until the
 * intro has finished (the loader measures it to land), then the WebGL canvas takes its place.
 */
export function HeroContent() {
  const markRef = useRef<HTMLImageElement>(null);
  const markGlRef = useRef<HTMLCanvasElement>(null);

  // A wider bulge than the figure's: about one letter across on the wide wordmark.
  useLiquidImage(markRef, markGlRef, { radius: 0.09, bulge: 0.18, sheen: 1 });

  return (
    <div className="hero-intro">
      <h1 className="hero-intro__name">
        <span className="sr-only">{site.brand}</span>
        {/* Keep the img first: the loader lands on the first .hero-intro__mark. */}
        <img
          ref={markRef}
          className="hero-intro__mark"
          src="/media/wordmark.webp"
          alt=""
          aria-hidden
          decoding="async"
          draggable={false}
        />
        <canvas ref={markGlRef} className="hero-intro__mark hero-intro__mark-gl" style={{ display: 'none' }} aria-hidden />
      </h1>
      <p className="hero-intro__text">
        I edit videos that keep people watching. From script to screen, I make every second count.
      </p>
      <a href={site.bookingUrl} target="_blank" rel="noreferrer" className="btn hero-intro__cta">
        Let’s Work <ArrowUpRight size={17} strokeWidth={2.4} aria-hidden />
      </a>
    </div>
  );
}
