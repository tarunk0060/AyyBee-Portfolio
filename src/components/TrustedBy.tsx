import { useRef } from 'react';
import { ArrowUpRight, Instagram, Linkedin, Youtube } from 'lucide-react';
import { clients, type Client } from '../config/clients';
import { formatCompact, useSectionReveal } from '../animation/reveal';
import { Eyebrow } from './ui/Eyebrow';
import { RevealText } from './ui/RevealText';
import './TrustedBy.css';

const PlatformIcon = ({ platform }: { platform: Client['platform'] }) =>
  platform === 'YouTube' ? (
    <Youtube size={15} aria-hidden />
  ) : platform === 'Instagram' ? (
    <Instagram size={15} aria-hidden />
  ) : (
    <Linkedin size={15} aria-hidden />
  );

const initials = (name: string) =>
  name
    .replace(/^The\s+/i, '')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

function ClientItem({ client, hidden }: { client: Client; hidden?: boolean }) {
  return (
    <li className="client" aria-hidden={hidden || undefined}>
      <a href={client.href} target="_blank" rel="noreferrer" tabIndex={hidden ? -1 : undefined}>
        <span className="client__avatar">
          {client.image ? <img src={client.image} alt="" /> : <span>{initials(client.name)}</span>}
        </span>
        <span className="client__body">
          <span className="client__name">
            {client.name}
            <ArrowUpRight size={18} className="client__arrow" aria-hidden />
          </span>
          <span className="client__meta">
            <PlatformIcon platform={client.platform} />
            {client.audience ? (
              <>
                {formatCompact(client.audience)} {client.audienceLabel}
              </>
            ) : (
              `${client.platform} client`
            )}
          </span>
        </span>
      </a>
    </li>
  );
}

const half = Math.ceil(clients.length / 2);
const ROWS = [clients.slice(0, half), clients.slice(half)];

/** Section 03 — clients & collaborators from the existing portfolio. */
export function TrustedBy() {
  const ref = useRef<HTMLElement>(null);
  useSectionReveal(ref);

  return (
    <section ref={ref} id="clients" className="section trusted" aria-labelledby="trusted-title">
      <div className="container trusted__head">
        <Eyebrow index="03" label="Trusted by" />
        <div className="trusted__row">
          <RevealText as="h2" className="h-section" text="Creators and brands I’ve edited for." chromeWords={['edited', 'for.']} />
          <p className="note trusted__note" data-reveal="fade" id="trusted-title">
            Audience figures are each creator’s own channel or profile size — not results attributed to AyyBee.
          </p>
        </div>
      </div>

      {/* Two rows, each with half of the clients, moving in opposite directions. Each row repeats
          its clients four times (only the first set is focusable and read out): two sets make
          one loop, long enough to fill wide screens, and the other two make the loop seamless. */}
      <div className="marquee" data-reveal="fade">
        {ROWS.map((row, r) => (
          <ul key={r} className={`marquee__track${r % 2 ? ' marquee__track--reverse' : ''}`}>
            {[0, 1, 2, 3].flatMap((copy) =>
              row.map((c) => <ClientItem key={`${c.name}-${copy}`} client={c} hidden={copy > 0} />),
            )}
          </ul>
        ))}
      </div>
    </section>
  );
}
