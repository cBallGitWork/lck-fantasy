// The example week the landing pages and the home page at bare flol.gg show, the same for every visitor (docs/design/approved/landing/, Placeholders): a finished week's
// nine, the Captain's games and a private league, one set a region. The totals are worked out from the games, so the
// Rift and step 3 always agree.
import type { Tier } from "../../convex/leagues/tiers";
import { REGION_KEY, type RegionKey } from "../../shared/region";
import { CAPTAIN_MULTIPLIER, captained, countedGames, seriesPoints } from "./competition";
import { sum, type Score } from "../parts";
import type { SlotKey, WeekStarter } from "../rift";

type Player = { team: string; name: string };

interface Example {
  /** The seven starters; the Captain's points come from his games. */
  starters: readonly (Player & { slot: SlotKey; points: number | "captain" })[];
  bench: readonly Player[];
  /** The Captain's series: whom against, the score, and his points a game. */
  series: readonly { against: string; score: Score; games: readonly number[] }[];
  league: readonly { name: string; points: number; yours?: true }[];
}

const EXAMPLES: Record<RegionKey, Example> = {
  lck: {
    starters: [
      { slot: "top", team: "HLE", name: "Zeus", points: 14 },
      { slot: "jng", team: "GEN", name: "Canyon", points: 12 },
      { slot: "mid", team: "T1", name: "Faker", points: "captain" },
      { slot: "bot", team: "GEN", name: "Ruler", points: 17 },
      { slot: "sup", team: "HLE", name: "Delight", points: 8 },
      { slot: "flex", team: "DK", name: "Siwoo", points: 9 },
      { slot: "coach", team: "T1", name: "kkOma", points: 16 },
    ],
    bench: [
      { team: "KT", name: "Bdd" },
      { team: "KT", name: "Cuzz" },
    ],
    series: [
      { against: "HLE", score: [2, 1], games: [5, 2, 7] },
      { against: "DK", score: [2, 0], games: [4, 6] },
    ],
    league: [
      { name: "Kiin Bean", points: 312 },
      { name: "Baron Steal FC", points: 296, yours: true },
      { name: "Chovy Was Right There", points: 291 },
      { name: "Peanut Butter Gank", points: 280 },
      { name: "Deft Tomorrow", points: 274 },
    ],
  },
  lec: {
    starters: [
      { slot: "top", team: "MKOI", name: "BrokenBlade", points: 10 },
      { slot: "jng", team: "TH", name: "Razork", points: 8 },
      { slot: "mid", team: "G2", name: "Caps", points: "captain" },
      { slot: "bot", team: "KC", name: "Caliste", points: 21 },
      { slot: "sup", team: "G2", name: "Mikyx", points: 8 },
      { slot: "flex", team: "NAVI", name: "Larssen", points: 7 },
      { slot: "coach", team: "FNC", name: "GrabbZ", points: 8 },
    ],
    bench: [
      { team: "FNC", name: "Vladi" },
      { team: "MKOI", name: "Elyoya" },
    ],
    series: [
      { against: "KC", score: [2, 0], games: [7, 5] },
      { against: "SK", score: [2, 0], games: [5, 6] },
    ],
    league: [
      { name: "Hans Sama Claus", points: 303 },
      { name: "Caps Lock On", points: 292 },
      { name: "Baron Steal EU", points: 286, yours: true },
      { name: "Yike Tyson", points: 273 },
      { name: "Caliste Thenics", points: 265 },
    ],
  },
};

/** Your tier on Overall, under the league. */
const TIER: Tier = { tier: "emerald", division: 1 };

/** A region's example, its totals worked out. */
export function exampleOf(region: RegionKey = REGION_KEY) {
  const { starters, bench, series, league } = EXAMPLES[region];
  const played = series.map((one) => {
    const counted = countedGames(one.games);
    return { ...one, points: seriesPoints(one.games), games: one.games.map((points, i) => ({ points, counted: counted.has(i) })) };
  });
  const own = sum(played.map(({ points }) => points));
  const total = captained(own);
  const week: (WeekStarter & { points: number })[] = starters.map(({ points, ...starter }) => (points === "captain" ? { ...starter, points: total, captain: true } : { ...starter, points }));
  const captain = week.find((starter) => starter.captain);
  if (!captain) throw new Error(`The example week for ${region} has no Captain.`);
  return { week, bench, league, tier: TIER, captain: { ...captain, series: played, own, by: CAPTAIN_MULTIPLIER } };
}
