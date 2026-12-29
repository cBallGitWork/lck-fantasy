// Flol: ranks and weeks, written from the spec alone (SPEC.md, spec/08, spec/10, spec/16, with
// spec/03, 06, 09, 11, 12, 14 where those point). The project's code was not read.
// The spec has no numbered IDs, so each function names its file and heading, "spec/08 Tables".
// A case the spec doesn't settle throws Error("silent: ...").
// Times are epoch milliseconds. Money is whole won or euros. Weeks are numbered through the
// season (seasonWeek), except where a function says "in its split".

export type Region = "LCK" | "LEC";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function silent(what: string): never {
  throw new Error(`silent: ${what}`);
}

// Values the spec says are data. Defaults are the values the spec prints. The clocks and the first
// day of a week are from data/<region>/season-2027.json ("The LEC's facts are data for that
// region", spec/16 The LEC; "how a gameweek is grouped", spec/10 Stages).
export const DATA = {
  deadlineMinutesBefore: 15, // spec/10 Gameweeks
  finalAfterHours: 3, // spec/11 Final (0 on the sim, spec/15)
  loadingMinutes: 60, // spec/03 After a deadline
  reopenDays: 14, // spec/03 Between the splits
  privateLeagueCap: 25, // spec/08 Private leagues; per region, spec/16 Leagues in the LEC
  leagueNameMax: 30, // spec/08 Private leagues
  wrongCodes: 10, // spec/08 Private leagues
  wrongCodeHours: 1,
  pageSize: 50, // spec/08 The Leagues page
  pageTop: 5, // spec/08 The Leagues page, the Flol Discord example
  pageAround: 2,
  regions: {
    LCK: { timeZone: "Asia/Seoul", weekStartsOn: 1, overallSplits: true },
    LEC: { timeZone: "Europe/Berlin", weekStartsOn: 4, overallSplits: false },
  } as Record<Region, { timeZone: string; weekStartsOn: number; overallSplits: boolean }>,
};

// ---------------------------------------------------------------------------------------------
// The competition's own clock
// ---------------------------------------------------------------------------------------------

export type LocalTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function localTime(at: number, timeZone: string): LocalTime {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
  }).formatToParts(new Date(at));
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

function asIfUtc(t: LocalTime): number {
  return Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second);
}

/** The instants at which a zone's wall clock reads `wall`: one, or none or two at a clock change. */
function instantsOf(wall: number, timeZone: string): number[] {
  const found = new Set<number>();
  for (const probe of [wall - DAY, wall, wall + DAY]) {
    const offset = asIfUtc(localTime(probe, timeZone)) - Math.floor(probe / 1000) * 1000;
    const candidate = wall - offset;
    if (asIfUtc(localTime(candidate, timeZone)) === wall) found.add(candidate);
  }
  return [...found].sort((a, b) => a - b);
}

/** spec/10 Gameweeks: dates go by the competition's own clock. 00:30 KST on 1 January is the new year's season. */
export function seasonYearOfGame(gameStart: number, timeZone: string): number {
  return localTime(gameStart, timeZone).year;
}

/** The same for a whole series. A series over midnight on 31 December is not settled. */
export function seasonYearOfSeries(gameStarts: number[], timeZone: string): number {
  const years = new Set(gameStarts.map((g) => seasonYearOfGame(g, timeZone)));
  if (years.size !== 1) silent("a series whose games fall either side of the new year");
  return [...years][0];
}

// ---------------------------------------------------------------------------------------------
// Which series belongs to which week
// ---------------------------------------------------------------------------------------------

/**
 * spec/10 Gameweeks: a gameweek is one LCK week; spec/16 Weeks in the LEC: one LEC week.
 * Returns the local date (YYYY-MM-DD) the league week holding this moment starts on.
 * The LCK's Monday opens its week (spec/10's HLE v KT, moved from week 3 to "week 4's Monday").
 */
export function leagueWeekStart(at: number, timeZone: string, weekStartsOn: number): string {
  const t = localTime(at, timeZone);
  const day = Date.UTC(t.year, t.month - 1, t.day);
  const back = (new Date(day).getUTCDay() - weekStartsOn + 7) % 7;
  return new Date(day - back * DAY).toISOString().slice(0, 10);
}

/** spec/10 Gameweeks: a series counts in the gameweek it is played, so the week of its games, not its old slot. */
export function leagueWeekOfSeries(
  gameStarts: number[],
  timeZone: string,
  weekStartsOn: number,
): string {
  if (gameStarts.length === 0) silent("which week a series with no games (a forfeit) is played in");
  const weeks = new Set(gameStarts.map((g) => leagueWeekStart(g, timeZone, weekStartsOn)));
  if (weeks.size !== 1) silent("a series started in one week and finished in another");
  return [...weeks][0];
}

export type ScheduledSeries = {
  id: string;
  /** When it is to be played, or was: a postponed series carries its new time. */
  start: number;
  split: number;
  stage: string;
};

export type Gameweek = {
  seasonWeek: number;
  split: number;
  /** spec/10 Gameweeks: each split starts at Week 1 again. */
  weekInSplit: number;
  stage: string;
  weekStart: string;
  deadline: number;
  seriesIds: string[];
};

/** spec/10 Gameweeks: 15 minutes before the week's first series; knockouts the same (spec/10 Knockouts, spec/16). */
export function deadlineOf(seriesStarts: number[], minutesBefore = DATA.deadlineMinutesBefore): number {
  if (seriesStarts.length === 0) throw new Error("a week with no series is no gameweek (spec/16)");
  return Math.min(...seriesStarts) - minutesBefore * MINUTE;
}

/**
 * Lays a schedule out as gameweeks.
 * spec/10 Gameweeks, Knockouts: one league week, never one bracket round.
 * spec/16 Weeks in the LEC: a week with no series is no gameweek, the game waits.
 */
export function gameweeksOf(
  series: ScheduledSeries[],
  timeZone: string,
  weekStartsOn: number,
  minutesBefore = DATA.deadlineMinutesBefore,
): Gameweek[] {
  const byWeek = new Map<string, ScheduledSeries[]>();
  for (const s of series) {
    const week = leagueWeekStart(s.start, timeZone, weekStartsOn);
    byWeek.set(week, [...(byWeek.get(week) ?? []), s]);
  }
  const weeks: Gameweek[] = [];
  const inSplit = new Map<number, number>();
  for (const weekStart of [...byWeek.keys()].sort()) {
    const held = byWeek.get(weekStart)!.sort((a, b) => a.start - b.start);
    if (new Set(held.map((s) => s.split)).size > 1) silent("one league week holding series of two splits");
    const stages = [...new Set(held.map((s) => s.stage))];
    // Two knockout stages share one set of values (spec/10 Knockouts), so only a mix matters.
    if (stages.length > 1 && new Set(stages.map(stageKind)).size > 1) {
      silent("one league week holding regular and knockout series: whose settings it runs under");
    }
    const split = held[0].split;
    const weekInSplit = (inSplit.get(split) ?? 0) + 1;
    inSplit.set(split, weekInSplit);
    weeks.push({
      seasonWeek: weeks.length + 1,
      split,
      weekInSplit,
      stage: held[0].stage,
      weekStart,
      deadline: deadlineOf(held.map((s) => s.start), minutesBefore),
      seriesIds: held.map((s) => s.id),
    });
  }
  return weeks;
}

/**
 * spec/10 Gameweeks: a postponed series counts in the week it is played.
 * HLE v KT leaves week 3 for week 4's Monday: none in week 3, two in week 4.
 */
export function weekOfMovedSeries(
  newStart: number,
  weeks: Gameweek[],
  timeZone: string,
  weekStartsOn: number,
): number {
  const weekStart = leagueWeekStart(newStart, timeZone, weekStartsOn);
  const week = weeks.find((w) => w.weekStart === weekStart);
  if (!week) silent("a series moved into a league week that is no gameweek");
  return week.seasonWeek;
}

/** What is left when moves take every series out of a week that already has a number. */
export function weekEmptiedByMoves(): never {
  return silent("a numbered gameweek whose every series is moved out of it");
}

/** spec/10 Gameweeks: each series a team plays that week counts. spec/16: uneven weeks too. */
export function seriesOfTeamInWeek(
  team: string,
  seasonWeek: number,
  series: { teams: [string, string]; seasonWeek: number }[],
): number {
  return series.filter((s) => s.seasonWeek === seasonWeek && s.teams.includes(team)).length;
}

/** spec/10 Gameweeks: a series played before the season's first deadline counts for nobody. */
export function seriesCountsForAnyone(playedAt: number, seasonFirstDeadline: number): boolean {
  return playedAt >= seasonFirstDeadline;
}

/** spec/10 Gameweeks: `Split 2 Week 1` where a page can show more than one split, else `Week 1`. */
export function weekLabel(splitName: string, weekInSplit: number, pageShowsSeveralSplits: boolean): string {
  return pageShowsSeveralSplits ? `${splitName} Week ${weekInSplit}` : `Week ${weekInSplit}`;
}

// ---------------------------------------------------------------------------------------------
// Deadlines
// ---------------------------------------------------------------------------------------------

/** spec/10 Gameweeks: a gameweek is live from its deadline, so at that very moment saves are off. */
export function deadlinePassed(now: number, deadline: number): boolean {
  return now >= deadline;
}

/**
 * spec/10 Gameweeks: if the league moves a week's first series, the deadline moves with it.
 * `newStarts` is every series start in the week after the move, a postponed arrival included.
 */
export function deadlineAfterMove(
  now: number,
  oldDeadline: number,
  newStarts: number[],
  minutesBefore = DATA.deadlineMinutesBefore,
): number {
  const moved = deadlineOf(newStarts, minutesBefore);
  if (moved === oldDeadline) return moved;
  if (deadlinePassed(now, oldDeadline)) silent("a week's first series moving after its deadline has passed");
  if (deadlinePassed(now, moved)) silent("a move that puts a week's new deadline already in the past");
  return moved;
}

/** spec/10 Gameweeks: saves made before the new deadline stand. */
export function saveStands(savedAt: number, deadlineNow: number): boolean {
  return !deadlinePassed(savedAt, deadlineNow);
}

/** spec/12 Home: the next three deadlines, rolling on into the next split's first once its date is known. */
export function nextDeadlines(now: number, knownDeadlines: number[], count = 3): number[] {
  return knownDeadlines
    .filter((d) => !deadlinePassed(now, d))
    .sort((a, b) => a - b)
    .slice(0, count);
}

// ---------------------------------------------------------------------------------------------
// When a series and a week are final
// ---------------------------------------------------------------------------------------------

export type SeriesEnd = {
  /** When it ended, null while it is to come or in play. */
  endedAt: number | null;
  /** When its settled stats landed, null until they do. */
  settledAt: number | null;
  forfeited?: boolean;
  cancelled?: boolean;
};

/** spec/11 Final: 3 hours after it ends; without settled data it stays provisional until that lands. */
export function seriesFinalAt(s: SeriesEnd, finalAfterHours = DATA.finalAfterHours): number | null {
  if (s.cancelled) silent("a series cancelled and never played: whether its week can turn final");
  if (s.forfeited) silent("when a forfeited series, with no games and no stats, turns final");
  if (s.endedAt === null || s.settledAt === null) return null;
  return Math.max(s.endedAt + finalAfterHours * HOUR, s.settledAt);
}

/** spec/10 Gameweeks: final once its last series is final. Null while any series isn't. */
export function weekFinalAt(series: SeriesEnd[], finalAfterHours = DATA.finalAfterHours): number | null {
  if (series.length === 0) throw new Error("a week with no series is no gameweek (spec/16)");
  const times = series.map((s) => seriesFinalAt(s, finalAfterHours));
  return times.some((t) => t === null) ? null : Math.max(...(times as number[]));
}

export type WeekState = "toCome" | "live" | "final";

/** spec/10 Gameweeks: live from its deadline, final once its last series is. */
export function weekState(now: number, deadline: number, finalAt: number | null): WeekState {
  if (!deadlinePassed(now, deadline)) return "toCome";
  return finalAt !== null && now >= finalAt ? "final" : "live";
}

/** spec/10 Gameweeks: auto-subs settle, and ranks lock, as the week turns final and not before. */
export function autoSubsAndRanksLocked(state: WeekState): boolean {
  return state === "final";
}

/** spec/11 Final: a correction counts until the week is final; after that points and ranks never move. */
export function correctionCounts(state: WeekState): boolean {
  return state !== "final";
}

/** spec/10 Stages: a setting changes only before a week's deadline; each week keeps those it ran under. */
export function settingsOfWeek<T>(
  now: number,
  deadline: number,
  keptAtDeadline: T | null,
  settingsNow: T,
): T {
  if (!deadlinePassed(now, deadline)) return settingsNow;
  if (keptAtDeadline === null) throw new Error("a week past its deadline must have its settings kept");
  return keptAtDeadline;
}

// ---------------------------------------------------------------------------------------------
// Stages, splits and the break between them
// ---------------------------------------------------------------------------------------------

export type StageKind = "regular" | "knockout";

/**
 * spec/10 Knockouts, The road to launch; spec/03 Knockouts; spec/16 Weeks in the LEC.
 * Super Week is one of the Cup's group weeks, on the normal rules.
 */
export function stageKind(stage: string): StageKind {
  switch (stage.toLowerCase()) {
    case "road to msi":
    case "play-in":
    case "playoffs":
      return "knockout";
    case "groups":
    case "super week":
    case "regular season":
    case "rounds 1-2":
    case "legend and rise":
      return "regular";
    default:
      return silent(`whether the stage "${stage}" is a knockout`);
  }
}

/** spec/10 Knockouts: cap 2 to 3, budget 100m to 110m, transfers ordinary, every series counts. Both regions. */
export function stageSettings(kind: StageKind): {
  teamCap: number;
  budget: number;
  unlimitedTransfers: boolean;
  everySeriesCounts: boolean;
} {
  return {
    teamCap: kind === "knockout" ? 3 : 2,
    budget: kind === "knockout" ? 110_000_000 : 100_000_000,
    unlimitedTransfers: false,
    everySeriesCounts: true,
  };
}

/** spec/08 Tables, spec/16 Leagues in the LEC: a season table and one per split. Road to MSI is in Split 1's. */
export function tableTabs(region: Region): string[] {
  return region === "LCK" ? ["Season", "Split 1", "Split 2"] : ["Season", "Spring", "Summer"];
}

/** spec/03 Between the splits: 14 days before by the calendar, at the same local clock time. */
export function transfersReopenAt(
  splitFirstDeadline: number,
  timeZone: string,
  days = DATA.reopenDays,
): number {
  const wall = asIfUtc(localTime(splitFirstDeadline, timeZone)) - days * DAY;
  const at = instantsOf(wall, timeZone);
  if (at.length !== 1) silent("transfers reopening at a clock time that a clock change skips or repeats");
  return at[0];
}

export type SplitTimes = {
  lastDeadline: number;
  /** When its last series finished (not when it turned final), null until then. */
  lastSeriesEndedAt: number | null;
  /** Null until the next split's date is known, or when there is no next split. */
  nextSplitFirstDeadline: number | null;
};

export type SplitPhase = "playing" | "lastWeek" | "break" | "nextOpen";

/**
 * spec/03 Between the splits. "lastWeek" runs from the split's last deadline to its last series'
 * end: a manager still sees the locked team. "break" is `Split 1 is over`.
 */
export function splitPhase(
  now: number,
  split: SplitTimes,
  timeZone: string,
  days = DATA.reopenDays,
): SplitPhase {
  if (!deadlinePassed(now, split.lastDeadline)) return "playing";
  if (split.lastSeriesEndedAt === null || now < split.lastSeriesEndedAt) return "lastWeek";
  if (split.nextSplitFirstDeadline === null) return "break";
  const reopen = transfersReopenAt(split.nextSplitFirstDeadline, timeZone, days);
  if (reopen < split.lastSeriesEndedAt) {
    silent("a split ending less than 2 weeks before the next split's first deadline");
  }
  return now >= reopen ? "nextOpen" : "break";
}

/** spec/03 After a deadline: transfers are locked for an hour after each deadline; spec/03 Between the splits. */
export function transfersOpen(
  now: number,
  passedDeadlines: number[],
  phase: SplitPhase,
  loadingMinutes = DATA.loadingMinutes,
): boolean {
  if (phase === "lastWeek" || phase === "break") return false;
  return !passedDeadlines.some((d) => now >= d && now < d + loadingMinutes * MINUTE);
}

// ---------------------------------------------------------------------------------------------
// Late joiners
// ---------------------------------------------------------------------------------------------

/**
 * spec/09 Joining late: scores from their first deadline after joining. Join in week 5 after its
 * deadline and week 6 is the first. A joiner starts on 0 points.
 */
export function firstScoringWeek(savedAt: number, weeks: { seasonWeek: number; deadline: number }[]): number {
  const next = weeks
    .filter((w) => !deadlinePassed(savedAt, w.deadline))
    .sort((a, b) => a.deadline - b.deadline)[0];
  if (!next) silent("a manager joining after the season's last deadline");
  return next.seasonWeek;
}

/** spec/03 Between the splits: a new manager can't pick a team in the break. */
export function newManagerCanJoin(phase: SplitPhase, inLoadingHour = false): boolean {
  if (phase === "lastWeek") {
    silent("a new manager signing up after a split's last deadline, before its last series finishes");
  }
  if (phase === "break") return false;
  if (inLoadingHour) silent("a new manager saving a first squad in the locked hour after a deadline");
  return true;
}

/**
 * spec/09 Joining late, spec/03 Free transfers: free transfers for the week after the first one.
 * 3 for a season's or a split's opening week, 1 for a late joiner; then 1 a week up to 3.
 */
export function freeTransfersAfterFirstWeek(first: {
  openedTheSplit: boolean;
  newManager: boolean;
}): number {
  if (first.openedTheSplit) return 3;
  if (first.newManager) return 1;
  return silent("free transfers after a manager from Split 1 first picks a Split 2 team in its Week 2 or later");
}

/** spec/08 Leagues every manager joins, spec/09: favourite team and country change until the first deadline. */
export function canChangeFavouriteTeamOrCountry(now: number, firstScoringDeadline: number): boolean {
  return !deadlinePassed(now, firstScoringDeadline);
}

/** spec/03 Between the splits: no Split 2 team at a deadline is zero that week, and so on until one is picked. */
export function pointsWithNoTeam(): number {
  return 0;
}

// ---------------------------------------------------------------------------------------------
// The table: points, and the four steps of a tie
// ---------------------------------------------------------------------------------------------

export type WeekKind = "ordinary" | "unlimited" | "remake" | "limitless";

export type ManagerWeek = {
  seasonWeek: number;
  /** What the lineup scored from the series final so far, before hits. 0 with no team. */
  points: number;
  /** Points taken for extra transfers, as a positive number. */
  hits: number;
  kind: WeekKind;
  /** Transfers confirmed for the week and not undone; Flol's own fixes left out. */
  transfers: number;
  /** What the Captain (both, under Double Captain) brought in, the multiplier included. */
  captainPoints: number;
  /** Team value for the tie, from `teamValue`; null with no team that week. */
  teamValue: number | null;
};

export type TableRow = {
  managerId: string;
  /** The order teams were made in: 1 is the first. */
  teamId: number;
  points: number;
  transfers: number;
  captainPoints: number;
  teamValue: number | null;
};

/**
 * spec/08 Tables: only regular transfers, so none from an unlimited, a Remake or a Limitless week.
 * Undone ones and same-confirm buy-backs never happened (spec/03); Flol's fixes don't count (spec/03).
 */
export function regularTransfers(week: { kind: WeekKind; transfers: number }): number {
  return week.kind === "ordinary" ? week.transfers : 0;
}

/**
 * spec/08 Tables: the multiplier included. spec/05 The Captain: taken once on the week's points,
 * rounded towards zero. Faker 10 is 15; Chovy 8 and Faker 10 under Double Captain are 36.
 * A Captain who played no game brings 0 (spec/04).
 */
export function captainPointsBroughtIn(captainsWeekPoints: number[], doubleCaptain: boolean): number {
  if (doubleCaptain) return captainsWeekPoints.reduce((sum, p) => sum + p * 2, 0);
  if (captainsWeekPoints.length > 1) throw new Error("two Captains only under Double Captain (spec/06)");
  return captainsWeekPoints.reduce((sum, p) => sum + Math.trunc((p * 3) / 2), 0) + 0;
}

/**
 * spec/08 Tables: that week's squad at that week's prices, plus the bank held then, at the deadline.
 * spec/06 Limitless: its squad counts for no tie-break, so the squad saved before it, with its bank.
 * Kept through a later correction: call it once, at the deadline.
 */
export function teamValue(at: {
  squadPrices: number[];
  bank: number;
  savedBeforeLimitless?: { squadPrices: number[]; bank: number };
}): number {
  const held = at.savedBeforeLimitless ?? at;
  return held.squadPrices.reduce((sum, p) => sum + p, 0) + held.bank;
}

/**
 * The weeks a tab counts: spec/08 Tables. A season tab all, a split tab its split's, a private
 * league from its start. A week counts from its first final series (spec/08 Overall tiers,
 * spec/11 What moves when: ranks move only as a series turns final, so a hit lands then too).
 */
export function weeksCounted(
  weeks: { seasonWeek: number; split: number; finalSeries: number }[],
  tab: "season" | { split: number },
  leagueStartWeek = 1,
): number[] {
  return weeks
    .filter((w) => w.finalSeries > 0)
    .filter((w) => w.seasonWeek >= leagueStartWeek)
    .filter((w) => tab === "season" || w.split === tab.split)
    .map((w) => w.seasonWeek)
    .sort((a, b) => a - b);
}

/** spec/08 Tables: total points over the tab's weeks, after hits (FPL's total), with each tie step over the same weeks. */
export function tableRow(
  manager: { managerId: string; teamId: number; weeks: ManagerWeek[] },
  counted: number[],
): TableRow {
  const own = manager.weeks.filter((w) => counted.includes(w.seasonWeek));
  const last = Math.max(...counted);
  const sum = (of: (w: ManagerWeek) => number) => own.reduce((total, w) => total + of(w), 0);
  return {
    managerId: manager.managerId,
    teamId: manager.teamId,
    points: sum((w) => w.points - w.hits),
    transfers: sum(regularTransfers),
    captainPoints: sum((w) => w.captainPoints),
    teamValue: own.find((w) => w.seasonWeek === last)?.teamValue ?? null,
  };
}

/**
 * spec/08 Tables: most points; fewer regular transfers; most Captain points; lowest team value;
 * lowest team id. Below 0 when `a` ranks higher. The same in every league.
 */
export function compareRows(a: TableRow, b: TableRow): number {
  if (a.points !== b.points) return b.points - a.points;
  if (a.transfers !== b.transfers) return a.transfers - b.transfers;
  if (a.captainPoints !== b.captainPoints) return b.captainPoints - a.captainPoints;
  if (a.teamValue !== b.teamValue) {
    if (a.teamValue === null || b.teamValue === null) {
      silent("the team value, in a tie, of a manager with no team in the last week counted");
    }
    return a.teamValue - b.teamValue;
  }
  return a.teamId - b.teamId;
}

/** spec/08 Tables: no two managers share a rank. First in the list is 1st. */
export function rankTable<T extends TableRow>(rows: T[]): (T & { rank: number })[] {
  return [...rows].sort(compareRows).map((row, i) => ({ ...row, rank: i + 1 }));
}

/**
 * Whether a manager is on a tab's table yet.
 * spec/08 Overall tiers: tables show from week 1's first final series; a late joiner from their own
 * first week's first final series.
 */
export function isOnTable(firstWeek: number, counted: number[], tabIsOver = false): boolean {
  if (counted.length === 0) return false;
  const last = Math.max(...counted);
  if (firstWeek > last && tabIsOver) {
    silent("whether an ended split's table lists a manager who joined after that split");
  }
  return firstWeek <= last;
}

// ---------------------------------------------------------------------------------------------
// Rank arrows
// ---------------------------------------------------------------------------------------------

export type Move = { direction: "up" | "down" | "level"; places: number };

/**
 * spec/08 The Leagues page, spec/12 Points, spec/14 Lines ("the gameweek's move in overall rank"),
 * and FPL's arrow: the rank now against the rank locked when the week before the last counted week
 * turned final (spec/10: ranks lock then), on the same tab. Null when there is none: the tab's first
 * week, or a manager's own first. A smaller number is a move up.
 */
export function rankMove(rankNow: number, lockedLastWeek: number | null, lastWeekIsFinal = true): Move | null {
  if (!lastWeekIsFinal) silent("a rank's move while the week before is still open");
  if (lockedLastWeek === null) return null;
  const places = lockedLastWeek - rankNow;
  return { direction: places > 0 ? "up" : places < 0 ? "down" : "level", places: Math.abs(places) };
}

/** spec/08 The Leagues page's list: `▲` up, `▼` down, nothing when level or with nothing to compare. */
export function arrow(move: Move | null): "▲" | "▼" | "" {
  if (move === null || move.direction === "level") return "";
  return move.direction === "up" ? "▲" : "▼";
}

/** spec/11 What moves when: ranks move once per series, as it turns final; prices only at a deadline. */
export function ranksMoveOn(event: "liveReading" | "seriesEnded" | "seriesFinal" | "deadline"): boolean {
  return event === "seriesFinal";
}

// ---------------------------------------------------------------------------------------------
// Overall tiers
// ---------------------------------------------------------------------------------------------

export type TierName =
  | "Challenger"
  | "Grandmaster"
  | "Master"
  | "Diamond"
  | "Emerald"
  | "Platinum"
  | "Gold"
  | "Silver"
  | "Bronze"
  | "Iron";

export type Division = "I" | "II" | "III" | "IV";

export type TierStep = {
  tier: TierName;
  division: Division | null;
  /** Top % of Overall. */
  topPercent: number;
  /** However few play, ranks up to this are at least this tier. */
  atLeast?: number;
};

const divided = (tier: TierName, percents: [number, number, number, number]): TierStep[] =>
  (["I", "II", "III", "IV"] as Division[]).map((division, i) => ({ tier, division, topPercent: percents[i] }));

/** spec/08 Overall tiers: the starting cut-offs, highest first, and 28 Dec 2026's floor for the first five. */
export const TIER_STEPS: TierStep[] = [
  { tier: "Challenger", division: null, topPercent: 0.02, atLeast: 1 },
  { tier: "Grandmaster", division: null, topPercent: 0.06, atLeast: 3 },
  { tier: "Master", division: null, topPercent: 0.7, atLeast: 5 },
  ...divided("Diamond", [1.5, 2.4, 3.3, 4.4]),
  ...divided("Emerald", [6.9, 9.6, 13, 16]),
  ...divided("Platinum", [20, 24, 29, 34]),
  ...divided("Gold", [39, 45, 51, 58]),
  ...divided("Silver", [62, 68, 73, 80]),
  ...divided("Bronze", [83, 87, 91, 96]),
  ...divided("Iron", [97, 98, 99, 100]),
];

/**
 * How a cut-off falling between two ranks is read. The spec doesn't say.
 * "within": rank / managers is within the cut-off. "nearest": the cut-off is rounded to a whole
 * rank. spec/08's 6th of 50 is Emerald III under both. Its aside that 1st of 50 used to top out at
 * Diamond I fits only "nearest" (1 of 50 is 2%, Diamond II, under "within"); an aside, not a rule.
 */
export type CutOffReading = "within" | "nearest";

export function tierStepByReading(
  rank: number,
  managers: number,
  reading: CutOffReading,
  steps: TierStep[] = TIER_STEPS,
): number {
  if (!Number.isInteger(rank) || rank < 1 || rank > managers) throw new Error("rank must be 1 to managers");
  return steps.findIndex((s) => {
    if (s.atLeast !== undefined && rank <= s.atLeast) return true;
    const hundredths = Math.round(s.topPercent * 100); // whole numbers, so 0.7% of 1,000 is exactly 7
    return reading === "within"
      ? rank * 10_000 <= hundredths * managers
      : (2 * rank - 1) * 10_000 <= 2 * hundredths * managers;
  });
}

/**
 * spec/08 Overall tiers: the tier from the rank on the whole season Overall table, never a split's,
 * Legend's or Rise's. Returns the place in `steps`, 0 the highest. No protection: this rank alone.
 */
export function tierStep(rank: number, managers: number, steps: TierStep[] = TIER_STEPS): number {
  const within = tierStepByReading(rank, managers, "within", steps);
  const nearest = tierStepByReading(rank, managers, "nearest", steps);
  if (within !== nearest) silent("the tier of the one manager a cut-off falls part-way through");
  return within;
}

/** spec/08 Overall tiers: `Emerald I`, `Master`, `Challenger`. */
export function tierName(step: TierStep): string {
  return step.division === null ? step.tier : `${step.tier} ${step.division}`;
}

/**
 * spec/08 Overall tiers: Unranked until week 1 is final; a late joiner until their own first week is.
 * Ranks on league tables don't wait for this.
 */
export function isUnranked(firstWeekState: WeekState): boolean {
  return firstWeekState !== "final";
}

/**
 * spec/08 Overall tiers: the tier as it stands by a manager's name. Unranked shows no rank.
 * The rank and its move stand with every tier on Home and the profile; Challenger has no division.
 */
export function overallTier(
  rank: number,
  managers: number,
  firstWeekState: WeekState,
  steps: TierStep[] = TIER_STEPS,
): { tier: string; rank: number | null } {
  if (isUnranked(firstWeekState)) return { tier: "Unranked", rank: null };
  return { tier: tierName(steps[tierStep(rank, managers, steps)]), rank };
}

/** spec/08 Overall tiers: only Overall, and only its season table, has tiers. */
export function tableHasTiers(league: LeagueKind, tab: "season" | "split"): boolean {
  return league === "overall" && tab === "season";
}

/**
 * spec/08 Overall tiers, Points: points to promote and points clear of demotion.
 * `seasonPoints` is Overall's season points in rank order, 1st first.
 * To promote: up to the manager at the next tier's cut-off, its last. Clear: down to the first
 * manager of the tier below, as `≈5 pts clear of Emerald II` reads, and as the chase tag's lead is
 * over 2nd. Challenger has nothing above, Iron IV nothing below.
 */
export function tierGaps(
  rank: number,
  seasonPoints: number[],
  steps: TierStep[] = TIER_STEPS,
): { toPromote: { points: number; tier: string } | null; clearOf: { points: number; tier: string } | null } {
  const managers = seasonPoints.length;
  const own = tierStep(rank, managers, steps);
  const mine = seasonPoints[rank - 1];

  let toPromote: { points: number; tier: string } | null = null;
  if (own > 0) {
    let above = rank - 1;
    while (above >= 1 && tierStep(above, managers, steps) === own) above--;
    if (above < 1 || tierStep(above, managers, steps) !== own - 1) {
      silent("points to promote when nobody holds the next tier up");
    }
    toPromote = { points: seasonPoints[above - 1] - mine, tier: tierName(steps[own - 1]) };
  }

  let clearOf: { points: number; tier: string } | null = null;
  if (own < steps.length - 1) {
    let below = rank + 1;
    while (below <= managers && tierStep(below, managers, steps) === own) below++;
    if (below > managers || tierStep(below, managers, steps) !== own + 1) {
      silent("points clear of demotion when nobody holds the next tier down");
    }
    clearOf = { points: mine - seasonPoints[below - 1], tier: tierName(steps[own + 1]) };
  }
  return { toPromote, clearOf };
}

// ---------------------------------------------------------------------------------------------
// Legend and Rise
// ---------------------------------------------------------------------------------------------

/** spec/08 Legend and Rise: the top half, the middle manager included: 10,001 gives 5,001. */
export function legendSize(managersOnSplit1Table: number): number {
  return Math.ceil(managersOnSplit1Table / 2);
}

/**
 * spec/08 Legend and Rise: set once, at the start of Split 2, by the rank on Split 1's Overall table.
 * Null rank: not on it, so joined for Split 2, so Rise. spec/16: the LEC has neither.
 */
export function overallGroup(
  region: Region,
  split1Rank: number | null,
  managersOnSplit1Table: number,
): "Legend" | "Rise" | null {
  if (!DATA.regions[region].overallSplits) return null;
  if (split1Rank === null) return "Rise";
  return split1Rank <= legendSize(managersOnSplit1Table) ? "Legend" : "Rise";
}

export type GroupRow = { season: TableRow; split2: TableRow };

/**
 * spec/08 Legend and Rise: ranked by season points, Split 1 included, a Split 2 column beside.
 * The tie steps count "over the tab's weeks, as points do: a Split 2 tab counts Split 2's", but this
 * Split 2 tab's points are the season's. Where the two readings order a tie differently, silent.
 */
export function rankGroup(rows: GroupRow[]): {
  managerId: string;
  rank: number;
  total: number;
  split2Points: number;
}[] {
  const compare = (a: GroupRow, b: GroupRow): number => {
    if (a.season.points !== b.season.points) return b.season.points - a.season.points;
    const overSeason = compareRows(a.season, b.season);
    const overSplit2 = compareRows({ ...a.split2, points: 0 }, { ...b.split2, points: 0 });
    if (Math.sign(overSeason) !== Math.sign(overSplit2)) {
      silent("whether a tie in Legend or Rise counts the season's transfers and Captain points or Split 2's");
    }
    return overSeason;
  };
  return [...rows].sort(compare).map((r, i) => ({
    managerId: r.season.managerId,
    rank: i + 1,
    total: r.season.points,
    split2Points: r.split2.points,
  }));
}

/**
 * spec/08 The Leagues page (24 Dec 2026): from the season's second split, once that split's first
 * series is final, the rank in the whole split's table stands beside Overall's, with its own move.
 */
export function splitRankShows(splitOrderInSeason: number, finalSeriesInSplit: number): boolean {
  return splitOrderInSeason >= 2 && finalSeriesInSplit > 0;
}

// ---------------------------------------------------------------------------------------------
// Leagues: the three every manager joins, and private ones
// ---------------------------------------------------------------------------------------------

export type LeagueKind = "overall" | "country" | "team" | "private";

/** spec/08 Leagues every manager joins, spec/16: per region; the country is the account's. */
export function leaguesJoinedAtSignUp(
  region: Region,
  country: string,
  favouriteTeam: string,
): { region: Region; kind: LeagueKind; of: string }[] {
  return [
    { region, kind: "overall", of: "Overall" },
    { region, kind: "country", of: country },
    { region, kind: "team", of: favouriteTeam },
  ];
}

/**
 * spec/08 Private leagues: the start is this gameweek or a later one, this one first. This gameweek
 * is the next one open for transfers: the next deadline's, so after week 4's deadline, week 5.
 */
export function leagueStartChoices(now: number, weeks: { seasonWeek: number; deadline: number }[]): number[] {
  const ahead = weeks
    .filter((w) => !deadlinePassed(now, w.deadline))
    .sort((a, b) => a.deadline - b.deadline)
    .map((w) => w.seasonWeek);
  if (ahead.length === 0) silent("a private league made after the season's last deadline");
  return ahead;
}

/**
 * spec/08 Private leagues: at most 30 letters. `name` is already cleaned (spec/09 Signing up), and
 * a blank one is empty. Two leagues may share a name.
 */
export function leagueNameAllowed(name: string, max = DATA.leagueNameMax): boolean {
  if (name.trim() === "") return false;
  const seen = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(name)].length;
  const fits = seen <= max;
  if (fits !== name.length <= max) {
    silent("whether an emoji in a league's name is one of its 30 letters (settled for team names only)");
  }
  return fits;
}

/** spec/08 Private leagues: 25 each, per region (spec/16). At the cap Create and Join stay off. */
export function atPrivateLeagueCap(privateLeaguesInRegion: number, cap = DATA.privateLeagueCap): boolean {
  return privateLeaguesInRegion >= cap;
}

/**
 * spec/08 Private leagues: after 10 wrong codes in an hour, Join pauses until the hour is up.
 * Any hour, not a clock hour. Returns when Join is back, or null when it isn't paused.
 */
export function joinPausedUntil(
  now: number,
  wrongCodeTimes: number[],
  count = DATA.wrongCodes,
  hours = DATA.wrongCodeHours,
): number | null {
  const recent = wrongCodeTimes
    .filter((t) => t <= now && now - t < hours * HOUR)
    .sort((a, b) => a - b);
  if (recent.length < count) return null;
  return recent[recent.length - count] + hours * HOUR;
}

export type PrivateLeague = {
  code: string;
  region: Region;
  makerId: string;
  /** In the order they joined, the maker included. */
  members: { managerId: string; joinedAt: number }[];
  removed: string[];
};

export type JoinResult =
  | { kind: "off"; why: "cap" | "paused" }
  | { kind: "noLeague" }
  | { kind: "otherRegion"; region: Region }
  | { kind: "openTable" }
  | { kind: "joined" };

/** spec/08 Private leagues, spec/16 Leagues in the LEC. No size cap. A removed manager reads as no league. */
export function joinByCode(
  manager: { id: string; region: Region; privateLeagues: number; pausedUntil: number | null },
  code: string,
  leagues: PrivateLeague[],
): JoinResult {
  if (atPrivateLeagueCap(manager.privateLeagues)) return { kind: "off", why: "cap" };
  if (manager.pausedUntil !== null) return { kind: "off", why: "paused" };
  const league = leagues.find((l) => l.code === code);
  if (!league) return { kind: "noLeague" };
  if (league.region !== manager.region) return { kind: "otherRegion", region: league.region };
  if (league.members.some((m) => m.managerId === manager.id)) return { kind: "openTable" };
  if (league.removed.includes(manager.id)) return { kind: "noLeague" };
  return { kind: "joined" };
}

/** spec/08 Private leagues: which tries count towards the 10. */
export function countsAsWrongCode(result: JoinResult, wasRemoved = false): boolean {
  if (result.kind === "otherRegion") silent("whether another region's code counts as a wrong code");
  if (result.kind === "noLeague" && wasRemoved) {
    silent("whether a removed manager's try at the league's real code counts as a wrong code");
  }
  return result.kind === "noLeague";
}

/** spec/08 Private leagues: the maker renames, removes and deletes, and can't leave; any other member can leave. */
export function mayDo(
  who: "maker" | "member" | "outsider",
  action: "read" | "rename" | "remove" | "delete" | "leave",
  target?: "self" | "other",
): boolean {
  if (action === "read") return true; // anyone with the address, member or not
  if (action === "leave") return who === "member";
  if (action === "remove" && who === "maker" && target === "self") {
    silent("the maker removing themself from their own league");
  }
  return who === "maker";
}

/**
 * spec/12 Settings: a private league whose maker deletes their team or account passes to the member
 * who joined earliest; with no other member it is deleted (null).
 */
export function nextMaker(league: PrivateLeague): string | null {
  const others = league.members.filter((m) => m.managerId !== league.makerId);
  if (others.length === 0) return null;
  const first = Math.min(...others.map((m) => m.joinedAt));
  const earliest = others.filter((m) => m.joinedAt === first);
  if (earliest.length > 1) silent("who takes over a league when two members joined at the same moment");
  return earliest[0].managerId;
}

// ---------------------------------------------------------------------------------------------
// The Leagues page
// ---------------------------------------------------------------------------------------------

export type ChaseTag = { kind: "toAbove"; points: number; rankAbove: number } | { kind: "clear"; points: number };

/**
 * spec/08 The Leagues page: points to the rank above, a lead over 2nd when 1st, nothing when level.
 * Overall's table has none, Legend and Rise being Overall split in two.
 */
export function chaseTag(league: LeagueKind, rank: number, pointsInRankOrder: number[]): ChaseTag | null {
  if (league === "overall") return null;
  const mine = pointsInRankOrder[rank - 1];
  if (rank === 1) {
    if (pointsInRankOrder.length < 2) silent("the chase tag of a manager alone in a league");
    const lead = mine - pointsInRankOrder[1];
    return lead === 0 ? null : { kind: "clear", points: lead };
  }
  const gap = pointsInRankOrder[rank - 2] - mine;
  return gap === 0 ? null : { kind: "toAbove", points: gap, rankAbove: rank - 1 };
}

/** spec/08 The Leagues page: 50 rows a page; Find me opens the page holding the manager's row. */
export function pageHolding(rank: number, pageSize = DATA.pageSize): number {
  return Math.ceil(rank / pageSize);
}

/**
 * spec/08 The Leagues page: page 1's ranks. Past one page, with the manager not among the top rows:
 * the top rows, a gap, then the rows round theirs. 86 managers, 14th: 1 to 5, gap, 12 to 16.
 */
export function firstPage(
  managers: number,
  ownRank: number | null,
  pageSize = DATA.pageSize,
  top = DATA.pageTop,
  around = DATA.pageAround,
): { ranks: number[]; gapAfter: number | null } {
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  if (managers <= pageSize || ownRank === null || ownRank <= top) {
    return { ranks: upTo(Math.min(managers, pageSize)), gapAfter: null };
  }
  const from = Math.max(top + 1, ownRank - around);
  const to = Math.min(managers, ownRank + around);
  const near = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return { ranks: [...upTo(top), ...near], gapAfter: from > top + 1 ? top : null };
}

/** spec/08 The Leagues page: the Captain and Week columns show once that week's deadline has passed. */
export function captainColumnShows(now: number, weekDeadline: number): boolean {
  return deadlinePassed(now, weekDeadline);
}

/** spec/08 The Leagues page: the line under a league's name. A private league adds the week it counts from. */
export function leagueSubtitle(at: {
  region: Region;
  year: number;
  split?: string;
  privateFrom?: string;
}): string {
  if (at.split !== undefined && at.privateFrom !== undefined) {
    silent("a private league's line under its name on a split tab");
  }
  const season = `${at.region} ${at.year}`;
  if (at.split !== undefined) return `${season} · ${at.split}`;
  return at.privateFrom !== undefined ? `${season} · from ${at.privateFrom}` : season;
}

// ---------------------------------------------------------------------------------------------
// Captains and buffs by tier
// ---------------------------------------------------------------------------------------------

export const TIERS_LOW_TO_HIGH: TierName[] = [
  "Iron",
  "Bronze",
  "Silver",
  "Gold",
  "Platinum",
  "Emerald",
  "Diamond",
  "Master",
  "Grandmaster",
  "Challenger",
];

/** spec/08 The Leagues page: the week shown, null for `No captains yet`: week 1 has none. */
export function captainsByTierWeek(now: number, weeks: { seasonWeek: number; deadline: number }[]): number | null {
  const passed = weeks.filter((w) => deadlinePassed(now, w.deadline)).map((w) => w.seasonWeek);
  const last = passed.length === 0 ? 0 : Math.max(...passed);
  return last >= 2 ? last : null;
}

/**
 * spec/08 The Leagues page: per tier, not division, by the tier held at that week's deadline; an
 * Unranked manager (null) is in none. Both shares are of every manager in the tier. Double Captain's
 * two count once each. Captains level: dearest, then name. Buffs level: name. Null is a dash.
 */
export function captainsByTier(
  managers: { tierAtDeadline: TierName | null; captains: string[]; buff: string | null }[],
  priceOf: (player: string) => number,
): {
  tier: TierName;
  captain: { name: string; share: number } | null;
  buff: { name: string; share: number } | null;
}[] {
  // By name as a reader sorts it, capitals aside: "the first by name" (spec/08), so deokdam is before Kiin.
  const byName = (a: string, b: string) => a.localeCompare(b, "en");
  return TIERS_LOW_TO_HIGH.map((tier) => {
    const held = managers.filter((m) => m.tierAtDeadline === tier);
    const count = (names: string[]) => {
      const counts = new Map<string, number>();
      for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
      return [...counts];
    };
    const captain = count(held.flatMap((m) => m.captains)).sort(
      (a, b) => b[1] - a[1] || priceOf(b[0]) - priceOf(a[0]) || byName(a[0], b[0]),
    )[0];
    const buff = count(held.flatMap((m) => (m.buff === null ? [] : [m.buff]))).sort(
      (a, b) => b[1] - a[1] || byName(a[0], b[0]),
    )[0];
    return {
      tier,
      captain: captain ? { name: captain[0], share: captain[1] / held.length } : null,
      buff: buff ? { name: buff[0], share: buff[1] / held.length } : null,
    };
  });
}

/** spec/08 The Leagues page: in whole per cent; which way a part rounds isn't said. */
export function wholePerCent(part: number, whole: number): number {
  const down = Math.floor((part * 100) / whole);
  const nearest = Math.round((part * 100) / whole);
  if (down !== nearest) silent("which way a tier's share rounds to whole per cent");
  return down;
}

// ---------------------------------------------------------------------------------------------
// The week's Average, and what is kept when a season ends
// ---------------------------------------------------------------------------------------------

/**
 * spec/12 Points: over every team that scores that week, after hits, rounded down; a manager whose
 * first week is later is left out; one whose players all sat out is 0. Null (a dash) before anyone
 * has scored.
 */
export function weekAverage(
  seasonWeek: number,
  managers: { firstWeek: number; points: number; hits: number; hasTeam: boolean }[],
  anyoneHasScored: boolean,
): number | null {
  if (!anyoneHasScored) return null;
  const scoring = managers.filter((m) => m.firstWeek <= seasonWeek);
  if (scoring.some((m) => !m.hasTeam)) {
    silent("whether a manager with no Split 2 team yet counts as 0 in the week's Average");
  }
  if (scoring.length === 0) return null;
  const mean = scoring.reduce((sum, m) => sum + m.points - m.hits, 0) / scoring.length;
  if (mean < 0 && !Number.isInteger(mean)) silent("which way a week's Average below zero rounds");
  return Math.floor(mean);
}

/** spec/08 Overall tiers: a season has ended once its last week is final, when ranks lock (spec/10). */
export function seasonEnded(weekStates: WeekState[]): boolean {
  return weekStates.length > 0 && weekStates.every((s) => s === "final");
}

export type PastSeason = { season: string; tier: string; rank: number };

/** spec/08 Overall tiers: the final tier and rank kept, from the whole season Overall table. */
export function pastSeasonRow(
  region: Region,
  year: number,
  finalRank: number,
  managers: number,
  steps: TierStep[] = TIER_STEPS,
): PastSeason {
  return {
    season: `${region} ${year}`,
    tier: tierName(steps[tierStep(finalRank, managers, steps)]),
    rank: finalRank,
  };
}

/** spec/08 Overall tiers: one row a season, no split rows; hidden (null) until a season has ended. */
export function pastSeasonsTable(ended: PastSeason[]): PastSeason[] | null {
  if (ended.length === 0) return null;
  if (new Set(ended.map((s) => s.season)).size !== ended.length) {
    throw new Error("one row a season (spec/08 Overall tiers)");
  }
  return ended;
}

/**
 * spec/10 The road to launch: January's teams, leagues and ranks are wiped before launch, so the LCK
 * Cup and the LEC's Winter never reach the launch season's tables.
 */
export function splitCountsInLaunchSeason(split: { closedTest: boolean }): boolean {
  return !split.closedTest;
}
