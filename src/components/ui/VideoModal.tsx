import { useEffect, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { gsap } from 'gsap';
import { X } from 'lucide-react';
import type { Project } from '../../config/projects';
import { prefersReducedMotion } from '../../hooks/useReducedMotion';
import { setScrollLocked } from '../../hooks/useLenis';
import './VideoModal.css';

interface VideoModalProps {
  project: Project;
  /** Bounding rect of the tile that opened the modal (for the expansion transition). */
  origin: DOMRect | null;
  onClose: () => void;
}

/**
 * Full-screen player. The frame expands from the clicked tile (FLIP) and the
 * embed is only mounted once the modal opens, so no video loads until needed.
 */
export function VideoModal({ project, origin, onClose }: VideoModalProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const vertical = project.format === 'short';

  const src =
    project.embed.kind === 'youtube'
      ? `https://www.youtube-nocookie.com/embed/${project.embed.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
      : `https://www.instagram.com/reel/${project.embed.id}/embed`;

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const backdrop = backdropRef.current;
    if (!frame || !backdrop) return;
    if (prefersReducedMotion() || !origin) {
      gsap.set(backdrop, { autoAlpha: 1 });
      return;
    }
    const end = frame.getBoundingClientRect();
    gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' });
    gsap.fromTo(
      frame,
      {
        x: origin.left - end.left,
        y: origin.top - end.top,
        scaleX: origin.width / end.width,
        scaleY: origin.height / end.height,
        borderRadius: 14,
      },
      { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 18, duration: 0.85, ease: 'expo.inOut', transformOrigin: '0 0' },
    );
  }, [origin]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    const frame = frameRef.current;
    if (!frame || prefersReducedMotion() || !origin) return onClose();
    const end = frame.getBoundingClientRect();
    gsap.to(backdropRef.current, { autoAlpha: 0, duration: 0.5, delay: 0.2 });
    gsap.to(frame, {
      x: origin.left - end.left,
      y: origin.top - end.top,
      scaleX: origin.width / end.width,
      scaleY: origin.height / end.height,
      autoAlpha: 0,
      duration: 0.6,
      ease: 'expo.inOut',
      transformOrigin: '0 0',
      onComplete: onClose,
    });
  };

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    setScrollLocked(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      setScrollLocked(false);
      prev?.focus();
    };
  }, []);

  return createPortal(
    <div className="vmodal" role="dialog" aria-modal="true" aria-label={`${project.title} — ${project.client}`}>
      <div ref={backdropRef} className="vmodal__backdrop" onClick={close} />
      <div className={`vmodal__stage ${vertical ? 'is-vertical' : ''}`}>
        <div ref={frameRef} className="vmodal__frame">
          <iframe
            src={src}
            title={project.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
            allowFullScreen
          />
        </div>
        <div className="vmodal__caption">
          <span>{project.client}</span>
          <strong>{project.title}</strong>
          <a href={project.href} target="_blank" rel="noreferrer" className="link-underline">
            Open original
          </a>
        </div>
      </div>
      <button ref={closeRef} className="vmodal__close" onClick={close} aria-label="Close video">
        <X size={22} />
      </button>
    </div>,
    document.body,
  );
}
