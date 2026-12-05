/**
 * Central site configuration.
 * Everything a non-developer may want to change lives in /src/config.
 * Source of truth for the original content: https://frostlinecinematics.carrd.co/
 */

export const site = {
  brand: 'AyyBee',
  fullName: 'Abhishek Chaudhary',
  role: 'Video Editor & Creative Storyteller',
  /** Taglines taken verbatim from the existing portfolio. */
  tagline: 'From script to screen, I make every second count.',
  impactLine: 'Strategic, engaging, and built to deliver results.',
  purposeLine: 'From planning to final cut — I’ve got you.',
  alwaysCreating: 'Always Creating',

  /** Discovery call. The old link carried a stale `?month=2025-06` param, removed here. */
  bookingUrl: 'https://calendly.com/ayybeepro/30min',
  email: 'frostlinecinematics@gmail.com',
  /** Full YouTube playlist linked as "View portfolio" on the old site. */
  portfolioPlaylistUrl:
    'https://youtube.com/playlist?list=PLB_vWAcTvU8GDtu22wIbyqaHm_PpV-7vD',
} as const;

export interface SocialLink {
  label: string;
  href: string;
  icon: 'linkedin' | 'x' | 'instagram' | 'mail' | 'calendar';
}

export const socials: SocialLink[] = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ayybeepro/', icon: 'linkedin' },
  { label: 'X', href: 'https://x.com/ayybeepro', icon: 'x' },
  { label: 'Instagram', href: 'https://www.instagram.com/ayybeepro', icon: 'instagram' },
];

export const legalLinks = [
  { label: 'Terms of Service', href: 'https://frostlinecinematics-terms.carrd.co/' },
  { label: 'Privacy Policy', href: 'https://frostlinecinematics-privacy.carrd.co/' },
  { label: 'Cancellation & Refund Policy', href: 'https://frostlinecinematics-refunds.carrd.co/' },
];

export const navLinks = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
];

/** Hero copy (the first screen). */
export const hero = {
  eyebrow: ['Creative', 'Portfolio'],
  established: ['Est.', '2020'],
  role: 'Video Editor & Motion Designer',
  intro: ['Turning raw footage into cinematic, high-impact visuals', 'through editing, motion and storytelling.'],
  availability: 'Available for projects',
  primaryCta: { label: 'View work', href: '#work' },
  secondaryCta: { label: 'About me', href: '#about' },
};

/**
 * Video sales letter (Section 02).
 * Leave all three null to show the "coming soon" placeholder.
 * - `src`: self-hosted MP4/WebM, e.g. '/media/vsl.mp4' (put the file in /public/media)
 * - `youtubeId`: alternatively, a YouTube video id
 * - `poster`: optional poster image, e.g. '/media/vsl-poster.jpg'
 */
export const vsl: { src: string | null; youtubeId: string | null; poster: string | null } = {
  src: null,
  youtubeId: null,
  poster: null,
};

/**
 * About section portrait. Set to e.g. '/media/portrait.jpg' once a real photo is available.
 * While null, a clearly labelled placeholder is shown (no generated portrait).
 */
export const portrait: string | null = '/media/about-portrait.webp';
