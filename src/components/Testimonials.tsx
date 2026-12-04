import { useRef } from 'react';
import { Quote } from 'lucide-react';
import { testimonials } from '../config/content';
import { useSectionReveal } from '../animation/reveal';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import './Testimonials.css';

/**
 * Section 09 — testimonials (text + video).
 * Hidden entirely while src/config/content.ts → `testimonials` is empty:
 * no testimonials were published on the original portfolio.
 */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return <TestimonialsInner />;
}

function TestimonialsInner() {
  const ref = useRef<HTMLElement>(null);
  useSectionReveal(ref);

  return (
    <section ref={ref} id="testimonials" className="section testimonials" aria-label="Testimonials">
      <div className="container">
        <Eyebrow index="09" label="Testimonials" />
        <RevealText as="h2" className="h-section testimonials__title" text="In their words." chromeWords={['words.']} />
        <div className="testimonials__grid" data-reveal="stagger">
          {testimonials.map((t, i) =>
            t.kind === 'text' ? (
              <figure key={i} className="testimonial testimonial--text">
                <Quote className="testimonial__mark" size={28} aria-hidden />
                <blockquote>{t.quote}</blockquote>
                <figcaption>
                  {t.avatar && <img src={t.avatar} alt="" loading="lazy" />}
                  <span>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            ) : (
              <figure key={i} className="testimonial testimonial--video">
                <video src={t.src} poster={t.poster} controls preload="none" playsInline />
                <figcaption>
                  <span>
                    <strong>{t.name}</strong>
                    <span>{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
