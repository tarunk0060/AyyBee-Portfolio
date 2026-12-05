import { useRef, useState } from 'react';
import { ArrowUpRight, ImageOff } from 'lucide-react';
import { clients, combinedClientAudience } from '../config/clients';
import { projects, type Metric, type Project } from '../config/projects';
import { formatCompact, useSectionReveal } from '../animation/reveal';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import { CountUp } from './ui/CountUp';
import { LoopCarousel } from './ui/LoopCarousel';
import { CAROUSEL_QUERY, useMediaQuery } from '../hooks/useMediaQuery';
import './ContentWins.css';

/** Reusable big-number stat. */
export function StatFigure({
  value,
  label,
  detail,
  format,
  suffix,
}: {
  value: number;
  label: string;
  detail?: string;
  format?: (n: number) => string;
  suffix?: string;
}) {
  return (
    <div className="stat">
      <CountUp className="stat__value chrome-text" value={value} format={format} suffix={suffix} />
      <p className="stat__label">{label}</p>
      {detail && <p className="note stat__detail">{detail}</p>}
    </div>
  );
}

/** Reusable result row: verified metrics only (renders nothing if none are set). */
export function MetricList({ metrics }: { metrics: Metric[] }) {
  if (!metrics.length) return null;
  return (
    <dl className="metrics">
      {metrics.map((m) => (
        <div key={m.label}>
          <dt>{m.label}</dt>
          <dd>
            <CountUp value={m.value} format={(n) => formatCompact(n)} prefix={m.prefix} suffix={m.suffix} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Reusable content-win card: snapshot from the original portfolio + link + optional metrics. */
export function ResultCard({ project, index }: { project: Project; index: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <article className={`win win--${index}`}>
      <a href={project.href} target="_blank" rel="noreferrer" className="win__media chrome-wipe" data-reveal="wipe">
        <span className="chrome-wipe__edge" aria-hidden />
        {broken ? (
          <span className="win__missing media">
            <ImageOff size={22} aria-hidden />
            Snapshot unavailable
          </span>
        ) : (
          <img
            src={project.snapshot}
            alt={`Snapshot: ${project.title} — ${project.client}`}
            decoding="async"
            onError={() => setBroken(true)}
          />
        )}
      </a>
      <div className="win__body" data-reveal="fade">
        <p className="win__meta">
          <span>{String(index + 1).padStart(2, '0')}</span>
          <span>{project.platform}</span>
          <span>{project.client}</span>
        </p>
        <h3 className="win__title">{project.title}</h3>
        <MetricList metrics={project.metrics} />
        <a className="win__link link-underline" href={project.href} target="_blank" rel="noreferrer">
          View on {project.platform.startsWith('Instagram') ? 'Instagram' : 'YouTube'} <ArrowUpRight size={15} aria-hidden />
        </a>
      </div>
    </article>
  );
}

/** Section 04 — content wins (no invented numbers: only data present on the original site). */
export function ContentWins() {
  const ref = useRef<HTMLElement>(null);
  const carousel = useMediaQuery(CAROUSEL_QUERY);
  useSectionReveal(ref);

  return (
    <section ref={ref} id="wins" className="section wins" aria-labelledby="wins-title">
      <div className="container">
        <Eyebrow index="04" label="Content wins" />
        <div className="wins__head">
          <RevealText as="h2" className="h-section" text="Designed to make an impact." chromeWords={['impact.']} />
          <p className="lead" data-reveal="fade" id="wins-title">
            Strategic, engaging, and built to deliver results — a selection of edits that went live on some of the channels
            I’ve worked with.
          </p>
        </div>

        <div className="stats" data-reveal="stagger">
          <StatFigure value={clients.length} label="Creators & brands edited for" />
          <StatFigure
            value={combinedClientAudience}
            format={(n) => (n >= 1_000_000 ? (Math.floor(n / 100_000) / 10).toFixed(1) + 'M' : formatCompact(n))}
            suffix="+"
            label="Combined audience of those channels"
            detail="Clients’ own subscriber & follower counts — not views or results."
          />
          <StatFigure value={projects.length} label="Featured content wins" />
        </div>

        {/* On small screens the cards drift by in a looping row instead of a long column. */}
        {carousel ? (
          <LoopCarousel
            className="wins__loop"
            items={projects}
            label="Content wins"
            render={(p, i) => <ResultCard project={p} index={i} />}
          />
        ) : (
          <div className="wins__grid">
            {projects.map((p, i) => (
              <ResultCard key={p.id} project={p} index={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
