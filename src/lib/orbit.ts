/*
 * The thin orbit around the hero wordmark, in design-frame pixels (1672 × 941; the letters' box
 * is x 267–1405 from y 270). Shared by the ring (HeroContent) and the snowflake that rides it
 * (OrbitFlake).
 */
export const ORBIT = { cx: 855, cy: 407, rx: 698, ry: 151, angle: -12.6 };

/**
 * A point on the orbit. `t` is the angle around the ring before its tilt: 0 is the far right end,
 * and it increases clockwise on screen, so sin(t) > 0 is the near (lower) half of the ring.
 */
export const onOrbit = (t: number) => {
  const a = (ORBIT.angle * Math.PI) / 180;
  const x = ORBIT.rx * Math.cos(t);
  const y = ORBIT.ry * Math.sin(t);
  return { x: ORBIT.cx + x * Math.cos(a) - y * Math.sin(a), y: ORBIT.cy + x * Math.sin(a) + y * Math.cos(a) };
};

/** Where the snowflake first appears: the far right of the ring, where the ring closes as it draws. */
export const FLAKE_START_T = -0.15;
/** The snowflake's size on the orbit, in design px. */
export const FLAKE_SIZE = 58;
