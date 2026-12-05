import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { hero, site } from '../config/site';
import { scrollToHash } from '../hooks/useLenis';
import { useLiquidImage } from '../hooks/useLiquidImage';
import { ChromePiece } from './HeroChrome';

/**
 * The centre of the hero: the AYYBEE wordmark with the chrome ribbon sweeping behind it, inside
 * a thin orbit with a sparkle, then the role in italic serif, a two-line intro and the buttons.
 *
 * The wordmark behaves like the liquid chrome: it flows slowly, a light glint sweeps across it,
 * and on hover a bulge with rippling rings follows the cursor. The plain image shows until the
 * intro has finished (the loader measures it to land), then the WebGL canvas takes its place.
 */

/*
 * The orbit and the ribbon are placed in design-frame pixels (1672 × 941), where the letters'
 * box is x 267–1405 from y 270. Both are positioned relative to the wordmark box (see Hero.css),
 * so they keep their place around the letters at any screen size, exactly as in the design.
 */
const ORBIT = { cx: 855, cy: 407, rx: 698, ry: 151, angle: -12.6 };
const STAR = (() => {
  const a = (ORBIT.angle * Math.PI) / 180;
  const t = -0.8; // position on the ellipse: upper right
  const x = ORBIT.rx * Math.cos(t);
  const y = ORBIT.ry * Math.sin(t);
  return { x: ORBIT.cx + x * Math.cos(a) - y * Math.sin(a), y: ORBIT.cy + x * Math.sin(a) + y * Math.cos(a) };
})();

const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
  if (!href.startsWith('#')) return;
  e.preventDefault();
  scrollToHash(href);
};

export function HeroContent() {
  const markRef = useRef<HTMLImageElement>(null);
  const markGlRef = useRef<HTMLCanvasElement>(null);

  // A wider bulge than default: about one letter across on the wide wordmark.
  useLiquidImage(markRef, markGlRef, { radius: 0.09, bulge: 0.18, sheen: 1 });

  return (
    <div className="hero-intro">
      <h1 className="hero-intro__name">
        <span className="sr-only">
          {site.brand} — {hero.role}
        </span>
        <span className="hero-intro__markbox">
          {/* The ribbon passes behind the "A", so it sits under the letters. */}
          <ChromePiece src="/media/chrome-ribbon.webp" className="hero-chrome--ribbon" liquid={{ idle: 1.5, flow: 2.2, swim: 1, radius: 0.03, sheen: 0.7 }} />
          <svg className="hero-orbit" viewBox="0 0 1674 940" aria-hidden focusable="false">
            <defs>
              {/* Solid at both ends, clear across the front, so the ring never crosses the text. */}
              <linearGradient
                id="hero-orbit-fade"
                gradientUnits="userSpaceOnUse"
                x1={ORBIT.cx - ORBIT.rx}
                y1={ORBIT.cy}
                x2={ORBIT.cx + ORBIT.rx}
                y2={ORBIT.cy}
                gradientTransform={`rotate(${ORBIT.angle} ${ORBIT.cx} ${ORBIT.cy})`}
              >
                <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
                <stop offset="0.1" stopColor="#fff" stopOpacity="0.7" />
                <stop offset="0.19" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.66" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.8" stopColor="#fff" stopOpacity="0.7" />
                <stop offset="1" stopColor="#fff" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <ellipse
              className="hero-orbit__ring"
              cx={ORBIT.cx}
              cy={ORBIT.cy}
              rx={ORBIT.rx}
              ry={ORBIT.ry}
              transform={`rotate(${ORBIT.angle} ${ORBIT.cx} ${ORBIT.cy})`}
              pathLength={1}
            />
          </svg>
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
          {/* The sparkle sits on the orbit, in front of the letters. */}
          <svg className="hero-orbit hero-orbit--front" viewBox="0 0 1674 940" aria-hidden focusable="false">
            <g transform={`translate(${STAR.x.toFixed(1)} ${STAR.y.toFixed(1)})`}>
              <g className="hero-star">
                <circle className="hero-star__glow" r="16" />
                <path d="M0 -40 C2 -8 8 -2 26 0 C8 2 2 8 0 40 C-2 8 -8 2 -26 0 C-8 -2 -2 -8 0 -40 Z" />
              </g>
            </g>
          </svg>
        </span>
      </h1>

      <p className="hero-intro__role" aria-hidden>
        {hero.role}
      </p>
      <p className="hero-intro__text">
        {hero.intro.map((line) => (
          <span key={line}>{line} </span>
        ))}
      </p>

      <div className="hero-intro__ctas">
        <a href={hero.primaryCta.href} onClick={(e) => go(e, hero.primaryCta.href)} className="hero-btn hero-btn--solid">
          <span className="hero-btn__label" data-text={hero.primaryCta.label}>
            <span>{hero.primaryCta.label}</span>
          </span>
          <span className="hero-btn__arrow" aria-hidden>
            <ArrowUpRight size={14} strokeWidth={2} />
            <ArrowUpRight size={14} strokeWidth={2} />
          </span>
        </a>
        <a href={hero.secondaryCta.href} onClick={(e) => go(e, hero.secondaryCta.href)} className="hero-btn hero-btn--line">
          <span className="hero-btn__label" data-text={hero.secondaryCta.label}>
            <span>{hero.secondaryCta.label}</span>
          </span>
        </a>
      </div>
    </div>
  );
}
