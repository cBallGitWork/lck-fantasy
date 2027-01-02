// Home's made-up data: the approved pictures' own Split 1 Week 3 and Week 4 (docs/design/approved/home/),
// built on the shared weeks (src/fixtures/week3.ts). Every name and number is an example; who may not
// start, the next deadlines and All managers' counts are Home's own (#473).

import type { BuffEffect } from "../../../convex/squads/buffs";
import { NEXT_SPLIT, SEASON_POINTS, SPLIT_OVER } from "../../fixtures/break";
import { POPUP_STATES } from "../playoffs-popup/fixtures";
import { FOLLOWED_WEEK3, MANAGERS, TOP_MANAGER } from "../../fixtures/managers";
import { cardOf, EVERYONE, weekPointsOf } from "../../fixtures/players";
import { MY_LEAGUES, MY_OVERALL } from "../../fixtures/myLeagues";
import { opponent, seriesById, seriesOf } from "../../fixtures/series";
import { DEFAULT_STREAM, STREAMS } from "../../fixtures/streams";
import {
  captained,
  DOUBLE_CAPTAIN_MULTIPLIER,
  BEST_OF,
  COMPETITION,
  countdown,
  LIVE_SERIES_ID,
  SAMPLE_MANAGER,
  MY_PLAYERS,
  MY_WEEK3,
  PICK_TEAM_SQUAD,
  playedIn,
  playerId,
  POINTS_AT,
  POINTS_SQUAD,
  POINTS_WEEK,
  PREVIEW_ZONE,
  rawWeekOf,
  seriesPoints,
  statsOf,
  WEEK3_FINAL,
  WEEK3_SERIES_AT_POINTS,
  WEEK4_DEADLINE,
  WEEK4_FREE_TRANSFERS,
  WEEK4_SERIES,
  type BuffName,
} from "../../fixtures/week3";
import { faceOff, momentIn, sum } from "../../parts";
import { flexPlays, isBench, type RoleKey } from "../../rift";
import { PICK_TEAM_DATA } from "../pick-team/fixtures";
import { nextDeadlines, type Deadline } from "./deadlines";
import { starAndFlop, type WeekPlayer } from "./starFlop";
import type { Doubt, HomeBreakData, HomeData, HomeDeadline, HomeFollowing, HomeIdleData, HomeLiveData, HomeShared, HomeWeek, InSeries, ManagersWeek, Named, PlayedBuff, WeekPick } from "./types";
import { MS_PER_WEEK } from "../../../shared/time";

/** The pictures' data: every panel has something in it. */
type Full<Data extends HomeShared> = Data & { deadline: HomeDeadline; following: HomeFollowing; week: HomeWeek & { highest: number; highestBy: string } };

/** A player as a row names him: team, name, and whether he is in Baron Steal FC's squad. */
const named = (name: string): Named => {
  const { team } = statsOf(name);
  return { name, team, go: cardOf(name), ...(MY_PLAYERS.has(name) && { mine: true }) };
};

/** The idle pictures' own moment, by design not Points' or Pick Team's: Tuesday evening, 9h 45m before Week 4's deadline. */
const IDLE_AT = "2027-01-19T22:00:00Z";

/** Split 1's calendar from Week 4 on: Weeks 5 to 7 a week apart, made up, as the season's data holds Weeks 1 to 4. */
const CALENDAR: Deadline[] = [4, 5, 6, 7].map((week) => ({ split: COMPETITION, week, at: Date.parse(WEEK4_DEADLINE.at) + (week - 4) * MS_PER_WEEK }));

/** The deadlines after Week 4's as the panel lists them, one in the next split named with it. */
const NEXT_DEADLINES = nextDeadlines(CALENDAR, CALENDAR[0]!).map((d) => ({
  week: d.week,
  ...(d.split !== COMPETITION && { split: d.split }),
  local: momentIn(d.at, PREVIEW_ZONE),
}));

/** Each Week 4 starter who may not play: the admin's flag on him, as Pick Team shows it. Never the bench. */
const DOUBTS: Doubt[] = PICK_TEAM_SQUAD.flatMap((p) => {
  const news = PICK_TEAM_DATA.players[playerId(p.name)]?.news;
  if (isBench(p.slot) || !news) return [];
  return [{ name: p.name, team: p.team, role: p.role, flag: news.flag, note: news.note }];
});

/** A buff by name, its effect and line from Pick Team's buffs. */
function buffOf(name: BuffName): PlayedBuff {
  const buff = PICK_TEAM_DATA.buffs.find((b) => b.name === name);
  const effect: BuffEffect | undefined = buff?.here;
  if (!buff || !effect) throw new Error(`Pick Team has no ${name}`);
  return { effect, name, does: buff.does };
}

const DOUBLE_CAPTAIN: BuffName = "Double Captain";

/** Who wears the second C with it on. */
const SECOND_CAPTAIN = "Ruler";

/** A followed manager's Week 3 series, as the Following panel lists it. */
function followed(who: keyof typeof FOLLOWED_WEEK3) {
  const { seriesId, points } = FOLLOWED_WEEK3[who];
  const { home, away } = seriesById(WEEK3_SERIES_AT_POINTS, seriesId);
  return { id: `${who}-${seriesId}`, managerId: MANAGERS[who].id, manager: MANAGERS[who].team, series: faceOff(home, away), points };
}

const following = (final: boolean): HomeFollowing => ({
  week: 3,
  final,
  cheerable: true,
  items: [followed("minji"), followed("dan"), followed("jae")],
  received: { cheer: "jeer", line: "Sell your bot laner", from: MANAGERS.minji.team, week: 3 },
});

const SHARED: Pick<HomeShared, "team" | "overall" | "leagues" | "followsNoOne" | "requests"> = {
  followsNoOne: false,
  requests: 0,
  team: SAMPLE_MANAGER.team,
  overall: { tier: MY_OVERALL.tier, rank: MY_OVERALL.rank, move: MY_OVERALL.move },
  leagues: MY_LEAGUES.map(({ id, name, rank, move }) => ({ id, name, rank, move })),
};

const deadline = (from: string, buff?: PlayedBuff): HomeDeadline => ({
  week: 4,
  local: WEEK4_DEADLINE.local,
  countdown: countdown(from, WEEK4_DEADLINE.at),
  freeTransfers: WEEK4_FREE_TRANSFERS,
  ...(buff && { buff }),
  doubts: DOUBTS,
  next: NEXT_DEADLINES,
});

/** A star or flop as the week panel shows him. */
const pickOf = (p: WeekPlayer): WeekPick => ({ ...named(p.name), points: p.points, eoPct: p.eoPct });

/** A week's players and coaches as star and flop are picked from them: every page's week points and owned %. */
export const fieldOf = (week: number): WeekPlayer[] => EVERYONE.map((p) => ({ name: p.name, points: weekPointsOf(p.name, week), eoPct: p.ownedPct }));

/** Week 3's field so far: the idle pictures' star and flop. */
export const WEEK3_FIELD: WeekPlayer[] = fieldOf(3);

const starFlopOf = (week: number, field: readonly WeekPlayer[]) => {
  const { stars, flops } = starAndFlop(field);
  return { week, stars: stars.map(pickOf), flops: flops.map(pickOf) };
};

/** What Double Captain adds to Baron Steal FC's Week 3 so far: each Captain's points at its ×2, over what they give without it. */
const DOUBLE_CAPTAIN_ADDS = sum(
  POINTS_SQUAD.map((p) => {
    if (p.mark) return rawWeekOf(p) * DOUBLE_CAPTAIN_MULTIPLIER - captained(rawWeekOf(p));
    return p.name === SECOND_CAPTAIN ? rawWeekOf(p) * (DOUBLE_CAPTAIN_MULTIPLIER - 1) : 0;
  }),
);

/** All managers' made-up facts. */
const fact = (kind: ManagersWeek["facts"][number]["kind"], name: string, value: number) => ({ kind, ...named(name), value });

// A series live: Saturday of Week 3, T1 v DK in game 2 (1440.png).

const live = seriesById(WEEK3_SERIES_AT_POINTS, LIVE_SERIES_ID);
if (!live.score || live.liveGame === undefined) throw new Error(`${LIVE_SERIES_ID} is live at Points' moment, with its score and game`);

/** Your player's points so far in the live series, the Captain's before ×1.5. */
function inLive(name: string): InSeries {
  const played = playedIn(name, LIVE_SERIES_ID);
  const mark = POINTS_SQUAD.find((p) => p.name === name)?.mark;
  return { ...named(name), ...(mark && { mark }), points: seriesPoints(played.games, played.coachResult) };
}

/** Home while T1 v DK game 2 is live. */
export const HOME_LIVE: Full<HomeLiveData> = {
  ...SHARED,
  state: "live",
  deadline: deadline(POINTS_AT),
  series: { week: 3, rows: WEEK3_SERIES_AT_POINTS },
  following: following(false),
  managers: [
    { week: 3, soFar: false, facts: [fact("captained", "Chovy", 38)] },
    { week: 4, soFar: true, facts: [fact("bought", "Kiin", 36_750), fact("sold", "Zeka", 28_930)] },
  ],
  week: { week: 3, final: false, points: MY_WEEK3.liveTotal, average: POINTS_WEEK.average, highest: POINTS_WEEK.highest, highestBy: TOP_MANAGER.id, starFlop: starFlopOf(2, fieldOf(2)) },
  live: { home: live.home, away: live.away, score: live.score, game: live.liveGame, bestOf: BEST_OF },
  streams: STREAMS,
  pickedStream: DEFAULT_STREAM,
  inSeries: POINTS_SQUAD.filter((p) => p.series.some((s) => s.id === LIVE_SERIES_ID)).map((p) => inLive(p.name)),
};

// Nothing live: Tuesday evening before Week 4's deadline (1440-idle.png).

/** A Week 4 team's opponents, in order. */
const opponentsOf = (team: string) => seriesOf(WEEK4_SERIES, team).map((s) => opponent(s, team));

/** Home with nothing live, Week 4 to come. */
export const HOME_IDLE: Full<HomeIdleData> = {
  ...SHARED,
  state: "idle",
  deadline: deadline(IDLE_AT),
  series: { week: 4, rows: WEEK4_SERIES },
  following: following(true),
  managers: [{ week: 4, soFar: true, facts: [fact("captained", "Faker", 34), fact("bought", "Kiin", 41_208), fact("sold", "Zeka", 31_412)] }],
  week: { week: 3, final: true, points: MY_WEEK3.finalTotal, ...WEEK3_FINAL, highestBy: TOP_MANAGER.id, starFlop: starFlopOf(3, WEEK3_FIELD) },
  lineupWeek: 4,
  lineup: PICK_TEAM_SQUAD.flatMap((p) => {
    if (isBench(p.slot)) return [];
    const news = DOUBTS.find((d) => d.name === p.name)?.flag;
    const plays: RoleKey | undefined = flexPlays(p.slot, p.role);
    return [{ slot: p.slot, name: p.name, team: p.team, go: cardOf(p.name), ...(plays && { plays }), ...(p.mark && { mark: p.mark }), ...(news && { news }), opponents: opponentsOf(p.team) }];
  }),
  bench: PICK_TEAM_SQUAD.filter((p) => isBench(p.slot)).map((p) => ({ role: p.role, name: p.name, team: p.team, go: cardOf(p.name), opponents: opponentsOf(p.team) })),
};

/** Double Captain played for Week 4, before the deadline. */
export const HOME_BUFF: Full<HomeIdleData> = {
  ...HOME_IDLE,
  deadline: deadline(IDLE_AT, buffOf(DOUBLE_CAPTAIN)),
  lineupBuff: buffOf(DOUBLE_CAPTAIN),
  lineup: HOME_IDLE.lineup.map((p) => (p.name === SECOND_CAPTAIN ? { ...p, mark: "C" as const } : p)),
};

/** Double Captain on in the live week: its tag by the total, both Captains' ×2 in it. */
export const HOME_BUFF_LIVE: Full<HomeLiveData> = { ...HOME_LIVE, week: { ...HOME_LIVE.week, points: HOME_LIVE.week.points + DOUBLE_CAPTAIN_ADDS, buff: DOUBLE_CAPTAIN } };

/** Between the splits (approved/between-splits/): Split 1 over after its Week 11. */
const LAST_WEEK = 11;
export const HOME_BREAK: HomeBreakData = {
  ...SHARED,
  state: "break",
  deadline: null,
  over: SPLIT_OVER,
  next: { ...NEXT_SPLIT, deadlines: [["Wed 21 Jul 8:45am", 12], ["Wed 28 Jul 8:45am", 13], ["Wed 4 Aug 8:45am", 14]].map(([local, week]) => ({ local: String(local), week: Number(week) })) },
  seasonPoints: SEASON_POINTS,
  series: { week: LAST_WEEK, rows: [] },
  following: { ...following(true), week: LAST_WEEK },
  managers: [],
  week: { week: LAST_WEEK, final: true, points: 109, average: 79, highest: 136, highestBy: TOP_MANAGER.id, starFlop: { ...starFlopOf(3, WEEK3_FIELD), week: LAST_WEEK } },
};

/** Before the next split's dates are out. */
const HOME_BREAK_NO_DATES: HomeBreakData = { ...HOME_BREAK, next: null };

/** A new split's window open and no team saved for it (spec/12, Home); no picture draws it. */
const HOME_NEW_TEAM: HomeIdleData = { ...HOME_IDLE, deadline: { ...HOME_IDLE.deadline, needsTeam: true, freeTransfers: null, doubts: [] }, lineup: [], bench: [] };
/** The same, with nine picked and not saved. */
const HOME_WAITING: HomeIdleData = { ...HOME_NEW_TEAM, unsaved: true, lineup: HOME_IDLE.lineup.map((p) => ({ ...p, mark: undefined })), bench: HOME_IDLE.bench };

/** The live Home under the playoffs pop-up, whichever of its states is open. */
const UNDER_POPUP = Object.fromEntries(Object.keys(POPUP_STATES).map((state) => [state, HOME_LIVE]));

/** Every state the pictures draw, by its dev name, with `new-team` and `waiting`. */
export const HOME_STATES: Record<string, HomeData> = { idle: HOME_IDLE, buff: HOME_BUFF, "buff-live": HOME_BUFF_LIVE, break: HOME_BREAK, "break-no-dates": HOME_BREAK_NO_DATES, "new-team": HOME_NEW_TEAM, waiting: HOME_WAITING, ...UNDER_POPUP };
