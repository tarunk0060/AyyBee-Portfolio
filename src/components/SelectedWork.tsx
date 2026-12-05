import { useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { projects, type Project } from '../config/projects';
import { site } from '../config/site';
import { useSectionReveal } from '../animation/reveal';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import { VideoModal } from './ui/VideoModal';
import { LoopCarousel } from './ui/LoopCarousel';
import { CAROUSEL_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import './SelectedWork.css';

interface TileProps {
  project: Project;
  index: number;
  onOpen: (p: Project, rect: DOMRect) => void;
}

/**
 * A curated project tile: cinematic aspect ratio, subtle 3D tilt toward the cursor,
 * hover-to-play muted preview when `previewSrc` is set, full-screen player on click.
 */
function ProjectTile({ project, index, onOpen }: TileProps) {
  const mediaRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [thumbSrc, setThumbSrc] = useState(project.thumbnail);

  const onMove = (e: React.PointerEvent) => {
    const el = mediaRef.current;
    if (!el || e.pointerType !== 'mouse' || prefersReducedMotion()) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--rx', `${(-py * 5).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(px * 6).toFixed(2)}deg`);
    el.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
    el.style.setProperty('--my', `${(py + 0.5) * 100}%`);
  };
  const onEnter = () => {
    const v = videoRef.current;
    if (v) {
      v.preload = 'auto';
      v.play().catch(() => undefined);
    }
  };
  const onLeave = () => {
    const el = mediaRef.current;
    el?.style.setProperty('--rx', '0deg');
    el?.style.setProperty('--ry', '0deg');
    const v = videoRef.current;
    if (v) v.pause();
  };

  return (
    <article className={`tile tile--${project.format} tile--n${index}${project.platform === 'Instagram Reels' ? ' tile--reel' : ''}`} data-parallax={project.featured ? undefined : index % 2 ? '0.08' : '0.03'}>
      <button
        ref={mediaRef}
        className="tile__media"
        onPointerMove={onMove}
        onPointerEnter={onEnter}
        onPointerLeave={onLeave}
        onClick={() => mediaRef.current && onOpen(project, mediaRef.current.getBoundingClientRect())}
        aria-label={`Play “${project.title}” — ${project.client}`}
      >
        <span className="tile__inner chrome-wipe" data-reveal="wipe">
          <span className="chrome-wipe__edge" aria-hidden />
          <img
            className="media"
            src={thumbSrc}
            alt=""
            decoding="async"
            onError={() => {
              // maxres thumbnails don't exist for every video: fall back once.
              if (thumbSrc.includes('maxresdefault')) setThumbSrc(thumbSrc.replace('maxresdefault', 'hqdefault'));
            }}
          />
          {project.previewSrc && (
            <video ref={videoRef} className="tile__preview" src={project.previewSrc} muted loop playsInline preload="none" />
          )}
          <span className="tile__shine" aria-hidden />
          <span className="tile__play" aria-hidden>
            <Play size={16} fill="currentColor" /> Play
          </span>
        </span>
      </button>
      <div className="tile__caption">
        <span className="tile__index">{String(index + 1).padStart(2, '0')}</span>
        <div>
          <h3 className="tile__title">{project.title}</h3>
          <p className="tile__meta">
            {project.client} · {project.platform}
          </p>
        </div>
      </div>
    </article>
  );
}

/** Section 05 — selected work, asymmetric editorial layout. */
export function SelectedWork() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState<{ project: Project; rect: DOMRect } | null>(null);
  const carousel = useMediaQuery(CAROUSEL_QUERY);
  useSectionReveal(ref);
  const open = (project: Project, rect: DOMRect) => setActive({ project, rect });

  const featured = projects.find((p) => p.featured) ?? projects[0];
  const rest = projects.filter((p) => p !== featured);

  return (
    <section ref={ref} id="work" className="section work" aria-labelledby="work-title">
      <div className="container">
        <Eyebrow index="05" label="Selected work" />
        <div className="work__head">
          <RevealText as="h2" className="h-section" text="Selected edits." chromeWords={['edits.']} />
          <a className="btn btn--ghost" href={site.portfolioPlaylistUrl} target="_blank" rel="noreferrer" data-reveal="fade">
            Full portfolio on YouTube <ArrowUpRight size={17} aria-hidden />
          </a>
        </div>
        <p className="sr-only" id="work-title">
          Selected video projects
        </p>

        <div className="work__featured">
          <ProjectTile project={featured} index={0} onOpen={open} />
        </div>

        {/* On small screens the shorts and reels drift by in a looping row instead of a long grid. */}
        {carousel ? (
          <LoopCarousel
            className="work__loop"
            items={rest}
            label="More selected work"
            render={(p, i) => <ProjectTile project={p} index={i + 1} onOpen={open} />}
          />
        ) : (
          <div className="work__shorts">
            {rest.map((p, i) => (
              <ProjectTile key={p.id} project={p} index={i + 1} onOpen={open} />
            ))}
          </div>
        )}
      </div>

      {active && <VideoModal project={active.project} origin={active.rect} onClose={() => setActive(null)} />}
    </section>
  );
}
