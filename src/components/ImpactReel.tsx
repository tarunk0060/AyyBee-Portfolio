import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Pause, Play } from 'lucide-react';
import { site } from '../config/site';
import { useSectionReveal } from '../animation/reveal';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import { MagneticButton } from './ui/MagneticButton';
import { RevealText } from './ui/RevealText';
import './ImpactReel.css';

gsap.registerPlugin(ScrollTrigger);

const REEL = { src: '/media/impact-reel.mp4', poster: '/media/impact-reel-poster.jpg' };

const timecode = (t: number) => {
  const s = Math.floor(t);
  return `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/**
 * The edit reel from the original portfolio's "Designed to make an impact" section, as a
 * full-width background video with the same headline, line and "View portfolio" link.
 *
 * The video is muted and loops. It only loads and plays while the section is on screen, and the
 * button in the corner pauses it (it stays paused until played again). With reduced motion it
 * does not start by itself: the poster shows until it is played. On scroll, the frame opens from
 * a rounded window to the full width.
 */
export function ImpactReel() {
  const ref = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const userPaused = useRef(prefersReducedMotion());
  const [playing, setPlaying] = useState(false);
  useSectionReveal(ref);

  // Play while on screen (and not paused by the visitor), pause when off screen.
  useEffect(() => {
    const section = ref.current;
    const video = videoRef.current;
    if (!section || !video) return;
    video.muted = true; // React does not reflect the muted attribute; autoplay needs it set
    let visible = false;
    const sync = () => {
      if (visible && !userPaused.current && !document.hidden) void video.play().catch(() => undefined);
      else video.pause();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { rootMargin: '15% 0px' },
    );
    io.observe(section);
    document.addEventListener('visibilitychange', sync);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
      video.pause();
    };
  }, []);

  // The frame opens from a rounded window to the full width as the section scrolls in.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      frame,
      { clipPath: 'inset(7% 6% 7% 6% round 28px)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 0px)',
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'top 15%', scrub: 0.4 },
      },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  const toggle = () => {
    const video = videoRef.current;
    if (!video) return;
    userPaused.current = !video.paused;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };

  return (
    <section ref={ref} id="reel" className="impact" aria-labelledby="impact-title">
      <div ref={frameRef} className="impact__frame">
        <video
          ref={videoRef}
          className="impact__video"
          src={REEL.src}
          poster={REEL.poster}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          tabIndex={-1}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(e) => {
            if (tcRef.current) tcRef.current.textContent = timecode(e.currentTarget.currentTime);
          }}
        />
        <div className="impact__shade" aria-hidden />
      </div>

      <div className="impact__content">
        <RevealText
          as="h2"
          className="h-display impact__title"
          text="Designed to make an impact."
          chromeWords={['impact.']}
        />
        <p className="lead impact__line" data-reveal="fade" id="impact-title">
          {site.impactLine}
        </p>
        <div data-reveal="fade">
          <MagneticButton href={site.portfolioPlaylistUrl} className="btn btn--ghost impact__btn" external>
            View portfolio on YT <ArrowUpRight size={18} aria-hidden />
          </MagneticButton>
        </div>
      </div>

      <div className="impact__bar">
        <p className="impact__label" aria-hidden>
          <i className={`impact__dot ${playing ? 'is-on' : ''}`} />
          Reel <span ref={tcRef}>00:00:00</span>
        </p>
        <button
          type="button"
          className="impact__toggle"
          onClick={toggle}
          aria-label={playing ? 'Pause the background reel' : 'Play the background reel'}
        >
          {playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}
        </button>
      </div>
    </section>
  );
}
