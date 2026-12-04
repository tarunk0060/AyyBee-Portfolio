import { ArrowUpRight } from 'lucide-react';
import { legalLinks, navLinks, site, socials } from '../config/site';
import { scrollToHash } from '../hooks/useLenis';
import './Footer.css';

export function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <div className="footer__top">
        <div className="footer__brand">
          <a
            href="#top"
            className="footer__wordmark"
            onClick={(e) => {
              e.preventDefault();
              scrollToHash('#top');
            }}
          >
            {site.brand}
            <sup>®</sup>
          </a>
          <p>{site.tagline}</p>
        </div>

        <nav className="footer__cols" aria-label="Footer">
          <div>
            <h3>Navigate</h3>
            <ul>
              {navLinks.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    className="link-underline"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToHash(l.href);
                    }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
              <li>
                <a href={site.bookingUrl} target="_blank" rel="noreferrer" className="link-underline">
                  Book a call <ArrowUpRight size={13} aria-hidden />
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3>Connect</h3>
            <ul>
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} target="_blank" rel="noreferrer" className="link-underline">
                    {s.label} <ArrowUpRight size={13} aria-hidden />
                  </a>
                </li>
              ))}
              <li>
                <a href={`mailto:${site.email}`} className="link-underline">
                  Email
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h3>Legal</h3>
            <ul>
              {legalLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} target="_blank" rel="noreferrer" className="link-underline">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>

      <div className="footer__bottom">
        <span>
          © {year} {site.brand} · {site.fullName}
        </span>
        <span>{site.alwaysCreating}</span>
      </div>
    </footer>
  );
}
