import { useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { capabilities } from '../config/content';
import { site } from '../config/site';
import { useSectionReveal } from '../animation/reveal';
import { useLiquidImage } from '../hooks/useLiquidImage';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import { MagneticButton } from './ui/MagneticButton';
import './Expertise.css';

/** Section 06 — services / creative expertise as an editorial index, not cards. */
export function Expertise() {
  const ref = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const [blobY, setBlobY] = useState(0);
  const coinRef = useRef<HTMLImageElement>(null);
  const coinGlRef = useRef<HTMLCanvasElement>(null);
  // The coin ripples and catches light under the cursor, like the hero chrome.
  useLiquidImage(coinRef, coinGlRef, { radius: 0.05, bulge: 0.18, sheen: 0.8 });
  useSectionReveal(ref);

  const activate = (i: number, el: HTMLElement) => {
    setActive(i);
    const list = listRef.current;
    if (list) setBlobY(el.offsetTop + el.offsetHeight / 2);
  };

  return (
    <section ref={ref} id="services" className="section expertise" aria-labelledby="services-title">
      <div className="container">
        <Eyebrow index="06" label="Services" />
        <div className="expertise__head">
          <RevealText as="h2" className="h-section" text="What I bring to your edit." chromeWords={['edit.']} />
          <p className="lead" data-reveal="fade" id="services-title">
            {site.purposeLine} One editor, focused on the things that keep people watching.
          </p>
        </div>

        <div className="expertise__body">
          <ol ref={listRef} className="caps" data-reveal="stagger">
            {capabilities.map((c, i) => (
              <li
                key={c.title}
                className={`cap ${active === i ? 'is-active' : ''}`}
                onPointerEnter={(e) => activate(i, e.currentTarget)}
                onFocus={(e) => activate(i, e.currentTarget)}
                tabIndex={0}
              >
                <span className="cap__index">0{i + 1}</span>
                <div className="cap__main">
                  <h3 className="cap__title">{c.title}</h3>
                  <p className="cap__summary">{c.summary}</p>
                </div>
                <span className="cap__evidence">{c.evidence}</span>
                <span className="cap__sweep" aria-hidden />
              </li>
            ))}
          </ol>
          <div className="expertise__visual" aria-hidden>
            <div
              className="expertise__blob"
              style={{ transform: `translateY(${blobY ? blobY - 140 : 0}px) perspective(900px) rotateY(${active * 360}deg)` }}
            >
              {/* Each new row flips the coin a full turn as it slides to it. */}
              <img ref={coinRef} className="expertise__coin" src="/media/coin.webp" alt="" decoding="async" draggable={false} />
              <canvas ref={coinGlRef} className="expertise__coin" style={{ display: 'none' }} />
            </div>
          </div>
        </div>

        <div className="expertise__cta" data-reveal="fade">
          <p>Have footage that needs a story?</p>
          <MagneticButton href={site.bookingUrl} external>
            Book a discovery call <ArrowUpRight size={18} strokeWidth={2.4} aria-hidden />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
