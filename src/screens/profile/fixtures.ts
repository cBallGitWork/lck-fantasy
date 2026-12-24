// Minji Park's profile, laid out as the approved picture (docs/design/approved/profile/), and the
// profile of Week 3's top manager, at the preview's moment (src/fixtures/weeks.ts, NOW): Week 3 not
// final, T1 v DK live. Her team's points are every page's (src/fixtures/players.ts). Not roster data.

import { MANAGERS, MINJI_EARLIER_WEEKS, MINJI_WEEK3, MINJI_WEEK3_HITS, MINJI_WEEK3_TEAM, TOP_MANAGER, weekPickPoints } from "../../fixtures/managers";
import { seriesPointsIn, weekPointsOf } from "../../fixtures/players";
import { playedFromSide, seriesById } from "../../fixtures/series";
import { CAPTAIN_MULTIPLIER, DOUBLE_CAPTAIN_MULTIPLIER, figuresOf, HIT_POINTS, playerId, statsOf, WEEK3_SERIES_AT_POINTS, type BuffName, type TeamCode } from "../../fixtures/week3";
import { overallTierOf } from "../../fixtures/myLeagues";
import { result, type CheerKind, type Standing } from "../../parts";
import type { Tier } from "../../../convex/leagues/tiers";
import { BUFF_EFFECTS, type BuffEffect } from "../../../convex/squads/buffs";
import { SEASON_DATA } from "../../../shared/region";
import type { Mark, RoleKey, SlotKey, SquadSlot } from "../../rift";

/** Whether you follow the manager; `self` is your own profile, which has no key. */
export type FollowState = "following" | "follow" | "requested" | "self";

export interface ProfileManager {
  id: string;
  name: string;
  team: string;
  /** The manager's country: the flag before their name (spec/16, Flags). */
  country: string;
  /** The team name in hangul (spec/13); empty for none. The profile no longer draws it (approved/profile/, Changed by the reskin). */
  hangul: string;
  /** The favourite team's code (spec/13). */
  favouriteTeam: TeamCode;
  follow: FollowState;
  /** Overall as a LoL tier, by the team name (spec/08): the tier, its rank and move. */
  overall: Standing;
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
  /** How it ended for his team: `W 2–0`. */
  result: string;
}

export interface ProfilePick extends ProfilePlayer {
  slot: SquadSlot;
  /** The role he plays: the Flex's and the bench's, shown after the slot. */
  plays?: RoleKey;
  mark?: Mark;
  /** The week's points, Captain's ×1.5 in; absent when he didn't play. */
  points?: number;
  /** A Captain's own points, before his multiplier: the sum beside his points, `17 × 1.5`. */
  own?: number;
  /** The week's series he played, from his team's side; none when he didn't play. */
  series: PickSeries[];
}

/** A cheer or jeer parked on her profile for the week: its line, and the sender as team name and person (spec/14). */
export interface Parked {
  kind: CheerKind;
  line: string;
  /** The sender's name. */
  from: string;
  /** The sender's team's name. */
  fromTeam: string;
}

export interface PointsWeek {
  week: number;
  points: number;
  average?: number;
  highest?: number;
  /** The manager whose week is Highest, whom Highest › opens (Craig, 30 Nov 2026). */
  highestBy?: string;
  final: boolean;
  /** The buff played that week. */
  buff?: BuffName;
  /** Her team that week; absent until the backend feeds it. */
  team?: ProfilePick[];
  cheers: Parked[];
}

export interface HistoryRow {
  week: number;
  points: number;
  total: number;
  /** Absent until the week is final. */
  weekRank?: number;
  overall: number;
  /** Places moved on Overall: up is positive. */
  move?: number;
  transfers?: number;
  /** The points the week's transfers took over the free ones: 6 for one extra (spec/03); absent for none. */
  cost?: number;
  bankM: number;
  valueM: number;
  buff?: BuffName;
}

export interface Transfer {
  slot: SlotKey;
  out: ProfilePlayer & { priceM: number };
  in: ProfilePlayer & { priceM: number };
  /** Points the player in scored over the player out. */
  gained: number;
}

export interface TransferWeek {
  week: number;
  /** When the transfers were made, in your time. */
  at: { local: string };
  /** The week's cost: the buff and hits, or free transfers used. */
  cost: string;
  transfers: Transfer[];
}

/** Overall's id among a manager's leagues: the head's line shows it, so the Leagues list leaves it out. */
export const OVERALL_LEAGUE = "overall";

export interface LeagueRow {
  id: string;
  name: string;
  rank: number;
  /** Places moved: up is positive. */
  move: number;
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
  buffsLeft: BuffName[];
  /** Each ended season, latest first; none until a season has ended. */
  pastSeasons: PastSeason[];
  transfers: TransferWeek[];
  leagues: LeagueRow[];
}

const player = (name: string, team: TeamCode): ProfilePlayer => ({ id: playerId(name), name, team });

/** A series from his team's side: its day, who it was against, how it ended (the slot already names his team). */
function seriesLine(team: TeamCode, id: string): PickSeries {
  const s = seriesById(WEEK3_SERIES_AT_POINTS, id);
  const side = playedFromSide(s, team);
  return { day: s.day, opponent: side.opponent, result: result(side.score) };
}

/** A buff's effect by its name, from the season's data: its icon is drawn by its effect. */
export function buffEffect(name: BuffName): BuffEffect | undefined {
  const effect = SEASON_DATA.settings.buffs.find((buff) => buff.name === name)?.effect;
  return BUFF_EFFECTS.find((one) => one === effect);
}

/** What each Captain's points are multiplied by in a week: ×2 under Double Captain (spec/06), else ×1.5. */
export const captainTimes = (buff: BuffName | undefined) => (buff === "Double Captain" ? DOUBLE_CAPTAIN_MULTIPLIER : CAPTAIN_MULTIPLIER);

/** Her Week 3 nine, each with his points so far and his series, as every page gives them. */
const WEEK3_TEAM: ProfilePick[] = MINJI_WEEK3_TEAM.map((pick) => {
  const { team, role } = statsOf(pick.name);
  const ids = WEEK3_SERIES_AT_POINTS.filter((s) => seriesPointsIn(pick.name, s.id) !== undefined).map((s) => s.id);
  const plays = pick.slot === "flex" || pick.slot.startsWith("bench") ? (role === "coach" ? undefined : role) : undefined;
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
    name: MANAGERS.minji.name,
    team: MANAGERS.minji.team,
    country: MANAGERS.minji.country,
    hangul: "쵸비는 바로 거기 있었다",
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
      buff: "Bench Boost",
      team: WEEK3_TEAM,
      cheers: [
        { kind: "jeer", line: "The template was right there, mate.", from: MANAGERS.dan.name, fromTeam: MANAGERS.dan.team },
        { kind: "cheer", line: "This coffee is Keria-tier support.", from: MANAGERS.jae.name, fromTeam: MANAGERS.jae.team },
      ],
    },
  ],
  history: [
    { week: 3, ...MINJI_WEEK3, overall: OVERALL.rank, move: OVERALL.move, transfers: 5, cost: MINJI_WEEK3_HITS * HIT_POINTS, bankM: 0.5, valueM: 100.9, buff: "Bench Boost" },
    { week: 2, points: W2, total: W1 + W2, weekRank: 4_211, overall: 24_916, move: 9_870, transfers: 1, bankM: 1.0, valueM: 100.6 },
    { week: 1, points: W1, total: W1, weekRank: 34_786, overall: 34_786, bankM: 2.5, valueM: 100.0 },
  ],
  buffsLeft: ["Double Captain", "Remake"],
  pastSeasons: [],
  transfers: [
    {
      week: 3,
      at: { local: "Tue 9:00am" },
      cost: "Bench Boost · 3 hits",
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
      at: { local: "Mon 12:40pm" },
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
    name: TOP_MANAGER.name,
    team: TOP_MANAGER.team,
    country: TOP_MANAGER.country,
    hangul: "뱅뱅 봇",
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
  buffsLeft: ["Bench Boost", "Remake"],
  pastSeasons: [],
  transfers: [],
  leagues: [{ id: OVERALL_LEAGUE, name: "Overall", ...TOP_OVERALL }],
};

/** Each made-up profile by manager id; any other id opens Minji's, the picture's, until the backend feeds them. */
export const PROFILES: Readonly<Record<string, ProfileData>> = { [MANAGERS.minji.id]: PROFILE, [TOP_MANAGER.id]: TOP_PROFILE };
