/**
 * Clients & collaborators, as listed on the existing portfolio.
 * `audience` is the CLIENT'S OWN channel/profile size as shown on the old site.
 * It is not a result achieved by AyyBee and is always labelled that way in the UI.
 * `image` is optional: drop a square image into /public/media/clients and set the path.
 */
export interface Client {
  name: string;
  platform: 'YouTube' | 'Instagram' | 'LinkedIn';
  audience: number | null;
  audienceLabel: string | null;
  href: string;
  image: string | null;
}

export const clients: Client[] = [
  { name: 'Knox Hill', platform: 'YouTube', audience: 1_570_000, audienceLabel: 'subscribers', href: 'https://www.youtube.com/@KnoxHill', image: null },
  { name: 'Austin Hines', platform: 'YouTube', audience: 658_000, audienceLabel: 'subscribers', href: 'https://www.youtube.com/@AustinHines', image: null },
  { name: 'The Code Skool', platform: 'YouTube', audience: 196_000, audienceLabel: 'subscribers', href: 'https://www.youtube.com/@TheCodeSkool', image: null },
  { name: 'The TV Regent', platform: 'YouTube', audience: 547_000, audienceLabel: 'subscribers', href: 'https://www.youtube.com/@TheTVRegent', image: null },
  { name: 'Fashion Roadman', platform: 'YouTube', audience: 138_000, audienceLabel: 'subscribers', href: 'https://www.youtube.com/@FashionRoadman', image: null },
  { name: 'Christian Edoria', platform: 'Instagram', audience: 21_900, audienceLabel: 'followers', href: 'https://www.instagram.com/chrisedoria', image: null },
  { name: 'Wello', platform: 'YouTube', audience: 30_600, audienceLabel: 'subscribers', href: 'https://www.youtube.com/@WELLOshow', image: null },
  { name: 'Noah Hutton', platform: 'LinkedIn', audience: null, audienceLabel: null, href: 'https://www.linkedin.com/in/noahhutton', image: null },
];

/** Sum of the listed client audiences (derived, not a result). */
export const combinedClientAudience = clients.reduce((sum, c) => sum + (c.audience ?? 0), 0);
