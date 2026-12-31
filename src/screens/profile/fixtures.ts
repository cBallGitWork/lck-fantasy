// Minji Park's profile, laid out as the approved picture (docs/design/approved/profile/), and the
// profile of Week 3's top manager, at the preview's moment (src/fixtures/weeks.ts, NOW): Week 3 not
// final, T1 v DK live. Her team's points are every page's (src/fixtures/players.ts). Not roster data.

import { MANAGERS, MINJI_EARLIER_WEEKS, MINJI_WEEK3, MINJI_WEEK3_HITS, MINJI_WEEK3_TEAM, TOP_MANAGER, weekPickPoints } from "../../fixtures/managers";
import { SERIES_BY_WEEK, seriesPointsIn, weekPointsOf } from "../../fixtures/players";
import { playedFromSide, seriesById } from "../../fixtures/series";
import { figuresOf, HIT_POINTS, MY_EARLIER_WEEKS, MY_WEEK3, playerId, POINTS_SQUAD, rawWeekOf, SAMPLE_MANAGER, squadIn, statsOf, WEEK1_PLAYED, WEEK2_PLAYED, WEEK3_SERIES_AT_POINTS, weekOf, type PointsPick, type Series, type TeamCode } from "../../fixtures/week3";
import { MY_LEAGUES, MY_OVERALL, overallTierOf } from "../../fixtures/myLeagues";
import { seriesResult, sum, type CheerKind, type Standing } from "../../parts";
import type { Tier } from "../../../convex/leagues/tiers";
import { isBench, type Mark, type RoleKey, type SlotKey, type SquadSlot } from "../../rift";
import type { RegionHalf } from "./regions";

/** Whether you follow the manager; `self` is your own profile, which has no key. */
export type FollowState = "following" | "follow" | "requested" | "self";

export interface ProfileManager {
  id: string;
  /** The team's name: all a page shows of a manager, never their own name (spec/08). */
  team: string;
  /** The manager's country: the flag by their team's name (spec/16, Flags). */
  country: string;
  /** The favourite team's code (spec/13). */
  favouriteTeam?: TeamCode;
  follow: FollowState;
  /** Overall as a LoL tier, by the team name (spec/08): the tier, its rank and move. */
  overall: Standing;
  /** A half for each region a manager plays in two (spec/16); none for one region. */
  regions?: RegionHalf[];
}

interface ProfilePlayer {
  /** The player card's or coach card's id. */
  id: string;
  name: string;
  team: TeamCode;
}

/** One of a pick's series in the week, read from his side: `Wed` `v KT` `W 2–0`. */
export interface PickSeries {
  day: string;
  opponent: TeamCode;
  /** How it ended for his team, `W 2–0`, or its score while it is live; none for one still to come. */
  result?: string;
  /** It is being played now. */
  live?: boolean;
}

/** A role a pick can play from the bench: any but Flex, which is a slot. */
export type BenchRole = RoleKey | "coach";

export interface ProfilePick extends ProfilePlayer {
  slot: SquadSlot;
  /** The role he plays, where his slot doesn't say it: the Flex's, and every bench pick's (a benched coach's is `coach`). */
  plays?: BenchRole;
  mark?: Mark;
  /** The week's points, Captain's ×1.5 in; absent when he didn't play. */
  points?: number;
  /** He came on in a final week, or went off for the one who did: the swap mark, as Points'. */
  autoSub?: true;
  /** A Captain's own points, before his multiplier: the sum beside his points, `17 × 1.5`. */
  own?: number;
  /** That multiplier, where the week's own is known; else the season's for the buff played. */
  by?: number;
  /** The week's series he played, from his team's side; none when he didn't play. */
  series: PickSeries[];
}

/** A cheer or jeer parked on her profile for the week: its line, and the sender by team name (spec/14, spec/08). */
export interface Parked {
  kind: CheerKind;
  line: string;
  /** The sender's team's name. */
  fromTeam: string;
}

export interface PointsWeek {
  week: number;
  /** Absent until the week's first points are stored. */
  points?: number;
  average?: number;
  highest?: number;
  /** The manager whose week is Highest, whom Highest › opens (Craig, 30 Nov 2026). */
  highestBy?: string;
  final: boolean;
  /** The buff played that week. */
  buff?: string;
  /** Her team that week, nobody in it with none saved for the split (spec/03); absent while it loads. */
  team?: ProfilePick[];
  /** Absent while they load. */
  cheers?: Parked[];
  /** More were sent than `cheers` holds, the newest. */
  moreCheers?: boolean;
}

export interface HistoryRow {
  week: number;
  /** Both absent until the week's first points are stored. */
  points?: number;
  total?: number;
  /** Absent until the week is final. */
  weekRank?: number;
  /** Absent for a week that ended before ranks were kept. */
  overall?: number;
  /** Places moved on Overall: up is positive. */
  move?: number;
  transfers?: number;
  /** The points the week's transfers took over the free ones: 6 for one extra (spec/03); absent for none. */
  cost?: number;
  /** Both absent in a week with no team saved for its split; the value until the week's points are stored. */
  bankM?: number;
  valueM?: number;
  buff?: string;
}

export interface Transfer {
  slot: SlotKey;
  out: ProfilePlayer & { priceM: number };
  in: ProfilePlayer & { priceM: number };
  /** Points the player in scored over the player out; absent until the week's figures are in. */
  gained?: number;
}

export interface TransferWeek {
  week: number;
  /** When the last of the transfers was made, in your time; absent on the sim, whose clock isn't the real one. */
  at?: { local: string };
  /** The week's cost: the buff and hits, or free transfers used. */
  cost: string;
  transfers: Transfer[];
}

/** Overall's id among a manager's leagues: the head's line shows it, so the Leagues list leaves it out. */
export const OVERALL_LEAGUE = "overall";

export interface LeagueRow {
  id: string;
  name: string;
  /** Null before the manager holds a rank there. */
  rank: number | null;
  /** Places moved: up is positive. */
  move: number | null;
}

/** A season that has ended: its final tier and rank on Overall (spec/08, History's Past seasons). */
export interface PastSeason {
  season: string;
  tier: Tier;
  rank: number;
}

export interface ProfileData {
  manager: ProfileManager;
  /** The week shown on Points when the page opens. */
  currentWeek: number;
  weeks: PointsWeek[];
  history: HistoryRow[];
  buffsLeft: string[];
  /** Each ended season, latest first; none until a season has ended. */
  pastSeasons: PastSeason[];
  transfers: TransferWeek[];
  leagues: LeagueRow[];
}

const player = (name: string, team: TeamCode): ProfilePlayer => ({ id: playerId(name), name, team });

/** A series from his team's side: its day, who it was against, how it ended (the slot already names his team). */
function seriesLine(team: TeamCode, id: string, week: readonly Series[] = WEEK3_SERIES_AT_POINTS): PickSeries {
  const s = seriesById(week, id);
  const side = playedFromSide(s, team);
  return { day: s.day, opponent: side.opponent, result: seriesResult(side.score, s.state === "live"), ...(s.state === "live" && { live: true }) };
}

/** Her Week 3 nine, each with his points so far and his series, as every page gives them. */
const WEEK3_TEAM: ProfilePick[] = MINJI_WEEK3_TEAM.map((pick) => {
  const { team, role } = statsOf(pick.name);
  const ids = WEEK3_SERIES_AT_POINTS.filter((s) => seriesPointsIn(pick.name, s.id) !== undefined).map((s) => s.id);
  const plays = isBench(pick.slot) || (pick.slot === "flex" && role !== "coach") ? role : undefined;
  const base = { slot: pick.slot, ...player(pick.name, team), ...(plays && { plays }), ...(pick.mark && { mark: pick.mark }) };
  if (ids.length === 0) return { ...base, series: [] };
  return { ...base, points: weekPickPoints(pick), ...(pick.mark && { own: weekPointsOf(pick.name, 3) }), series: ids.map((id) => seriesLine(team, id)) };
});

const [W1, W2] = MINJI_EARLIER_WEEKS;

/** Her Overall rank at Week 3 and its move. */
const OVERALL = { rank: 21_804, move: 3_112 };

export const PROFILE: ProfileData = {
  manager: {
    id: MANAGERS.minji.id,
    team: MANAGERS.minji.team,
    country: MANAGERS.minji.country,
    favouriteTeam: "GEN",
    follow: "following",
    overall: { ...OVERALL, tier: overallTierOf(OVERALL.rank) },
  },
  currentWeek: 3,
  weeks: [
    { week: 1, points: W1, final: true, cheers: [] },
    { week: 2, points: W2, final: true, cheers: [] },
    {
      week: 3,
      points: MINJI_WEEK3.points,
      ...figuresOf(3),
      highestBy: TOP_MANAGER.id,
      final: false,
      buff: "Double Captain",
      team: WEEK3_TEAM,
      cheers: [
        { kind: "jeer", line: "The template was right there, mate.", fromTeam: MANAGERS.dan.team },
        { kind: "cheer", line: "This coffee is Keria-tier support.", fromTeam: MANAGERS.jae.team },
      ],
    },
  ],
  history: [
    { week: 3, ...MINJI_WEEK3, overall: OVERALL.rank, move: OVERALL.move, transfers: 5, cost: MINJI_WEEK3_HITS * HIT_POINTS, bankM: 0.5, valueM: 100.9, buff: "Double Captain" },
    { week: 2, points: W2, total: W1 + W2, weekRank: 4_211, overall: 24_916, move: 9_870, transfers: 1, bankM: 1.0, valueM: 100.6 },
    { week: 1, points: W1, total: W1, weekRank: 34_786, overall: 34_786, bankM: 2.5, valueM: 100.0 },
  ],
  buffsLeft: ["Remake"],
  pastSeasons: [],
  transfers: [
    {
      week: 3,
      at: { local: "Tue 19 Jan 9:00am" },
      cost: "Double Captain · 3 hits",
      transfers: [
        { slot: "top", out: { ...player("Doran", "T1"), priceM: 13.0 }, in: { ...player("Kiin", "GEN"), priceM: 13.5 }, gained: 1 },
        { slot: "bot", out: { ...player("Peyz", "T1"), priceM: 13.0 }, in: { ...player("Ruler", "GEN"), priceM: 16.0 }, gained: 4 },
        { slot: "sup", out: { ...player("Lehends", "NS"), priceM: 10.0 }, in: { ...player("Keria", "T1"), priceM: 12.0 }, gained: -1 },
        { slot: "flex", out: { ...player("Siwoo", "DK"), priceM: 11.0 }, in: { ...player("Kingen", "NS"), priceM: 6.0 }, gained: -4 },
        { slot: "jng", out: { ...player("Peanut", "NS"), priceM: 15.5 }, in: { ...player("Canyon", "GEN"), priceM: 15.5 }, gained: 2 },
      ],
    },
    {
      week: 2,
      at: { local: "Mon 11 Jan 12:40pm" },
      cost: "1 free",
      transfers: [{ slot: "bot", out: { ...player("Smash", "T1"), priceM: 6.0 }, in: { ...player("Peyz", "T1"), priceM: 13.0 }, gained: 6 }],
    },
  ],
  leagues: [
    { id: OVERALL_LEAGUE, name: "Overall", ...OVERALL },
    { id: "south-korea", name: "South Korea", rank: 2_310, move: 402 },
    { id: "gen-supporters", name: "GEN supporters", rank: 1_977, move: 288 },
    // The Pub League table's: top, held.
    { id: "pub-league", name: "Pub League", rank: 1, move: 0 },
  ],
};

/** Week 3's top manager so far, every Highest ›'s profile (Craig, 30 Nov 2026): each week's Highest is his, Double Captain on in Week 3. */
const TOP_WEEKS = [1, 2, 3].map((week) => ({ week, ...figuresOf(week) }));

/** His Overall rank and its move, as Overall lists him. */
const TOP_OVERALL = { rank: 2, move: 3 };

const topTotal = (upTo: number) => TOP_WEEKS.filter((w) => w.week <= upTo).reduce((sum, w) => sum + w.highest, 0);

export const TOP_PROFILE: ProfileData = {
  manager: {
    id: TOP_MANAGER.id,
    team: TOP_MANAGER.team,
    country: TOP_MANAGER.country,
    favouriteTeam: "HLE",
    follow: "follow",
    overall: { ...TOP_OVERALL, tier: overallTierOf(TOP_OVERALL.rank) },
  },
  currentWeek: 3,
  weeks: TOP_WEEKS.map(({ week, average, highest }) => ({
    week,
    points: highest,
    average,
    highest,
    highestBy: TOP_MANAGER.id,
    final: week < 3,
    ...(week === 3 && { buff: "Double Captain" as const }),
    cheers: [],
  })),
  history: [...TOP_WEEKS].reverse().map(({ week, highest }) => ({
    week,
    points: highest,
    total: topTotal(week),
    ...(week < 3 && { weekRank: 1 }),
    overall: TOP_OVERALL.rank,
    bankM: 0.5,
    valueM: 101.2,
    ...(week === 3 && { buff: "Double Captain" as const }),
  })),
  buffsLeft: ["Remake"],
  pastSeasons: [],
  transfers: [],
  leagues: [{ id: OVERALL_LEAGUE, name: "Overall", ...TOP_OVERALL }],
};

/** Your own page, as My profile opens it: no Follow, and Home's, Points' and Leagues' figures. */
const MY_WEEKS = [...MY_EARLIER_WEEKS, MY_WEEK3.liveTotal].map((points, i) => ({ week: i + 1, points }));
const { rank, move, tier } = MY_OVERALL;

/** Each week's nine, as Points shows them. */
const MY_TEAMS = [squadIn(WEEK1_PLAYED), squadIn(WEEK2_PLAYED), POINTS_SQUAD];

/** One of the nine in a week, `before` him in the squad: the first on the bench is `bench1`. */
function myPick(pick: PointsPick, week: number, before: readonly PointsPick[]): ProfilePick {
  const { name, team, role, mark, series } = pick;
  const slot = pick.slot === "bench" ? (before.some((p) => p.slot === "bench") ? "bench2" : "bench1") : pick.slot;
  return {
    slot,
    ...player(name, team),
    ...((isBench(slot) || slot === "flex") && { plays: role }),
    ...(mark && { mark, own: rawWeekOf(pick) }),
    ...(series.length > 0 && { points: weekOf(pick) }),
    series: series.map((s) => seriesLine(team, s.id, SERIES_BY_WEEK[week - 1])),
  };
}

export const MY_PROFILE: ProfileData = {
  manager: { id: SAMPLE_MANAGER.id, team: SAMPLE_MANAGER.team, country: SAMPLE_MANAGER.country, favouriteTeam: "T1", follow: "self", overall: { rank, move, tier } },
  currentWeek: MY_WEEKS.length,
  weeks: MY_WEEKS.map(({ week, points }) => {
    const { average, highest } = figuresOf(week);
    return { week, points, average, highest, highestBy: TOP_MANAGER.id, final: week < MY_WEEKS.length, team: MY_TEAMS[week - 1]?.map((pick, i, squad) => myPick(pick, week, squad.slice(0, i))), cheers: [] };
  }),
  history: MY_WEEKS.map(({ week, points }) => ({ week, points, total: sum(MY_WEEKS.slice(0, week).map((w) => w.points)) })).reverse(),
  buffsLeft: ["Remake"],
  pastSeasons: [],
  transfers: [],
  leagues: [{ id: OVERALL_LEAGUE, name: "Overall", rank, move }, ...MY_LEAGUES.map((league) => ({ id: league.id, name: league.name, rank: league.rank, move: league.move }))],
};

/** Each made-up profile by manager id; any other id opens Minji's, the picture's, until the backend feeds them. */
export const PROFILES: Readonly<Record<string, ProfileData>> = { [MANAGERS.minji.id]: PROFILE, [TOP_MANAGER.id]: TOP_PROFILE, [SAMPLE_MANAGER.id]: MY_PROFILE };
