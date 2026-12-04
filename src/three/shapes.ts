/**
 * Liquid chrome sculpture definitions, traced from the reference frame.
 *
 * Coordinates are pixels in the 1674 × 940 reference frame (x → right, y → down,
 * z → toward the camera). Each strand is a list of [x, y, z, radius] control points;
 * it is interpolated with a Catmull-Rom spline (position and radius together), so
 * thickness swells and pinches smoothly. All strands of a sculpture are merged into one
 * signed-distance field with smooth unions: where strands run close they fuse into a
 * web, and where they separate they leave a seamless hollow opening.
 *
 * Each sculpture is anchored to a viewport corner, so it keeps the reference
 * composition on any aspect ratio.
 */

export type StrandPoint = [x: number, y: number, z: number, radius: number];
export type Vec3 = [number, number, number];

export interface SculptureDef {
  anchor: 'top-left' | 'bottom-right';
  strands: StrandPoint[][];
}

export const REF_W = 1674;
export const REF_H = 940;

/** Convert reference px to frame units (1 unit = frame height) relative to the anchor corner. */
export function toFrameUnits(def: SculptureDef, p: Vec3): Vec3 {
  if (def.anchor === 'top-left') return [p[0] / REF_H, -p[1] / REF_H, p[2] / REF_H];
  return [(p[0] - REF_W) / REF_H, (REF_H - p[1]) / REF_H, p[2] / REF_H];
}

export const sculptures: SculptureDef[] = [
  {
    anchor: 'top-left',
    strands: [
      // Main ribbon: leaves the left edge, pinches thin, swells into the shoulder under the
      // top edge, then flattens into the fin.
      [
        [-60, 430, -10, 46],
        [5, 335, 0, 38],
        [60, 262, 10, 29],
        [120, 212, 15, 22],
        [190, 180, 15, 17],
        [260, 166, 15, 15],
        [330, 158, 15, 20],
        [385, 140, 15, 33],
        [430, 100, 15, 43],
        [485, 55, 10, 48],
        [545, 30, 5, 42],
        [625, 24, 0, 30],
        [700, 30, 0, 26],
        [760, 44, 0, 24],
      ],
      // Shoulder rising off the top edge.
      [
        [470, 70, 5, 34],
        [500, 20, 0, 36],
        [520, -40, 0, 40],
      ],
      // Fin, lower rim of the hole.
      [
        [745, 52, 0, 26],
        [800, 82, 0, 25],
        [845, 104, 0, 22],
        [880, 121, 0, 16],
      ],
      // Fin, upper and outer rim of the hole, closing at the tip.
      [
        [745, 30, 0, 25],
        [800, 12, 0, 22],
        [850, 16, 0, 20],
        [882, 48, 0, 17],
        [890, 94, 0, 16],
        [880, 121, 0, 16],
      ],
    ],
  },
  {
    anchor: 'bottom-right',
    strands: [
      // Main ribbon: rises from the bottom edge, runs right, then swells into one large
      // convex mass that leaves through the right edge.
      [
        [790, 1000, 0, 46],
        [845, 905, 5, 50],
        [915, 838, 10, 52],
        [1005, 794, 15, 46],
        [1100, 770, 15, 38],
        [1200, 762, 15, 34],
        [1300, 768, 15, 34],
        [1400, 782, 15, 38],
        [1460, 784, 15, 46],
        [1510, 762, 12, 60],
        [1550, 722, 10, 78],
        [1595, 684, 6, 100],
        [1650, 662, 3, 122],
        [1720, 657, 0, 136],
        [1800, 660, 0, 142],
      ],
      // Strut between the two openings, down to the bottom edge.
      [
        [1040, 800, -5, 32],
        [1058, 866, -5, 29],
        [1070, 936, -5, 31],
        [1076, 1000, -5, 34],
      ],
      // Lower rim of the second opening, from the bottom edge back up into the ribbon.
      [
        [1110, 1000, -5, 22],
        [1152, 936, -5, 18],
        [1240, 905, -5, 16],
        [1330, 870, -5, 18],
        [1396, 822, -5, 24],
      ],
    ],
  },
];
