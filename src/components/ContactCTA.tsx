import { useRef } from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import { site } from '../config/site';
import { useSectionReveal } from '../animation/reveal';
import { RevealText } from './ui/RevealText';
import { MagneticButton } from './ui/MagneticButton';
import './ContactCTA.css';

/**
 * Section 10 — closing call to action. Framed by the same liquid chrome render as the
 * hero (the pre-rendered still), so the page bookends without a second WebGL scene.
 */
export function ContactCTA() {
  const ref = useRef<HTMLElement>(null);
  useSectionReveal(ref);

  return (
    <section ref={ref} id="contact" className="cta" aria-labelledby="cta-title">
      <div className="cta__chrome" aria-hidden data-reveal="scale">
        <div className="cta__chrome-img" data-parallax="0.06" />
      </div>
      <div className="cta__inner">
        <p className="eyebrow cta__eyebrow" data-reveal="fade">
          <span className="eyebrow__index">10</span>
          <span>Let’s talk</span>
        </p>
        <RevealText
          as="h2"
          className="h-display cta__title"
          text="Let’s Create Something Worth Watching."
          chromeWords={['Worth', 'Watching.']}
        />
        <p className="lead cta__lead" data-reveal="fade" id="cta-title">
          Book a 30-minute discovery call. Tell me about your channel and your next video — we’ll see if it’s a fit.
        </p>
        <div className="cta__actions" data-reveal="fade">
          <MagneticButton href={site.bookingUrl} className="btn btn--lg" external strength={0.35}>
            Book a discovery call <ArrowUpRight size={20} strokeWidth={2.4} aria-hidden />
          </MagneticButton>
          <a className="cta__mail link-underline" href={`mailto:${site.email}`}>
            <Mail size={16} aria-hidden /> {site.email}
          </a>
        </div>
      </div>
    </section>
  );
}
