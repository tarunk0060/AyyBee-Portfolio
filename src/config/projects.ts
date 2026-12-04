/**
 * Projects / content wins.
 * Links and snapshot images are taken from the "Content Wins" block of the existing portfolio.
 * Titles and channel names for YouTube items come from YouTube's public oEmbed data for each link.
 * The two Instagram reels have no public title, so they are labelled generically: replace freely.
 *
 * `metrics` is intentionally empty: the old site listed no numbers. Add verified figures only,
 * e.g. metrics: [{ value: 1200000, label: 'views', suffix: '+' }]
 *
 * `previewSrc`: optional short muted MP4 (in /public/media/previews) for hover-to-play.
 */
export interface Metric {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
}

export interface Project {
  id: string;
  title: string;
  client: string;
  platform: 'YouTube' | 'YouTube Shorts' | 'Instagram Reels';
  format: 'long' | 'short';
  href: string;
  /** Embed used by the full-screen player. */
  embed: { kind: 'youtube' | 'instagram'; id: string };
  thumbnail: string;
  /** Snapshot image from the existing portfolio's Content Wins block. */
  snapshot: string;
  previewSrc: string | null;
  metrics: Metric[];
  featured?: boolean;
}

const yt = (id: string, size: 'maxresdefault' | 'hqdefault' = 'hqdefault') =>
  `https://i.ytimg.com/vi/${id}/${size}.jpg`;

export const projects: Project[] = [
  {
    id: 'code-skool-frontend',
    title: 'Fastest Way To Learn Frontend Web Development and Actually Get Hired',
    client: 'The Code Skool',
    platform: 'YouTube',
    format: 'long',
    href: 'https://www.youtube.com/watch?v=tDvC5H1WvoU',
    embed: { kind: 'youtube', id: 'tDvC5H1WvoU' },
    thumbnail: yt('tDvC5H1WvoU', 'maxresdefault'),
    snapshot: '/media/wins/card1.png',
    previewSrc: null,
    metrics: [],
    featured: true,
  },
  {
    id: 'knox-hill-eminem',
    title: 'Eminem Has SEEN My Reactions?!',
    client: 'Knox Hill',
    platform: 'YouTube Shorts',
    format: 'short',
    href: 'https://youtube.com/shorts/ft0q_O0-8_U',
    embed: { kind: 'youtube', id: 'ft0q_O0-8_U' },
    thumbnail: yt('ft0q_O0-8_U'),
    snapshot: '/media/wins/card2.png',
    previewSrc: null,
    metrics: [],
  },
  {
    id: 'tv-regent-elevator',
    title: 'Captain America’s Elevator Fight Scene',
    client: 'The TV Regent',
    platform: 'YouTube Shorts',
    format: 'short',
    href: 'https://youtube.com/shorts/tkHmP7x6Wjs',
    embed: { kind: 'youtube', id: 'tkHmP7x6Wjs' },
    thumbnail: yt('tkHmP7x6Wjs'),
    snapshot: '/media/wins/card3.png',
    previewSrc: null,
    metrics: [],
  },
  {
    id: 'fashion-roadman-brand-name',
    title: 'How to come up with a name for your fashion brand?',
    client: 'Fashion Roadman',
    platform: 'YouTube Shorts',
    format: 'short',
    href: 'https://youtube.com/shorts/PI5Cc_6dRaA',
    embed: { kind: 'youtube', id: 'PI5Cc_6dRaA' },
    thumbnail: yt('PI5Cc_6dRaA'),
    snapshot: '/media/wins/card4.png',
    previewSrc: null,
    metrics: [],
  },
  {
    id: 'wello-blind-dating',
    title: 'Blind Dating with WELLO — Episode 1 teaser',
    client: 'Wello',
    platform: 'YouTube Shorts',
    format: 'short',
    href: 'https://youtube.com/shorts/U_2OzNEI-TE',
    embed: { kind: 'youtube', id: 'U_2OzNEI-TE' },
    thumbnail: yt('U_2OzNEI-TE'),
    snapshot: '/media/wins/card5.png',
    previewSrc: null,
    metrics: [],
  },
  {
    id: 'reel-c3jjk0',
    title: 'Instagram Reel',
    client: 'Instagram',
    platform: 'Instagram Reels',
    format: 'short',
    href: 'https://www.instagram.com/reel/C3JJk0HvkX6/',
    embed: { kind: 'instagram', id: 'C3JJk0HvkX6' },
    thumbnail: '/media/wins/card6.png',
    snapshot: '/media/wins/card6.png',
    previewSrc: null,
    metrics: [],
  },
  {
    id: 'reel-cvkt0u',
    title: 'Instagram Reel',
    client: 'Instagram',
    platform: 'Instagram Reels',
    format: 'short',
    href: 'https://www.instagram.com/reel/CvKT0uxNg39/',
    embed: { kind: 'instagram', id: 'CvKT0uxNg39' },
    thumbnail: '/media/wins/card8.png',
    snapshot: '/media/wins/card8.png',
    previewSrc: null,
    metrics: [],
  },
];
