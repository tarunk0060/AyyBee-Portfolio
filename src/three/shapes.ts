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
      // Main ribbon (traced from the AyyBee reference): a thick tail leaves the lower-left
      // edge, rises and thins along a gentle S, drops into a small droplet bulge, then sweeps
      // up and runs along just under the top edge towards the looped fin on the right.
      [
        [-70, 720, -10, 76],
        [0, 600, -5, 72],
        [66, 470, 0, 62],
        [141, 375, 5, 50],
        [233, 316, 10, 38],
        [332, 283, 12, 30],
        [432, 268, 14, 27],
        [515, 277, 15, 31],
        [586, 290, 15, 33],
        [656, 252, 15, 36],
        [723, 180, 12, 41],
        [789, 110, 10, 44],
        [873, 62, 6, 45],
        [981, 40, 3, 46],
        [1105, 32, 0, 46],
        [1215, 30, 0, 44],
      ],
      // Fin, lower-left rim of the loop, running down to the tip.
      [
        [1215, 30, 0, 42],
        [1250, 66, 0, 34],
        [1300, 104, 0, 27],
        [1350, 136, 0, 21],
        [1413, 178, 0, 18],
        [1467, 194, 0, 15],
      ],
      // Fin, upper and outer rim of the loop (partly above the top edge), closing at the tip.
      [
        [1215, 30, 0, 42],
        [1296, -6, 0, 32],
        [1371, -24, 0, 26],
        [1452, -6, 0, 21],
        [1484, 66, 0, 16],
        [1480, 146, 0, 15],
        [1467, 194, 0, 15],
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
