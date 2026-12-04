import { useRef } from 'react';
import { ArrowUpRight, ImageIcon } from 'lucide-react';
import { about } from '../config/content';
import { portrait, site, socials } from '../config/site';
import { useSectionReveal } from '../animation/reveal';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import './About.css';

/** Section 08 — editorial introduction to Abhishek. */
export function About() {
  const ref = useRef<HTMLElement>(null);
  useSectionReveal(ref);

  return (
    <section ref={ref} id="about" className="section about" aria-labelledby="about-title">
      <div className="container about__grid">
        <div className="about__portrait-col">
          {portrait ? (
            // The supplied card already carries its own frame and caption, so it is shown as-is.
            <figure className="about__portrait about__portrait--photo chrome-wipe" data-reveal="wipe">
              <img className="about__photo" src={portrait} alt={`${site.fullName}, ${site.brand}`} loading="lazy" />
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
