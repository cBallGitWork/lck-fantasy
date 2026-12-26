// Flol's core layer: the sizes, weights, tracking, gaps and widths every league draws with (docs/design/plate.md).
// No colour and no font: those are the game's and the league's.
import { measure } from "./measure";

/** Type sizes in px, each with one job (plate.md, Type). Nothing under 12. */
const size = {
  /** A table's head, a tag, the smallest note. */
  small: 12,
  /** A small-capitals label. */
  label: 13,
  /** Secondary lines, chips, the foot. */
  sub: 14,
  /** Body words, the top bar's pages, a section head, a key. */
  body: 16,
  /** A player's name in a row; a row's main words; a band's head on a phone and on a card. */
  lead: 18,
  /** A section's head on its band. */
  band: 20,
  /** A row's figure, a sub-head. */
  head: 22,
  /** A big figure in a row, a name on a card. */
  mark: 30,
  /** A page's name in its head; a head's smaller figure. */
  title: 52,
  /** A big total. */
  total: 96,
  /** Home's countdown, the one head figure that large. */
  count: 168,
} as const;

/** Body words are 500, labels 800, the display face's heads 900 (plate.md, Type); 300 is the loser's code and figure in Series' head. */
const weight = { light: 300, regular: 500, semi: 600, bold: 700, heavy: 800, black: 900 } as const;

/** Line heights, as multiples of the type size. */
const lineHeight = { tight: 1, snug: 1.2, mid: 1.3, body: 1.35 } as const;

/** Letter spacing, in em: a display head sits a touch tighter. Capitals are never tracked out. */
const tracking = { head: "-0.01em" } as const;

/** The one scale of gaps, in px (plate.md, Frame). No other gap, padding or margin. */
const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;

/** Opacities: the towers, inhibitors and nexus on the Rift, quieter than the tiles. The coin behind Double Captain's icon.
 *  A flag's faint light edge (approved/regions/flags.js). How much of a lowered slot's tile is left, a step down
 *  with its colour still itself (approved/pick-team/, What binds 5). */
const opacity = { mapMarks: 0.7, buffIconBack: 0.55, flagEdge: 0.4, lowered: 0.78 } as const;

/** Sizes as shares of what holds them. A letter of the display face at its heaviest, as a share of its
 *  size: a name sized to fill its line is sized from it (approved/profile/). A phone's head total, and Points' over its Rift, as a share of the
 *  window's width. The front door (approved/front-door/): a phone's deadline, its countdown, the countdown with days
 *  in it, and that one beside the page's name on a narrow desk, as shares of the window's width; a list row's code, his name with his price, and its
 *  second line, of the list's. A slot with a key of its own: its words and its price, of the slot's; a close row's price, on the bench too, its key and its role's icon; Transfers' shirt tile, of the window's width. The landing page (approved/landing/): its name and a crest,
 *  of their column's, and a step's name, of its step's. A tile on the Rift, its role's corner and icon,
 *  its shirt's box and shirt, its name's two lines and his name, its small words, its opponents before the week and their foot, its points on the landing page, its points over
 *  the opponents and their figure, and a phone's tile, its height at most and its shirt's box, of the Rift's side. */
const share = { displayLetter: 0.72, phoneTotal: 0.21, riftTotal: 62 / 390, doorDue: 0.055, doorCount: 0.135, doorCountLong: 0.075, doorCountBeside: 0.037, doorCode: 0.0508, doorNick: 0.0452, doorFacts: 0.0394, slotWords: 0.1065, slotPrice: 0.1275, closePrice: 0.14, closeBenchPrice: 0.045, closeKey: 0.32, closeIcon: 0.18, transfersTile: 0.08, landingTitle: 74 / 688, landingCrest: 58 / 688, landingStepName: 16 / 318, weekTile: 0.25, weekTileRole: 0.054, weekTileIcon: 0.04, weekTileBox: 0.126, weekTileShirt: 0.13, weekTileName: 0.084, weekTileNick: 0.033, weekTileWord: 0.025, weekTileAgainst: 0.0295, weekTilePlan: 0.056, weekTilePoints: 0.06, weekTileFoot: 0.09, weekTileSum: 0.044, weekTilePhone: 0.29, weekTileTallPhone: 0.3, weekTileBoxPhone: 56 / 390 } as const;

/** SVG strokes, in the drawing's own units: a buff icon's line, its coin's edge and the C cut in it, a fact's mark's line and a shut section's arrow (approved/home/), and a tier crest's Unranked
 *  ring and the fine rim on its 48 blades (approved/tier-crests/). */
const stroke = { icon: 1.2, coin: 1.5, cut: 2, fact: 2, arrow: 2.4, ring: 2.6, rim: 0.5 } as const;

/** Frame shapes: a stream's picture, the same on Home and Live; the Rift, square at any width. */
const ratio = { stream: "16 / 9", rift: "1 / 1" } as const;

export const core = { size, weight, lineHeight, tracking, space, measure, opacity, share, stroke, ratio } as const;
