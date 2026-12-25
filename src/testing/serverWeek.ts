// A manager's week as the server gives it, for the tests of the two squad pages on a deployment.
import { SEASON_DATA } from "../../shared/region";
import type { SeasonStats } from "../../convex/gameweeks/weekStats";
import type { WeekSeries } from "../../convex/gameweeks/liveWeek";
import { MS_PER_DAY, MS_PER_HOUR } from "../../shared/time";
import type { OnSale, ServerWeek } from "../server/week";

/** A player as the server names him. */
const player = (id: string, teamId: string, role: "top" | "jungle" | "mid" | "bot" | "support") => ({ id, teamId, role });
export const [zeus, canyon, faker, ruler, delight, siwoo, coach, bdd, cuzz] = [
  player("Zeus", "HLE", "top"), player("Canyon", "GEN", "jungle"), player("Faker", "T1", "mid"), player("Ruler", "GEN", "bot"), player("Delight", "HLE", "support"),
  player("Siwoo", "DK", "top"), { id: "T1", teamId: "T1", role: "coach" as const }, player("Bdd", "KT", "mid"), player("Cuzz", "KT", "jungle"),
];
const NINE = [zeus, canyon, faker, ruler, delight, siwoo, coach, bdd, cuzz];
export const DEADLINE = Date.UTC(2027, 0, 20, 7, 45);

/** Week 4 two days before its deadline, one free transfer left and nothing done yet. */
export const WEEK: ServerWeek = {
  simNow: DEADLINE - 2 * MS_PER_DAY,
  teamName: "Sam's Nine",
  gameweek: 4,
  split: 1,
  deadline: DEADLINE,
  nextDeadline: DEADLINE + 7 * MS_PER_DAY,
  startsAnew: false,
  squad: {
    starters: [
      { slot: "top", pick: zeus }, { slot: "jungle", pick: canyon }, { slot: "mid", pick: faker }, { slot: "bot", pick: ruler },
      { slot: "support", pick: delight }, { slot: "flex", pick: siwoo }, { slot: "coach", pick: coach },
    ],
    bench: [bdd, cuzz],
  },
  armband: { captain: "Ruler" },
  buff: null,
  buffs: [
    { name: "Bench Boost", effect: "benchBoost", problems: [], playedIn: null },
    { name: "Double Captain", effect: "doubleCaptain", problems: [{ rule: "noneLeftThisSplit", perSplit: 1 }], playedIn: 2 },
  ],
  bank: 500_000,
  sells: NINE.map((pick) => ({ ...pick, won: 9_000_000 })),
  rules: { squad: SEASON_DATA.settings.squad, raise: 0 },
  transfers: { opensAt: null, opensSplit: false, unlimited: false, freeLeft: 1, hitPoints: 6, hits: 0, hit: 0, confirms: [] },
};
const series = (id: string, teams: WeekSeries["teams"], hoursAfterDeadline: number): WeekSeries => ({ id, teams, startsAt: DEADLINE + hoursAfterDeadline * MS_PER_HOUR, over: false, games: [] });
/** Week 4's series out of order: T1 play twice, KT, HLE and NS once, GEN against a side not known yet, and DK not at all. */
export const SCHEDULE: WeekSeries[] = [series("late", ["T1", "HLE"], 72), series("first", ["KT", "T1"], 1), series("unknown", ["GEN", null], 48), series("ns", ["NS", "BFX"], 24)];
/** Everyone on sale but Cuzz, who has left the list; Bdd renamed. */
export const ON_SALE: OnSale = NINE.filter((pick) => pick !== cuzz).map((pick) => ({ ...pick, won: 10_500_000, name: pick === bdd ? "Bidi" : pick.id }));

/** The season's figures two weeks in: Faker has played both, Bidi neither; nobody else is counted. */
export const STATS: SeasonStats = {
  picks: [
    { ...faker, name: "Faker", won: 10_500_000, move: 500_000, form: 9, owned: 0.4 },
    { ...bdd, name: "Bidi", won: 10_500_000, move: 0, form: 0, owned: null },
  ],
  weeks: [
    { gameweek: 1, picks: [{ key: "player:Faker", games: 2, series: 1, points: 12, lines: { kills: 5, deaths: 2, gd15: 1 } }] },
    { gameweek: 2, picks: [{ key: "player:Faker", games: 3, series: 1, points: 9, lines: { kills: 5, assists: 10 } }] },
  ],
};
