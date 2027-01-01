// The game's layer: the marks every League of Legends league shares, whatever its colours.
// A league's map may not hold these keys.

export const game = {
  color: {
    /** The Captain's C, gold in every league, and its letter. */
    captain: "#F2C230",
    captainInk: "#1B1730",
    /** Each buff's own tile, in every league, and its mark on it (Craig, 1 Jan 2027, "I like a colour each"). */
    buffRemake: "#3DE0C8",
    buffLimitless: "#FF8AD1",
    buffCaptain: "#FFC62E",
    buffInk: "#1B1730",
    /** A cheer's tile and a jeer's, in every league, and the thumb and word on them (approved/following/). */
    cheer: "#0F7A3D",
    jeer: "#B81F2E",
    cheerInk: "#FFFFFF",
    /** The warning: its words and triangle, always on the dark plate, and the mark inside the triangle.
     *  Never a yellow block: yellow is two LEC teams' colour. */
    warn: "#FFE14D",
    warnInk: "#17152B",
    /** The pale disc behind a crest that would sink into its ground. */
    disc: "#FFFFFF",
    /** The line round a shirt on its team's colour, over a hair of the keyline (Craig, 31 Dec 2026); the keyline alone where the tile is near white (DK). */
    shirtLine: "#FFFFFF",
    /** The two sign-in keys, each its provider's own colour with its words (approved/sign-up/). */
    google: "#FFFFFF",
    googleInk: "#1B1730",
    discord: "#5865F2",
    discordInk: "#FFFFFF",
    /** A team's bar's edge on the dark plate. */
    keylinePale: "rgba(255, 255, 255, 0.62)",
    /** The line between two rows on the band, dark in every league: the phone's More (approved/menu.js). */
    bandRule: "rgba(255, 255, 255, 0.22)",
    /** The region badges, Flol's own and fixed (docs/design/approved/regions/badges.js): the LCK's star and the
     *  LEC's rim, the LEC's shield and its ribbon. */
    badgePale: "#F4F6FA",
    badgeShield: "#0B0B10",
    badgeRibbon: "#B5121B",
    /** The magpie cut into the LCK's star, where the badge is big enough to show it. */
    badgeCut: "#0A1226",
    /** An SVG mask's two values, never seen as colours: what it keeps and what it cuts (the head's brush stroke). */
    maskKeep: "#FFFFFF",
    maskCut: "#000000",
    /** The faint panel behind a shirt on a phone's Rift in a played week, so the map shows through, and the word on it (approved/landing/390.png). */
    tileShade: "rgba(12, 10, 28, 0.5)",
    tileShadeInk: "#FFFFFF",
    /** Summoner's Rift, the game's own and the same in every league (Craig, 19 Nov 2026: "the rift is
     *  sacred"): the approved picture's map (docs/design/approved/pick-team/map.js, its calm painting).
     *  The jungle's walls, the ground you walk, the lanes and the river and its pits. */
    mapWall: "#22392A",
    mapGrass: "#46663C",
    mapLane: "#6C6B49",
    mapRiver: "#2E7E92",
    /** Each side's towers, inhibitors and nexus: blue bottom-left, red top-right. */
    mapBlue: "#6E9FD6",
    mapRed: "#D68782",
    /** The dark edge round a tower and an inhibitor's middle; the light ring round a nexus. */
    mapMark: "#12231C",
    mapNexusRing: "#D9DED6",
    /** The bases' blue-grey stone, ring by ring from the outside: rim, the rule between rings, the court, its floor. */
    mapStoneRim: "#6B7B82",
    mapStoneLine: "#4C5A60",
    mapStoneCourt: "#5C6B72",
    mapStoneFloor: "#64747B",
    /** Each Overall tier's ranked colour (plate.md, Colour; Craig, 28 Nov 2026): its crest, its share bar,
     *  and silver and bronze for a league table's ranks 2 and 3 (approved/tier-crests/crest.js, TIER_INK). */
    tierIron: "#948D86",
    tierBronze: "#B0733F",
    tierSilver: "#A9B6C6",
    tierGold: "#E3B552",
    tierPlatinum: "#3FB0A6",
    tierEmerald: "#2FBF74",
    tierDiamond: "#6F94FF",
    tierMaster: "#B46AE6",
    tierGrandmaster: "#F0606B",
    tierChallenger: "#5CCFF2",
    /** Unranked's grey ring. */
    tierUnranked: "#5A6690",
    /** A crest's shading: the dark laid over a blade, a fang or the gem, and the light on its top; the light is a flag's faint edge too (plate.md, A flag). */
    crestShade: "#000000",
    crestLight: "#FFFFFF",
    /** A scoring line's own mark colour, where it isn't red (`down`), green (`up`) or gold (`captain`)
     *  (plate.md, A scoring line's mark; approved/series/, Marks): first tower, most drakes, most
     *  barons, most elders and a steal. */
    markTower: "#7FB2FF",
    markDrake: "#FF9A3D",
    markBaron: "#B58CFF",
    markElder: "#5FD4D0",
    markSteal: "#FFE27A",
  },
} as const;
