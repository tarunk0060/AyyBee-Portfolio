import { useRef } from 'react';
import { ArrowUpRight, ImageIcon } from 'lucide-react';
import { about } from '../config/content';
import { portrait, site, socials } from '../config/site';
import { useSectionReveal } from '../animation/reveal';
import { useAuraPortrait } from '../hooks/useAuraPortrait';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import './About.css';

/** Section 08 — editorial introduction to Abhishek. */
export function About() {
  const ref = useRef<HTMLElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);
  const auraRef = useRef<HTMLCanvasElement>(null);
  useSectionReveal(ref);
  // Black flames, sparks and an ember rim light around the figure (lib/auraShader.ts).
  useAuraPortrait(photoRef, auraRef, '/media/about-portrait-aura.png');

  return (
    <section ref={ref} id="about" className="section about" aria-labelledby="about-title">
      <div className="container about__grid">
        <div className="about__portrait-col">
          {portrait ? (
            // The photo is shown as-is, drawn through the aura shader once it is ready.
            <figure className="about__portrait about__portrait--photo chrome-wipe" data-reveal="wipe">
              <img ref={photoRef} className="about__photo" src={portrait} alt={`${site.fullName}, ${site.brand}`} />
              <canvas
                ref={auraRef}
                className="about__photo"
                style={{ display: 'none' }}
                role="img"
                aria-label={`${site.fullName}, ${site.brand}`}
              />
            </figure>
          ) : (
            <>
              <figure className="about__portrait chrome-wipe" data-reveal="wipe">
                <span className="chrome-wipe__edge" aria-hidden />
                <div className="about__placeholder media" role="img" aria-label="Portrait placeholder">
                  <ImageIcon size={26} aria-hidden />
                  <span>Portrait coming soon</span>
                </div>
              </figure>
              <p className="about__caption">
                <span>{site.fullName}</span>
                <span>{site.brand} — independent</span>
              </p>
            </>
          )}
        </div>

        <div className="about__copy">
          <Eyebrow index="08" label="About AyyBee" />
          <RevealText as="h2" className="h-section about__title" text={about.heading} chromeWords={['purpose.']} />
          <div data-reveal="stagger" className="about__text" id="about-title">
            {about.paragraphs.map((p) => (
              <p key={p.slice(0, 16)}>{p}</p>
            ))}
          </div>

          <dl className="about__philosophy" data-reveal="stagger">
            {about.philosophy.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>

          <ul className="about__socials" data-reveal="stagger">
            {socials.map((s) => (
              <li key={s.label}>
                <a className="link-underline" href={s.href} target="_blank" rel="noreferrer">
                  {s.label} <ArrowUpRight size={14} aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
