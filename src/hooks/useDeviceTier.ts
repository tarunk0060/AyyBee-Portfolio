/**
 * Rough capability tiering for the WebGL hero.
 *  - 'none': WebGL unavailable → static chrome image
 *  - 'low' : phones / low-core / low-memory devices → lighter geometry, no MSAA
 *  - 'high': desktops & capable laptops
 * Append `?chrome=static|low|high` to the URL to force a tier while testing.
 */
export type DeviceTier = 'none' | 'low' | 'high';

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function getDeviceTier(): DeviceTier {
  if (typeof window === 'undefined') return 'none';
  const forced = new URLSearchParams(window.location.search).get('chrome');
  if (forced === 'static') return 'none';
  if (forced === 'low' || forced === 'high') return forced;
  if (!hasWebGL()) return 'none';

  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return 'none';
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = window.innerWidth < 900;
  if ((coarse && small) || cores <= 4 || memory <= 4) return 'low';
  return 'high';
}
