// The league's layer: each league's colours and fonts, one map each with the same keys. A colour is
// named by its job, never its hue, so each name holds in every league (docs/design/plate.md, Colour).
// A new league adds a map here; the type refuses one with a key missing or a key too many.

/** Every colour a league sets: all but the game's (`game.ts`). */
type LeagueColour =
  | "ground"
  | "groundFlat"
  | "ink"
  | "onInk"
  | "quiet"
  | "offInk"
  | "lower"
  | "lowerFar"
  | "lowerHead"
  | "lowerHeadFar"
  | "offOnBar"
  | "bar"
  | "mine"
  | "rule"
  | "act"
  | "actInk"
  | "alert"
  | "plate"
  | "plateInk"
  | "plateQuiet"
  | "chip"
  | "up"
  | "down"
  | "star"
  | "lit"
  | "litInk"
  | "keyline"
  | "frame"
  | "frameInk"
  | "wash"
  | "barEdge"
  | "scrim"
  | "screen"
  | "motifA"
  | "motifB"
  | "seriesSquare"
  | "band"
  | "bandInk"
  | "strip";

export type League = {
  color: Record<LeagueColour, string>;
  weight: {
    /** An off key's words. */
    off: number;
    /** A dropped game's figures and words, and points that don't count. */
    dropped: number;
  };
  font: {
    /** Everything but the display face's jobs. Its figures are tabular (base.css). */
    sans: string;
    /** The wide display face: a page's head figure, its title, section heads, a big total and player names. */
    display: string;
  };
};

/** One design in two palettes (Craig, 23 Dec 2026): both leagues draw with the same two faces. */
const font: League["font"] = {
  sans: '"Pretendard Variable", Pretendard, system-ui, sans-serif',
  display: '"Unbounded Variable", Unbounded, sans-serif',
};

/** The LCK: a violet-black ground, white ink, orange only where you act (plate.md, The look;
 *  docs/design/approved/home/page.html). */
const lck: League = {
  color: {
    /** The page. */
    ground: "#1B1730",
    /** The ground as one colour, for a line or a cut-out that can't take a gradient. */
    groundFlat: "#1B1730",
    /** Words and figures, rules that carry weight, the chosen tab. */
    ink: "#FFFFFF",
    /** Words on a fill of `ink`. */
    onInk: "#1B1730",
    /** Secondary words, a role icon's quieter parts. */
    quiet: "#DEE1F3",
    /** An off key's words; a figure that doesn't count. */
    offInk: "rgba(222, 225, 243, 0.74)",
    /** The lower figure of a pair in Compare, and in its head, where it stands on the brush stroke. This ground is one
     *  colour, so the second player's side (`Far`) is the same. */
    lower: "rgba(222, 225, 243, 0.6)",
    lowerFar: "rgba(222, 225, 243, 0.6)",
    lowerHead: "rgba(222, 225, 243, 0.66)",
    lowerHeadFar: "rgba(222, 225, 243, 0.66)",
    /** A figure that doesn't count, on the quiet tint (a dropped game in a player's week on Points). */
    offOnBar: "rgba(222, 225, 243, 0.74)",
    /** The quiet tint: a row's ground, the phone's nav rows, small tiles and keys. */
    bar: "rgba(222, 225, 243, 0.1)",
    /** The lifted ground of a row that is yours. */
    mine: "rgba(222, 225, 243, 0.15)",
    /** Thin rules. */
    rule: "rgba(222, 225, 243, 0.28)",
    /** Where you act: the one filled key, the rule under a link. */
    act: "#FF5A1F",
    /** The words on the filled key; dark words on any bright mark. */
    actInk: "#1B1730",
    /** A warning's words straight on the ground, off the plate: yellow where the ground is dark, ink where it is pale. */
    alert: "#FFE14D",
    /** The dark plate: the warning's bar, a tile's strip. */
    plate: "#353058",
    /** Words on the plate, and its quieter words. */
    plateInk: "#FFFFFF",
    plateQuiet: "#DEE1F3",
    /** The flat chip under a rise or a fall, so green and red keep their contrast; and the letter on a win's or a loss's square. */
    chip: "#0E0B1D",
    /** A rise and a fall, green and red in both regions (Craig, 23 Dec 2026), each with its ▲ or ▼; a win's and a loss's square (Craig, 31 Dec 2026). */
    up: "#3DD68C",
    down: "#FF5C61",
    /** Star's star. */
    star: "#FFD24A",
    /** The lit time of a series you have players in, and your own points on Series; its words. */
    lit: "#5145C8",
    litInk: "#FFFFFF",
    /** The hair of dark round a shirt, inside its white line, and the whole line on a near-white tile. */
    keyline: "#1B1730",
    /** The frame round a tapped slot and those it can swap with, the swap mark's square, and the words on it. */
    frame: "#F4F5FC",
    frameInk: "#1B1730",
    /** What a lowered tile fades towards: the ground itself. */
    wash: "#1B1730",
    /** The line that holds a pale team bar off a pale ground: none needed on this one. */
    barEdge: "transparent",
    /** The page behind a sheet. */
    scrim: "rgba(7, 5, 18, 0.72)",
    /** A video's own dark. */
    screen: "#07060F",
    /** The backdrop behind a page's head figure: the brush stroke's two tones. */
    motifA: "rgba(96, 82, 230, 0.62)",
    motifB: "rgba(222, 225, 243, 0.16)",
    /** The quiet square: Series', under a game's points and a scoring line's mark (approved/series/, What binds 7 and 12); Points', under a group's mark (approved/points/). */
    seriesSquare: "#0E0B1D",
    /** The band a section's head stands on, and its words. */
    band: "#4338A8",
    bandInk: "#FFFFFF",
    /** The strip a group inside a section stands on. */
    strip: "rgba(222, 225, 243, 0.14)",
  },
  weight: { off: 600, dropped: 500 },
  font,
};

/** The LEC: its broadcast's blue-to-teal ground, navy ink, orange only where you act (plate.md, The
 *  look; a dark LEC was drawn and turned down, Craig, 23 Dec 2026). */
const lec: League = {
  color: {
    ground: "linear-gradient(90deg, #4F8BF0, #35E0C4)",
    /** The middle of the ground's run. */
    groundFlat: "#42B6DA",
    ink: "#0B1238",
    onInk: "#FFFFFF",
    /** Darker than the pictures' #1F3A6E, which read at 3.3:1 on the ground's blue end: this is the
     *  player card's own secondary navy, 4.6:1 there (plate.md, Accessibility). */
    quiet: "#13224F",
    offInk: "rgba(11, 18, 56, 0.9)",
    /** Ink thinned, a step further on the second player's side, where the ground is paler (approved/compare/, What binds 13). */
    lower: "rgba(11, 18, 56, 0.8)",
    lowerFar: "rgba(11, 18, 56, 0.7)",
    lowerHead: "rgba(11, 18, 56, 0.72)",
    lowerHeadFar: "rgba(11, 18, 56, 0.62)",
    /** The navy stays whole on the tint, to keep 4.5:1 at the ground's blue end: weight does the telling (approved/points/, What binds 16). */
    offOnBar: "#0B1238",
    bar: "rgba(11, 18, 56, 0.1)",
    /** A pale fill here, never a dark plate. */
    mine: "rgba(255, 255, 255, 0.36)",
    rule: "rgba(11, 18, 56, 0.3)",
    act: "#FF5A1F",
    actInk: "#0B1238",
    alert: "#0B1238",
    plate: "#0B1238",
    plateInk: "#FFFFFF",
    plateQuiet: "#C9D5EC",
    /** White is the ground of a rise or a fall here, and the letter on a win's or a loss's square. */
    chip: "#FFFFFF",
    up: "#08733A",
    down: "#C2182B",
    star: "#8A5F00",
    lit: "#0B1238",
    litInk: "#FFFFFF",
    keyline: "#0B1238",
    /** White here, with the keyline round it, so it shows on the light ground. */
    frame: "#FFFFFF",
    frameInk: "#0B1238",
    /** A pale wash, so a lowered shirt turns pastel, never muddy with the ground's blue. */
    wash: "#F2F7FC",
    barEdge: "rgba(11, 18, 56, 0.45)",
    scrim: "rgba(11, 18, 56, 0.64)",
    screen: "#0B1238",
    /** The slanted bands' two tones. */
    motifA: "rgba(11, 18, 56, 0.09)",
    motifB: "rgba(255, 255, 255, 0.2)",
    /** Quiet here too: the white chip is kept for a fall. */
    seriesSquare: "rgba(11, 18, 56, 0.1)",
    band: "#0B1238",
    bandInk: "#FFFFFF",
    /** The pictures draw 17%, where the navy on it reads at 4.1:1 at the ground's blue end; at 11% it is 4.6:1 (plate.md, Accessibility). */
    strip: "rgba(11, 18, 56, 0.11)",
  },
  /** Off words can't go paler on this ground and keep 4.5:1, so they are quiet by their weight (approved/front-door/, What binds 19), and so is a dropped game. */
  weight: { off: 400, dropped: 400 },
  font,
};

/** Each league's map, by its competition's name as its data holds it (`LCK`). */
export const leagues: Record<string, League> = { LCK: lck, LEC: lec };
