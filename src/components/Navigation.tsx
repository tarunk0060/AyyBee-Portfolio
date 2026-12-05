import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { hero, navLinks, site } from '../config/site';
import { scrollToHash, setScrollLocked } from '../hooks/useLenis';
import './Navigation.css';

export function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (open) setScrollLocked(true);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (open) setScrollLocked(false);
    };
  }, [open]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) return;
    e.preventDefault();
    setOpen(false);
    scrollToHash(href);
  };

  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''} ${open ? 'nav--open' : ''}`}>
      <div className="nav__inner">
        <a href="#top" className="nav__brand" onClick={(e) => go(e, '#top')} aria-label={`${site.brand} — back to top`}>
          {site.brand}
          <sup>®</sup>
        </a>

        <nav className="nav__links" aria-label="Primary">
          {navLinks.map((l) => (
            <a key={l.href} href={l.href} className="nav__link" onClick={(e) => go(e, l.href)}>
              <span className="nav__link-clip">
                <span>{l.label}</span>
              </span>
            </a>
          ))}
        </nav>

        <a href="#contact" className="nav__status" onClick={(e) => go(e, '#contact')}>
          {hero.availability}
          <i className="nav__status-dot" aria-hidden />
        </a>

        <button
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div id="mobile-menu" className="nav__sheet" hidden={!open}>
        <nav aria-label="Mobile">
          {navLinks.map((l, i) => (
            <a key={l.href} href={l.href} onClick={(e) => go(e, l.href)} style={{ transitionDelay: `${80 + i * 60}ms` }}>
              <span className="nav__sheet-index">0{i + 1}</span>
              {l.label}
            </a>
          ))}
        </nav>
        <a className="btn btn--lg" href={site.bookingUrl} target="_blank" rel="noreferrer">
          Let’s Work <ArrowUpRight size={18} aria-hidden />
        </a>
      </div>
    </header>
  );
}
