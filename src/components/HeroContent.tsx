import { ArrowUpRight } from 'lucide-react';
import { site } from '../config/site';

/** Hero intro, set on the right-hand side: name, two-sentence line and the booking button. */
export function HeroContent() {
  return (
    <div className="hero-intro">
      <h1 className="hero-intro__name">{site.fullName}</h1>
      <p className="hero-intro__text">
        I edit videos that keep people watching. From script to screen, I make every second count.
      </p>
      <a href={site.bookingUrl} target="_blank" rel="noreferrer" className="btn hero-intro__cta">
        Let’s Work <ArrowUpRight size={17} strokeWidth={2.4} aria-hidden />
      </a>
    </div>
  );
}
