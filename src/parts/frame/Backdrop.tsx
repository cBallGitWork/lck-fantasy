import { useId, type ReactNode } from "react";
import { REGION_KEY, type RegionKey } from "../../../shared/region";
import { color, slant } from "../../theme/tokens";
import { cx } from "../util/cx";
import "./Backdrop.css";

// The backdrop behind a page's head figure: the one thing a region changes besides colour (plate.md, The
// look). The LCK's is two slow brush strokes, the LEC's slanted bands of squares. Both are drawn in one
// box, ported from the approved picture's own drawing (docs/design/approved/home/page.html), and a page
// sets where the box sits. The seeds are the picture's, so every page draws the same strokes and bands.

/** The box both regions' backdrops are drawn in. */
const BOX = { width: 704, height: 232 };
const MOTIF_A = "var(--motif-a)";
const MOTIF_B = "var(--motif-b)";

type Point = [number, number];

/** The picture's random numbers: the same run from the same seed, so the drawing never changes. */
function seeded(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let mixed = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** One brush stroke from `from` to `to`, `width` wide, bowed by `bend`: its bristles' body, and the dry gaps cut from it. */
function stroke(from: Point, to: Point, width: number, bend: number, seed: number): { body: string; gaps: string } {
  const random = seeded(seed);
  const [x0, y0] = from;
  const [x1, y1] = to;
  const length = Math.hypot(x1 - x0, y1 - y0);
  const controlX = (x0 + x1) / 2 + (-(y1 - y0) / length) * bend;
  const controlY = (y0 + y1) / 2 + ((x1 - x0) / length) * bend;
  const along = (t: number): Point => {
    const u = 1 - t;
    return [u * u * x0 + 2 * u * t * controlX + t * t * x1, u * u * y0 + 2 * u * t * controlY + t * t * y1];
  };
  const across = (t: number): Point => {
    const u = 1 - t;
    const tangentX = 2 * u * (controlX - x0) + 2 * t * (x1 - controlX);
    const tangentY = 2 * u * (controlY - y0) + 2 * t * (y1 - controlY);
    const size = Math.hypot(tangentX, tangentY);
    return [-tangentY / size, tangentX / size];
  };
  /** A ribbon beside the stroke's line, `offset` to its side, from `start` to `end` along it; `halfWidth` gives its half-width along the ribbon. */
  const ribbon = (offset: number, start: number, end: number, halfWidth: (s: number) => number): string => {
    const STEPS = 18;
    const upper: Point[] = [];
    const lower: Point[] = [];
    let wobble = 0;
    for (let step = 0; step <= STEPS; step++) {
      const s = step / STEPS;
      const t = start + (end - start) * s;
      const half = halfWidth(s);
      const [px, py] = along(t);
      const [nx, ny] = across(t);
      const side = offset * (1 - 0.3 * t * t);
      wobble += (random() - 0.5) * half * 0.22;
      upper.push([px + nx * (side + half + wobble), py + ny * (side + half + wobble)]);
      lower.unshift([px + nx * (side - half + wobble), py + ny * (side - half + wobble)]);
    }
    return `M${[...upper, ...lower].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  };
  const bristles = Math.max(7, Math.round(width / 11));
  const dryGaps = Math.max(4, Math.round(width / 22));
  let body = "";
  let gaps = "";
  for (let bristle = 0; bristle < bristles; bristle++) {
    const u = bristle / (bristles - 1);
    const edge = Math.abs(2 * u - 1);
    const half = (width / bristles) * (1.1 + random() * 0.9);
    const start = random() * 0.08 + edge * edge * 0.05;
    const end = 1 - random() * 0.3 - Math.pow(edge, 1.5) * 0.14;
    body += ribbon((u - 0.5) * width * 0.94, start, end, (s) => half * Math.pow(Math.min(1, s * 16), 0.5) * Math.pow(Math.min(1, (1 - s) * 3.2), 1.25));
  }
  // Dry gaps that widen towards the tail, then a few short ones where the brush lands.
  for (let gap = 0; gap < dryGaps; gap++) {
    const start = 0.42 + random() * 0.36;
    const half = width * (0.012 + random() * 0.03);
    gaps += ribbon((random() - 0.5) * width * 0.86, start, 1.04, (s) => half * Math.pow(s, 1.4));
  }
  for (let gap = 0; gap < Math.ceil(dryGaps / 2); gap++) {
    const end = 0.1 + random() * 0.14;
    const half = width * (0.01 + random() * 0.02);
    gaps += ribbon((random() - 0.5) * width * 0.8, -0.03, end, (s) => half * Math.pow(1 - s, 1.2));
  }
  return { body, gaps };
}

/** The LCK's two strokes: a thin pale one over a wide one in the sky's violet. */
const STROKES = [
  { fill: MOTIF_B, ...stroke([20, 90], [400, 38], 36, 8, 7) },
  { fill: MOTIF_A, ...stroke([40, 132], [1010, 66], 112, -10, 23) },
];

/** The same two strokes for a head figure in the middle of the page, both ending inside the box (docs/design/approved/series/page.html). */
const CENTRED_STROKES = [
  { fill: MOTIF_B, ...stroke([96, 88], [420, 46], 36, 8, 7) },
  { fill: MOTIF_A, ...stroke([60, 146], [720, 92], 112, -10, 23) },
];

/** The LEC's bands: four rows of squares on a slant, some filled, cut off on it. */
const bandsAt = (angle: number) => {
  const ROWS = 4;
  const cell = BOX.height / ROWS;
  const random = seeded(4);
  const skew = Math.tan((angle * Math.PI) / 180) * BOX.height;
  const columns = Math.ceil((BOX.width + BOX.height) / cell) + 2;
  const cells: { x: number; y: number; fill: string }[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = -1; column < columns; column++) {
      const roll = random();
      if (roll < 0.42) cells.push({ x: column * cell, y: row * cell, fill: roll < 0.26 ? MOTIF_A : MOTIF_B });
    }
  }
  const edge = (right: number) => `${skew.toFixed(1)},0 ${BOX.width},0 ${right.toFixed(1)},${BOX.height} 0,${BOX.height}`;
  // Centred, the bands are cut on the slant at both ends.
  return { cell, skew, angle, cells, edge: edge(BOX.width), centredEdge: edge(BOX.width - skew) };
};

/** The bands behind a head figure, at 20°. */
const BANDS = bandsAt(20);
/** The home page's, on the slant its two leagues meet on (approved/home-page/). */
const SEAM_BANDS = bandsAt(Number.parseFloat(slant.seam));

/** A mask's and a fill's reach: wider than the box, so a stroke that runs off it is never cut short. */
const REACH = { x: -400, y: -400, width: 2400, height: 1200 };

type Bands = ReturnType<typeof bandsAt>;

const DRAWING: Record<RegionKey, (id: string, centred: boolean, bands: Bands) => ReactNode> = {
  lck: (id, centred) =>
    (centred ? CENTRED_STROKES : STROKES).map(({ fill, body, gaps }, index) => (
      <g key={fill}>
        <mask id={`${id}-${index}`} maskUnits="userSpaceOnUse" {...REACH}>
          <path fill={color.maskKeep} d={body} />
          <path fill={color.maskCut} d={gaps} />
        </mask>
        <rect {...REACH} fill={fill} mask={`url(#${id}-${index})`} />
      </g>
    )),
  lec: (id, centred, bands) => (
    <>
      <clipPath id={id}>
        <polygon points={centred ? bands.centredEdge : bands.edge} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <g transform={`translate(${bands.skew.toFixed(1)} 0) skewX(${-bands.angle})`}>
          {bands.cells.map(({ x, y, fill }) => (
            <rect key={`${x} ${y}`} x={x.toFixed(1)} y={y.toFixed(1)} width={bands.cell.toFixed(1)} height={bands.cell.toFixed(1)} fill={fill} />
          ))}
        </g>
      </g>
    </>
  ),
};

/** The region's backdrop, filling the box its page gives it; drawn under the head figure, never read out. `centred` where
 *  the figure stands in the middle of the page, so the drawing ends inside its box at both ends (Series' score). `region` draws
 *  another region's, on the home page's slant, which shows two at once. */
export function Backdrop({ className, centred = false, region }: { className?: string; centred?: boolean; region?: RegionKey }) {
  const id = useId();
  return (
    <svg className={cx("backdrop", className)} viewBox={`0 0 ${BOX.width} ${BOX.height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {DRAWING[region ?? REGION_KEY](id, centred, region ? SEAM_BANDS : BANDS)}
    </svg>
  );
}
