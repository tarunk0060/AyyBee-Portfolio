import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { processStages } from '../config/content';
import { useSectionReveal } from '../animation/reveal';
import { prefersReducedMotion } from '../hooks/useReducedMotion';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import './EditingProcess.css';

gsap.registerPlugin(ScrollTrigger);

/** Deterministic pseudo-random waveform so it renders identically every time. */
function makeWave(count: number) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: count }, (_, i) => {
    const env = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.045) * Math.cos(i * 0.013));
    return Math.max(0.08, env * (0.4 + rnd() * 0.6));
  });
}

const FPS = 24;
const TOTAL_SECONDS = 150;
const toTimecode = (p: number) => {
  const total = p * TOTAL_SECONDS;
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const f = Math.floor((total % 1) * FPS);
  return `00:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
};

/**
 * Section 07 — the process as an editing timeline. The playhead follows scroll position
 * (no hijacking: the page scrolls normally, the playhead just reflects progress).
 */
export function EditingProcess() {
  const ref = useRef<HTMLElement>(null);
  const tracksRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const playedRef = useRef<SVGRectElement>(null);
  const [active, setActive] = useState(0);
  useSectionReveal(ref);

  const wave = useMemo(() => makeWave(180), []);
  const totalSpan = processStages.reduce((s, st) => s + st.span, 0);
  const bounds = useMemo(() => {
    let acc = 0;
    return processStages.map((st) => {
      const start = acc / totalSpan;
      acc += st.span;
      return [start, acc / totalSpan] as const;
    });
  }, [totalSpan]);

  useLayoutEffect(() => {
    const root = tracksRef.current;
    if (!root) return;
    const setProgress = (p: number) => {
      if (playheadRef.current) playheadRef.current.style.left = `${p * 100}%`;
      if (playedRef.current) playedRef.current.setAttribute('width', String(p * 1000));
      if (tcRef.current) tcRef.current.textContent = toTimecode(p);
      const idx = bounds.findIndex(([a, b]) => p >= a && p < b);
      setActive((prev) => {
        const next = idx === -1 ? processStages.length - 1 : idx;
        return prev === next ? prev : next;
      });
    };
    if (prefersReducedMotion()) {
      setProgress(0.02);
      return;
    }
    setProgress(0);
    // The playhead reaches Final Delivery while the timeline is still in full view: it runs
    // from the timeline entering the lower part of the screen until its bottom edge passes
    // just above the middle (the stage descriptions are on screen below it by then).
    const st = ScrollTrigger.create({
      trigger: root,
      start: 'top 85%',
      end: 'bottom 45%',
      scrub: 0.4,
      onUpdate: (self) => setProgress(Math.min(self.progress, 0.999)),
    });
    return () => st.kill();
  }, [bounds]);

  return (
    <section ref={ref} id="process" className="section process" aria-labelledby="process-title">
      <div className="container">
        <Eyebrow index="07" label="Process" />
        <div className="process__head">
          <RevealText as="h2" className="h-section" text="From planning to final cut." chromeWords={['final', 'cut.']} />
          <p className="lead" data-reveal="fade" id="process-title">
            Five stages, one clear timeline. You always know where your project is and what comes next.
          </p>
        </div>

        <div className="nle" data-reveal="fade" aria-hidden>
          <div className="nle__bar">
            <span className="nle__dots">
              <i />
              <i />
              <i />
            </span>
            <span className="nle__name">AyyBee — Project timeline</span>
            <span ref={tcRef} className="nle__tc">
              00:00:00:00
            </span>
          </div>

          <div ref={tracksRef} className="nle__body">
            <div className="nle__ruler">
              {Array.from({ length: 11 }, (_, i) => (
                <span key={i} style={{ left: `${i * 10}%` }}>
                  {toTimecode(i / 10).slice(3, 8)}
                </span>
              ))}
            </div>

            <div className="nle__track">
              <span className="nle__label">V1</span>
              <div className="nle__lane">
                {processStages.map((st, i) => (
                  <div
                    key={st.id}
                    className={`nle__clip ${i === active ? 'is-active' : ''} ${i < active ? 'is-done' : ''}`}
                    style={{ flexGrow: st.span }}
                  >
                    <span className="nle__clip-n">0{i + 1}</span>
                    <span className="nle__clip-t">{st.title}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="nle__track">
              <span className="nle__label">A1</span>
              <div className="nle__lane nle__lane--audio">
                <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className="nle__wave">
                  <defs>
                    <clipPath id="wave-played">
                      <rect ref={playedRef} x="0" y="0" width="0" height="60" />
                    </clipPath>
                  </defs>
                  <g className="nle__wave-base">
                    {wave.map((h, i) => (
                      <rect key={i} x={i * (1000 / wave.length)} y={30 - h * 26} width={2.4} height={h * 52} rx={1.2} />
                    ))}
                  </g>
                  <g className="nle__wave-played" clipPath="url(#wave-played)">
                    {wave.map((h, i) => (
                      <rect key={i} x={i * (1000 / wave.length)} y={30 - h * 26} width={2.4} height={h * 52} rx={1.2} />
                    ))}
                  </g>
                </svg>
              </div>
            </div>

            <div className="nle__playhead-area">
              <div ref={playheadRef} className="nle__playhead">
                <span />
              </div>
            </div>
          </div>
        </div>

        <ol className="stages">
          {processStages.map((st, i) => (
            <li key={st.id} className={`stage ${i === active ? 'is-active' : ''}`} style={{ flexGrow: st.span }}>
              <span className="stage__n">0{i + 1}</span>
              <h3 className="stage__t">{st.title}</h3>
              <p className="stage__d">{st.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
