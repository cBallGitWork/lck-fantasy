// Ranks, tiers, private leagues, late joiners and gameweeks held to a second version written from the spec alone
// (spec/03, 08, 09, 10, 11, 12, 16): random tables, schedules and clocks through both, with a fixed seed, and a few
// leagues through the real kept tables and the Leagues page's own calls.
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import * as ref from "/private/tmp/claude-501/s/430005243856/scratchpad/r4/ref/flol-ranks-and-weeks";

vi.mock("../world/teams", async (real) => (await import("../world/teams.fixture")).withMadeUpLec(await real()));
import lecSchedule from "../../data/lec/schedule-2027.json";
import lckSchedule from "../../data/lck/2026/schedule-2026.json";
import { oneOf, seeded } from "../../shared/seeded";
import { MS_PER_DAY, MS_PER_HOUR, MS_PER_MINUTE } from "../../shared/time";
import { weekName, weekOfSeason } from "../../shared/weekNames";
import { zoneDate, zoneYear, type Weekday } from "../../shared/zone";
import { firstDeadlines, nextDeadlines } from "../../src/screens/home/deadlines";
import { api, internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { openGameweek } from "../gameweeks/gameweek";
import { listedInWeek } from "../gameweeks/listedSeries";
import { earlierFirsts, movedDeadlines } from "../gameweeks/movedDeadline";
import { weekAverages } from "../gameweeks/weekAverage";
import { canChangeFavouriteTeam, mayAct, startGameweekChoices } from "../leagues/membership";
import { keepGroups } from "../leagues/overallGroups";
import { as, entryOf, finalUpTo, make, onPage, passDeadlines, tableOf, world } from "../leagues/store.setup";
import { chaseTag, firstPageRanks, legendAndRise, type TableRow } from "../leagues/tables";
import { tabKey, tabTable, type Tab, type TabMember } from "../leagues/tabs";
import { finalTiers, hasTier, overallTier, tierGaps, type Tier } from "../leagues/tiers";
import { tierPicks, type DeadlinePicks } from "../leagues/tierPicks";
import schema from "../schema";
import { modules } from "../test.setup";
import { heirOf } from "../settings/deleting";
import { retryAt } from "../signIn/writeLimits";
import { transferWeek } from "../squads/storedWeek";
import { transfersOpen } from "../squads/transfers";
import type { Doc } from "../_generated/dataModel";
import { LCK_2027, LEC_2027 } from "../world/season";
import { LCK, TWO_SPLITS } from "../world/season.fixture";
import { isFinalSeries } from "../world/series";
import { LCK_2026_SIM } from "../world/simSeason";

// The schedules are laid out afresh for every case, past the usual 5 seconds a test.
vi.setConfig({ testTimeout: 30_000 });

const SEED = 20261229;
const CASES = 20_000;

/** A comparison's cases: each seeded on its own, so one can be run again alone. */
const dice = (group: number, i: number) => {
  const random = seeded(SEED + group * 1_000_003 + i);
  const upTo = (n: number) => Math.floor(random() * (n + 1));
  return { random, upTo, between: (a: number, b: number) => a + upTo(b - a), chance: (p: number) => random() < p, pick: <T>(list: readonly T[]) => oneOf(list, random) };
};
type Dice = ReturnType<typeof dice>;

const SILENT = "silent" as const;
/** The second version's answer, or that the spec doesn't settle it. */
function orSilent<T>(run: () => T): T | typeof SILENT {
  try {
    return run();
  } catch (e) {
    if (e instanceof Error && e.message.startsWith("silent: ")) return SILENT;
    throw e;
  }
}

/** Runs both and keeps the smallest failing case, with how many were held to it and how many the spec left open. */
class Compared {
  private diffs: { size: number; text: string }[] = [];
  held = 0;
  silent = 0;
  constructor(private name: string) {}
  same(code: unknown, spec: unknown, size: number, input: () => unknown) {
    if (spec === SILENT) return void this.silent++;
    this.held++;
    const [a, b] = [JSON.stringify(code), JSON.stringify(spec)];
    if (a !== b) this.diffs.push({ size, text: `code ${a}\nspec ${b}\ncase ${JSON.stringify(input())}` });
  }
  end() {
    const worst = [...this.diffs].sort((a, b) => a.size - b.size).slice(0, 3).map((one) => one.text);
    console.log(`${this.name}: ${this.held} held, ${this.silent} the spec leaves open, ${this.diffs.length} differ${worst.length ? `\n${worst.join("\n--\n")}` : ""}`);
    expect(this.held).toBeGreaterThan(0);
    expect(worst).toEqual([]);
  }
}

const TIERS = LCK_2027.settings.tierCutoffs;
const ROMAN = ["", " I", " II", " III", " IV"];
const tierText = (tier: Tier) => (tier.tier === "unranked" ? "Unranked" : `${tier.tier[0]!.toUpperCase()}${tier.tier.slice(1)}${ROMAN[tier.division ?? 0]}`);

// ---- Tables -------------------------------------------------------------------------------------

interface Season {
  weeks: { number: number; split: number; pointsIn?: boolean }[];
  members: (TabMember & { ref: Parameters<typeof ref.tableRow>[0]; firstWeek: number })[];
}

/** A season of up to three splits played up to a random week, and managers level on purpose: few points, transfers,
 *  Captains and team values to go round, some joined late. */
function randomSeason(d: Dice): Season {
  const splits = d.between(1, 3);
  const weeks = Array.from({ length: splits }, (_, s) => Array.from({ length: d.between(1, 5) }, () => s + 1)).flat().map((split, i) => ({ number: i + 1, split }));
  const played = d.upTo(weeks.length);
  const teamIds = Array.from({ length: d.between(1, 9) }, (_, i) => i + 1).sort(() => d.random() - 0.5);
  const few = d.chance(0.6);
  const members = teamIds.map((teamId) => {
    const firstWeek = d.chance(0.6) ? 1 : d.between(1, weeks.length);
    const own = weeks.filter(({ number }) => number <= played).map(({ number }) => {
      if (number < firstWeek) return { gameweek: number, points: 0, hits: 0, transfers: 0, captainPoints: 0, teamValue: 0 };
      return {
        gameweek: number,
        points: few ? d.pick([0, 0, 10]) : d.between(-5, 90),
        hits: few ? 0 : d.pick([0, 0, 0, 4, 8]),
        transfers: d.upTo(few ? 1 : 4),
        captainPoints: d.pick(few ? [0, 15] : [-3, 0, 15, 27, 36]),
        teamValue: d.pick(few ? [100, 101] : [98, 99, 100, 101, 104]) * 1_000_000,
      };
    });
    return {
      entryId: `m${teamId}`,
      madeAt: 1_000 + teamId,
      firstGameweek: firstWeek,
      firstWeek,
      gameweeks: own.map(({ hits, points, ...week }) => ({ ...week, points: points - hits })),
      ref: { managerId: `m${teamId}`, teamId, weeks: own.map(({ gameweek, ...week }) => ({ ...week, seasonWeek: gameweek, kind: "ordinary" as const })) },
    };
  });
  return { weeks: weeks.map((week) => ({ ...week, ...(week.number <= played && { pointsIn: true }) })), members };
}

/** A tab's table as the spec has it, with each row's move: the last week counted against the table a week before. */
function specTable({ weeks, members }: Season, tab: "season" | { split: number }, start: number) {
  const counted = ref.weeksCounted(weeks.map((week) => ({ seasonWeek: week.number, split: week.split, finalSeries: week.pointsIn ? 1 : 0 })), tab, start);
  const rank = (over: number[]) => ref.rankTable(members.filter((one) => ref.isOnTable(one.firstWeek, over)).map((one) => ref.tableRow(one.ref, over)));
  const before = new Map(rank(counted.slice(0, -1)).map((row) => [row.managerId, row.rank]));
  const last = counted.at(-1);
  return rank(counted).map((row) => {
    const move = ref.rankMove(row.rank, before.get(row.managerId) ?? null);
    const week = members.find((one) => one.entryId === row.managerId)!.ref.weeks.find((one) => one.seasonWeek === last)!;
    return { entryId: row.managerId, rank: row.rank, move: move && (move.direction === "down" ? -move.places : move.places), week: week.points - week.hits, total: row.points };
  });
}

describe("tables", () => {
  test("ranks, ties, late joiners, a private league's start and the arrows, on every tab", () => {
    const seen = new Compared("tables");
    for (let i = 0; i < CASES; i++) {
      const d = dice(1, i);
      const season = randomSeason(d);
      const split = d.chance(0.5) ? d.between(1, season.weeks.at(-1)!.split) : undefined;
      const start = d.chance(0.5) ? 0 : d.between(1, season.weeks.length);
      const tab: Tab = { key: tabKey(split, undefined), ...(split !== undefined && { split }) };
      const code = tabTable(season.members, season.weeks, tab, start, new Set());
      seen.same(code.rows, orSilent(() => specTable(season, split === undefined ? "season" : { split }, start)), season.members.length * 100 + season.weeks.length, () => ({ season, split, start }));
    }
    seen.end();
  });

  test("Legend and Rise: who goes in each, and each group's table", () => {
    const [groups, tables] = [new Compared("who is in Legend"), new Compared("Legend's and Rise's tables")];
    for (let i = 0; i < CASES; i++) {
      const d = dice(2, i);
      const season = randomSeason(d);
      if (season.weeks.at(-1)!.split < 2 || !season.weeks.some((week) => week.split === 2 && week.pointsIn)) continue;
      const lastOfOne = season.weeks.filter((week) => week.split === 1).at(-1)!.number;
      const split1 = tabTable(season.members, season.weeks, { key: "split-1", split: 1 }, 0, new Set()).rows;
      const spec1 = specTable({ ...season, weeks: season.weeks.filter((week) => week.number <= lastOfOne) }, { split: 1 }, 1);
      const legend = legendAndRise(split1.map((row) => ({ ...row, gameweekPoints: 0, transfers: 0 })), season.members.map((one) => one.entryId)).legend;
      const specGroup = (id: string) => ref.overallGroup("LCK", spec1.find((row) => row.entryId === id)?.rank ?? null, spec1.length);
      groups.same(season.members.map((one) => legend.includes(one.entryId)), season.members.map((one) => specGroup(one.entryId) === "Legend"), season.members.length, () => season);
      const group = d.pick(["legend", "rise"] as const);
      const code = tabTable(season.members, season.weeks.filter((week) => week.split <= 2), { key: group, split: 2, group }, 0, new Set(legend)).rows;
      const spec = orSilent(() => {
        const counted = season.weeks.filter((week) => week.pointsIn && week.split <= 2).map((week) => week.number);
        const inSplit = season.weeks.filter((week) => week.pointsIn && week.split === 2).map((week) => week.number);
        const inGroup = season.members.filter((one) => ref.isOnTable(one.firstWeek, counted) && specGroup(one.entryId)!.toLowerCase() === group);
        return ref.rankGroup(inGroup.map((one) => ({ season: ref.tableRow(one.ref, counted), split2: ref.tableRow(one.ref, inSplit) }))).map((row) => [row.managerId, row.rank, row.total, row.split2Points]);
      });
      tables.same(code.map((row) => [row.entryId, row.rank, row.total, row.split]), spec, season.members.length * 100 + season.weeks.length, () => ({ season, group }));
    }
    groups.end();
    tables.end();
  });

  test("the chase tag, and a long table's first page round your own row", () => {
    const [chase, pages] = [new Compared("chase tag"), new Compared("first page")];
    for (let i = 0; i < CASES; i++) {
      const d = dice(3, i);
      const points = Array.from({ length: d.between(1, 8) }, () => d.pick([0, 0, 5, 40, 41, d.upTo(300)])).sort((a, b) => b - a);
      const rank = d.between(1, points.length);
      const code = chaseTag(points.map((total, at) => ({ entryId: `m${at + 1}`, rank: at + 1, total })), `m${rank}`);
      const spec = orSilent(() => ref.chaseTag("private", rank, points));
      const asCode = spec === SILENT || spec === null ? spec : spec.kind === "clear" ? spec : { kind: "chasing", points: spec.points, rank: spec.rankAbove };
      chase.same(code, asCode, points.length, () => ({ points, rank }));

      const size = d.pick([d.between(1, 60), 49, 50, 51, 86, d.between(51, 20_000)]);
      const mine = d.chance(0.1) ? 0 : d.pick([d.between(1, size), Math.min(size, d.between(1, 10)), size, Math.max(1, size - 1)]);
      const runs = firstPageRanks(size, mine, LCK_2027.settings.leagueTablePage!);
      const page = ref.firstPage(size, mine === 0 ? null : mine);
      pages.same(
        [runs.flatMap(({ first, last }) => Array.from({ length: last - first + 1 }, (_, n) => first + n)), runs.length > 1 ? runs[0]!.last : null],
        [page.ranks, page.gapAfter], size, () => ({ size, mine }));
    }
    chase.end();
    pages.end();
  });
});

describe("Overall tiers", () => {
  test("every rank of every field to 400, and round each line of fields to 20,000", () => {
    const seen = new Compared("tiers");
    let partWay = 0;
    const hold = (rank: number, managers: number) => {
      const within = ref.tierStepByReading(rank, managers, "within");
      if (within !== ref.tierStepByReading(rank, managers, "nearest")) partWay++;
      seen.same(tierText(overallTier(rank, managers, TIERS)), ref.tierName(ref.TIER_STEPS[within]!), managers, () => ({ rank, managers }));
    };
    for (let managers = 1; managers <= 400; managers++) for (let rank = 1; rank <= managers; rank++) hold(rank, managers);
    for (let i = 0; i < 300; i++) {
      const d = dice(4, i);
      const managers = d.pick([1_000, 5_000, 10_000, 20_000, d.between(401, 20_000)]);
      for (const { topPercent } of TIERS) for (const by of [-1, 0, 1, 2]) {
        const rank = Math.floor((topPercent * managers) / 100) + by;
        if (rank >= 1 && rank <= managers) hold(rank, managers);
      }
    }
    console.log(`tiers: ${partWay} ranks a line falls part-way through, held to "within the top x%"`);
    seen.end();
  });

  test("the points to promote and clear of demotion, and the tier a season keeps", () => {
    const [gaps, kept] = [new Compared("tier gaps"), new Compared("kept tiers")];
    for (let i = 0; i < CASES / 4; i++) {
      const d = dice(5, i);
      const managers = d.pick([d.between(1, 60), d.between(60, 700)]);
      const points = Array.from({ length: managers }, () => d.upTo(d.pick([5, 600]))).sort((a, b) => b - a);
      const table: TableRow[] = points.map((total, at) => ({ entryId: `m${at + 1}`, rank: at + 1, total, gameweekPoints: 0, transfers: 0 }));
      const rank = d.between(1, managers);
      const code = tierGaps(table, `m${rank}`, TIERS);
      const own = tierText(overallTier(rank, managers, TIERS));
      const spec = orSilent(() => ref.tierGaps(rank, points));
      const shown = [code.promote, code.demote].map((gap) => gap && { points: gap.points, tier: tierText(gap.tier) });
      gaps.same(shown, spec === SILENT ? spec : [spec.toPromote, spec.clearOf], managers, () => ({ rank, managers, own, points }));
      const final = finalTiers(table, TIERS)[rank - 1]!;
      kept.same([final.rank, tierText(final.tier)], orSilent(() => { const row = ref.pastSeasonRow("LCK", 2027, rank, managers); return [row.rank, row.tier]; }), managers, () => ({ rank, managers }));
    }
    gaps.end();
    kept.end();
  });

  test("Unranked until your first week is final, weeks turning final in order", () => {
    const seen = new Compared("unranked");
    for (let last = 0; last <= 18; last++) for (let first = 1; first <= 18; first++) {
      seen.same(hasTier(first, last === 0 ? null : last), !ref.isUnranked(first <= last ? "final" : "live"), first + last, () => ({ first, last }));
    }
    seen.end();
  });

  test("Captains and buffs by tier", () => {
    const seen = new Compared("Captains and buffs by tier");
    const NAMES = ["Bdd", "Canyon", "Chovy", "Deokdam", "deokdam2", "Faker", "Kiin", "Zeka"];
    let rounded = 0;
    for (let i = 0; i < CASES / 4; i++) {
      const d = dice(6, i);
      const prices = new Map(NAMES.map((name) => [`player:${name}`, d.pick([10, 11, 12]) * 1_000_000]));
      const managers = Array.from({ length: d.upTo(12) }, () => {
        const captains = [...NAMES].sort(() => d.random() - 0.5).slice(0, d.pick([1, 1, 1, 2, 0]));
        return { tier: d.pick(["gold", "gold", "silver", "challenger", "unranked"] as const), captains, buff: captains.length === 2 ? "Double Captain" : d.pick([null, null, "Remake", "Limitless"]) };
      });
      const code = tierPicks(managers.map((one): DeadlinePicks => ({ ...one, captains: one.captains.map((id) => ({ id, teamId: "T1", role: "mid" as const })) })), prices);
      const title = (tier: string) => (tier[0]!.toUpperCase() + tier.slice(1)) as ref.TierName;
      const spec = ref.captainsByTier(managers.map((one) => ({ tierAtDeadline: one.tier === "unranked" ? null : title(one.tier), captains: one.captains, buff: one.buff })), (name) => prices.get(`player:${name}`)!);
      for (const row of code) {
        const theirs = spec.find((one) => one.tier === title(row.tier))!;
        // The spec says whole per cent, not which way it rounds: held to the nearest.
        const whole = (share: number) => (Math.floor(share * 100) === Math.round(share * 100) ? share * 100 : (rounded++, Math.round(share * 100)));
        const near = (one: { name: string; share: number } | null) => one && [one.name, Math.round(whole(one.share))];
        seen.same([row.captain && [row.captain.pick.id, row.captain.share], row.buff && [row.buff.name, row.buff.share]], [near(theirs.captain), near(theirs.buff)], managers.length, () => ({ managers, tier: row.tier, prices: [...prices] }));
      }
    }
    console.log(`by tier: ${rounded} shares held to the nearest whole per cent`);
    seen.end();
  });
});

// ---- Weeks and deadlines ------------------------------------------------------------------------

const REGIONS = [
  { file: LCK_2026_SIM, from: Date.UTC(2026, 3, 1), starts: lckSchedule.series.map((one) => Date.parse(one.start)) },
  { file: LEC_2027, from: 0, starts: lecSchedule.series.map((one) => Date.parse(one.start)) },
].map(({ file, from, starts }) => {
  const { timeZone, weekStartsOn } = file.competition;
  const weekday = ref.DATA.regions[file.competition.name as ref.Region];
  const gameweeks = file.gameweeks.map(({ number, split, deadline, stage }) => ({ number, split, stage: stage!, deadline: Date.parse(deadline) }));
  const series = starts.filter((start) => start >= from).map((start, i) => {
    const week = gameweeks.filter((one) => one.deadline <= start).at(-1)!;
    return { id: `s${i}`, start, split: week.split, stage: week.stage };
  });
  return { name: file.competition.name, timeZone, weekStartsOn: weekStartsOn as Weekday, weekday: weekday.weekStartsOn, gameweeks, series };
});
type RegionWeeks = (typeof REGIONS)[number];

const MINUTES_BEFORE = LCK_2027.settings.deadlineMinutesBefore!;
/** Which gameweek the site counts a series in: the one whose window, its deadline to the next, holds its start. */
const windowOf = (gameweeks: readonly { number: number; deadline: number }[], start: number) => gameweeks.filter(({ deadline }) => deadline <= start).at(-1)?.number ?? 0;
const iso = (at: number) => new Date(at).toISOString().slice(0, 16);

interface Move { id: string; to: number }

/** `moves` through the site's own code, one schedule read after another: the week it counts each series in and every
 *  week's deadline after them. */
function siteAfter(region: RegionWeeks, reads: Move[][], at: number) {
  let { series } = region;
  // `movedFrom` as the store keeps it: the season file's deadline, once a move has changed it.
  let gameweeks: (RegionWeeks["gameweeks"][number] & { movedFrom?: number })[] = region.gameweeks;
  for (const moves of reads) {
    const before = new Map(series.map((one) => [one.id, one.start]));
    series = series.map((one) => ({ ...one, start: moves.find(({ id }) => id === one.id)?.to ?? one.start }));
    const changed = movedDeadlines(gameweeks, series.map(({ id, start }) => ({ matchId: id, startsAt: start })), moves.map(({ id, to }) => ({ matchId: id, from: before.get(id)!, to })), MINUTES_BEFORE, region, at);
    gameweeks = gameweeks.map((week) => {
      const moved = changed.find((one) => one.number === week.number);
      return moved === undefined ? week : { ...week, deadline: moved.deadline, movedFrom: week.movedFrom ?? week.deadline };
    });
  }
  return { series, weeks: series.map(({ start }) => windowOf(gameweeks, start)), deadlines: gameweeks.map(({ deadline }) => iso(deadline)) };
}

const laidOut = new Map<string, ref.Gameweek[]>();
/** A schedule as the spec lays it out, before any move, worked out once. */
const specWeeks = (region: RegionWeeks) => laidOut.get(region.name) ?? laidOut.set(region.name, ref.gameweeksOf(region.series, region.timeZone, region.weekday)).get(region.name)!;

/** The spec's answer for the schedule as it ends up, whatever order it got there in. */
function specAfter(region: RegionWeeks, series: RegionWeeks["series"], at: number) {
  return orSilent(() => {
    const before = specWeeks(region);
    const after = ref.gameweeksOf(series, region.timeZone, region.weekday);
    if (after.length !== before.length || after.some((week, i) => week.weekStart !== before[i]!.weekStart)) ref.weekEmptiedByMoves();
    const starts = new Map(series.map((one) => [one.id, one.start]));
    return {
      weeks: series.map(({ id }) => after.find((week) => week.seriesIds.includes(id))!.seasonWeek),
      deadlines: after.map((week, i) => iso(ref.deadlineAfterMove(at, before[i]!.deadline, week.seriesIds.map((id) => starts.get(id)!)))),
    };
  });
}

/** Both answers after `reads`, cut to the series `ids` and the weeks whose deadline either moved. */
function bothAfter(region: RegionWeeks, reads: Move[][], at: number, ids: string[]) {
  const site = siteAfter(region, reads, at);
  const spec = specAfter(region, site.series, at);
  const was = region.gameweeks.map(({ deadline }) => iso(deadline));
  const cut = (one: { weeks: number[]; deadlines: string[] }) => ({
    counts: ids.map((id) => `week ${one.weeks[region.series.findIndex((it) => it.id === id)]}`),
    deadlines: Object.fromEntries(one.deadlines.flatMap((deadline, i) => (deadline !== was[i] ? [[`week ${i + 1}`, deadline]] : []))),
  });
  return { code: cut(site), spec: spec === SILENT ? spec : cut(spec), codeWeek: site.weeks, specWeek: spec === SILENT ? null : spec.weeks };
}

/** A series put back up to 13 days, or a few hours either way, read by the site at `at`, before it was to start: its
 *  calendar week before, `was`, and after, `now`, as gameweek numbers. */
function putBack(d: Dice, days = 13) {
  const region = d.pick(REGIONS);
  const one = d.pick(region.series);
  const to = one.start + d.between(0, days) * MS_PER_DAY + d.pick([0, 0, -2, 2, 3, -3]) * MS_PER_HOUR;
  const at = Math.min(one.start, to) - d.pick([1, 20, 60, 24 * 60, 5 * 24 * 60, 20 * 24 * 60]) * MS_PER_MINUTE;
  const week = (start: number) => specWeeks(region).filter(({ weekStart }) => weekStart <= ref.leagueWeekStart(start, region.timeZone, region.weekday)).length;
  return { region, one, to, at, was: week(one.start), now: week(to) };
}

describe("gameweeks and their deadlines", () => {
  test("the real schedules: each week's first deadline, split, stage and number in its split", () => {
    const seen = new Compared("real schedules");
    for (const region of REGIONS) {
      const spec = ref.gameweeksOf(region.series, region.timeZone, region.weekday);
      const season = { splits: [{ number: 1, name: "Split 1" }, { number: 2, name: "Split 2" }], gameweeks: region.gameweeks };
      const several = new Set(region.gameweeks.map((one) => one.split)).size > 1;
      seen.same(
        region.gameweeks.map((one) => [one.number, one.split, iso(one.deadline), weekName(one.number, season), weekOfSeason(one.number, season)]),
        spec.map((one) => [one.seasonWeek, one.split, iso(one.deadline), ref.weekLabel("", one.weekInSplit, false), ref.weekLabel(`Split ${one.split}`, one.weekInSplit, several)]), 1, () => region.name);
      seen.same(region.series.map((one) => windowOf(region.gameweeks, one.start)), region.series.map((one) => spec.find((week) => week.seriesIds.includes(one.id))!.seasonWeek), 1, () => region.name);
    }
    seen.end();
  });

  test("a series moved within its week, or put back into the next", () => {
    const seen = new Compared("moved on or within the week");
    for (let i = 0; i < 1_000; i++) {
      const { region, one, to, at, was, now } = putBack(dice(7, i));
      // Past the whole of the next week is its own test, below.
      if (to === one.start || now < was || now > was + 1) continue;
      const { code, spec } = bothAfter(region, [[{ id: one.id, to }]], at, [one.id]);
      seen.same(code, spec, Math.abs(to - one.start), () => ({ region: region.name, from: iso(one.start), to: iso(to), at: iso(at) }));
    }
    seen.end();
  });

  test("two series put back or made later, one read after another", () => {
    const seen = new Compared("two series put back");
    for (let i = 0; i < 1_000; i++) {
      const d = dice(20, i);
      const first = putBack(d);
      const { region } = first;
      const near = region.series.filter((one) => one.id !== first.one.id && Math.abs(one.start - first.one.start) < 7 * MS_PER_DAY);
      const other = d.pick(near);
      const to = other.start + d.between(0, 3) * MS_PER_DAY + d.pick([0, 2, 3]) * MS_PER_HOUR;
      const calendar = (start: number) => specWeeks(region).filter((week) => week.weekStart <= ref.leagueWeekStart(start, region.timeZone, region.weekday)).length;
      if (first.to <= first.one.start || first.now > first.was + 1 || to === other.start || calendar(to) > calendar(other.start) + 1) continue;
      const at = Math.min(first.one.start, other.start) - d.pick([1, 3, 8]) * MS_PER_DAY;
      const ids = [first.one.id, other.id];
      const { code, spec } = bothAfter(region, [[{ id: ids[0]!, to: first.to }], [{ id: ids[1]!, to }]], at, ids);
      seen.same(code, spec, first.to - first.one.start + to - other.start, () => ({ region: region.name, moves: [[iso(first.one.start), iso(first.to)], [iso(other.start), iso(to)]], at: iso(at) }));
    }
    seen.end();
  });

  test("a series brought forward", () => {
    const seen = new Compared("brought forward");
    let kept = 0;
    for (let i = 0; i < 1_000; i++) {
      const d = dice(8, i);
      const region = d.pick(REGIONS);
      const one = d.pick(region.series);
      const to = one.start - d.between(0, 6) * MS_PER_DAY + d.pick([0, 0, -2, 2, 3, -3]) * MS_PER_HOUR;
      if (to >= one.start) continue;
      const at = to - d.pick([20, 60, 24 * 60, 5 * 24 * 60, 20 * 24 * 60]) * MS_PER_MINUTE;
      const { code, spec, codeWeek, specWeek } = bothAfter(region, [[{ id: one.id, to }]], at, [one.id]);
      const n = region.series.indexOf(one);
      const was = windowOf(region.gameweeks, one.start);
      // Brought to a day before its calendar week begins, after all of the week before's series: "the deadline moves with
      // it" (spec/10) and "one LCK week" pull apart, and no schedule has done it, so it is held to the first.
      if (specWeek !== null && specWeek[n]! < was && codeWeek[n] === was) {
        kept++;
        seen.same(code.deadlines[`week ${was}`], iso(Math.max(to - MINUTES_BEFORE * MS_PER_MINUTE, at)), 1, () => ({ region: region.name, from: iso(one.start), to: iso(to), at: iso(at) }));
        continue;
      }
      seen.same(code, spec, Math.abs(to - one.start), () => ({ region: region.name, from: iso(one.start), to: iso(to), at: iso(at) }));
    }
    console.log(`brought forward: ${kept} brought before their own calendar week, held to the deadline moving with them`);
    seen.end();
  });

  test("a week's first series first listed earlier the same day", () => {
    const seen = new Compared("first listed earlier");
    for (let i = 0; i < CASES / 4; i++) {
      const d = dice(9, i);
      const region = d.pick(REGIONS);
      const week = d.pick(region.gameweeks);
      const start = week.deadline + MINUTES_BEFORE * MS_PER_MINUTE + d.between(-8, 8) * MS_PER_HOUR;
      if (ref.leagueWeekStart(start, region.timeZone, region.weekday) !== ref.leagueWeekStart(week.deadline, region.timeZone, region.weekday)) continue;
      const at = Math.min(start, week.deadline) - d.between(1, 9_000) * MS_PER_MINUTE - MINUTES_BEFORE * MS_PER_MINUTE;
      if (zoneDate(start, region.timeZone) !== zoneDate(week.deadline, region.timeZone)) continue;
      const code = earlierFirsts(region.gameweeks, [{ matchId: "new", startsAt: start }], MINUTES_BEFORE, region.timeZone, at);
      const held = region.series.filter((one) => windowOf(region.gameweeks, one.start) === week.number).map((one) => one.start);
      const spec = ref.deadlineAfterMove(at, week.deadline, [...held, start]);
      seen.same(code.map((one) => [one.number, iso(one.deadline)]), spec === week.deadline ? [] : [[week.number, iso(spec)]], Math.abs(start - week.deadline), () => ({ region: region.name, start: iso(start), deadline: iso(week.deadline) }));
    }
    seen.end();
  });

  test("which week is open, a late joiner's first, a private league's start, the team lock and Home's next deadlines", () => {
    const seen = new Compared("open week and what follows it");
    for (let i = 0; i < CASES; i++) {
      const d = dice(10, i);
      const region = d.pick(REGIONS);
      const weeks = region.gameweeks.map((one) => ({ seasonWeek: one.number, deadline: one.deadline }));
      const now = d.pick(weeks).deadline + d.pick([-1, 0, 1, d.between(-10_000, 10_000) * MS_PER_MINUTE]);
      const input = () => ({ region: region.name, now: iso(now) });
      seen.same(openGameweek(region.gameweeks, now)?.number, orSilent(() => ref.firstScoringWeek(now, weeks)), 1, input);
      seen.same(startGameweekChoices(region.gameweeks, now).map((one) => one.number), orSilent(() => ref.leagueStartChoices(now, weeks)), 1, input);
      const first = d.pick(weeks).deadline;
      seen.same(canChangeFavouriteTeam(first, now), ref.canChangeFavouriteTeamOrCountry(now, first), 1, input);
      const open = openGameweek(region.gameweeks, now);
      if (open !== undefined) {
        const calendar = region.gameweeks.map((one) => ({ split: `${one.split}`, week: one.number, at: one.deadline }));
        const current = calendar.find((one) => one.week === open.number)!;
        const inSplit = calendar.filter((one) => one.split === current.split && one.at > current.at);
        const nextSplit = calendar.find((one) => Number(one.split) > open.split);
        // Rolling on into the next split's first alone (spec/12, Home).
        const known = [...inSplit, ...(nextSplit ? [nextSplit] : [])].map((one) => one.at);
        seen.same(nextDeadlines(calendar, current).map((one) => one.at), ref.nextDeadlines(open.deadline, known), 1, input);
        seen.same(firstDeadlines(calendar.filter((one) => one.at > now)).map((one) => one.at), ref.nextDeadlines(now, calendar.filter((one) => one.at !== now).map((one) => one.at)), 1, () => ({ ...input(), at: "firsts" }));
      }
    }
    seen.end();
  });

  test("the season's year by the league's own clock, round New Year and the clock changes", () => {
    const seen = new Compared("season's year");
    for (let i = 0; i < CASES / 4; i++) {
      const d = dice(11, i);
      const { timeZone } = d.pick(REGIONS);
      const at = d.pick([Date.UTC(2026, 11, 31, 15), Date.UTC(2026, 11, 31, 23), Date.UTC(2027, 0, 1), Date.UTC(2027, 2, 28, 1), Date.UTC(2027, 9, 31, 1)]) + d.between(-600, 600) * MS_PER_MINUTE;
      seen.same(zoneYear(at, timeZone), ref.seasonYearOfGame(at, timeZone), 1, () => ({ at: iso(at), timeZone }));
    }
    seen.end();
  });

  test("transfers: shut for an hour after a deadline, and open again 14 days before a split by the local clock", () => {
    const seen = new Compared("transfers open");
    for (let i = 0; i < CASES / 2; i++) {
      const d = dice(12, i);
      const { timeZone } = d.pick(REGIONS);
      const second = d.pick([Date.UTC(2027, 2, 28, 1), Date.UTC(2027, 3, 11, 1), Date.UTC(2027, 9, 31, 1), Date.UTC(2027, 10, 14, 1), Date.UTC(2027, 6, 28, 7, 45)]) + d.between(-2_880, 2_880) * MS_PER_MINUTE;
      const first = second - d.between(20, 60) * MS_PER_DAY;
      const opensSplit = d.chance(0.6);
      const last = opensSplit ? first : second - 7 * MS_PER_DAY;
      const rows = [{ number: 1, split: 1, deadline: last }, { number: 2, split: opensSplit ? 2 : 1, deadline: second }] as Doc<"gameweeks">[];
      const settings = { ...LCK_2027.settings };
      const window = transferWeek(rows, { ...rows[1]!, runsUnder: { settings, stage: undefined } } as unknown as Parameters<typeof transferWeek>[1], 1, timeZone);
      const edge = window.opensAt;
      const now = d.pick([edge - 1, edge, edge + 1, last, last + MS_PER_HOUR - 1, last + MS_PER_HOUR, second - 1, second - d.between(1, 20_000) * MS_PER_MINUTE]);
      if (now >= second) continue;
      // The split's last series ends 5 hours after its last deadline, in the week it is.
      const ended = last + 5 * MS_PER_HOUR;
      const spec = orSilent(() => {
        const passed = now >= last ? [last] : [];
        const phase = opensSplit ? ref.splitPhase(now, { lastDeadline: last, lastSeriesEndedAt: ended, nextSplitFirstDeadline: second }, timeZone) : "playing";
        if (now < last) return false; // week 1's own window, not week 2's
        return ref.transfersOpen(now, passed, phase);
      });
      seen.same(transfersOpen(window, now), spec, 1, () => ({ timeZone, last: iso(last), second: iso(second), now: iso(now), opensSplit, opensAt: iso(edge) }));
    }
    seen.end();
  });

  test("when a series is final, and the week's Average", () => {
    const [final, averages] = [new Compared("series final"), new Compared("week's Average")];
    const { finalAfterHours } = LCK_2027.settings.settled;
    for (let i = 0; i < CASES; i++) {
      const d = dice(13, i);
      const endedAt = Date.UTC(2027, 3, 7, 12);
      const settledAt = d.chance(0.3) ? null : endedAt + d.between(0, 600) * MS_PER_MINUTE;
      const now = d.pick([endedAt + 3 * MS_PER_HOUR + d.pick([-1, 0, 1]), endedAt + d.between(0, 700) * MS_PER_MINUTE]);
      const at = ref.seriesFinalAt({ endedAt, settledAt });
      final.same(isFinalSeries({ score: [2, 1], listed: null, endedAt, settledStatsIn: settledAt !== null && settledAt <= now }, { finalAfterHours }, now), at !== null && now >= at, 1, () => ({ settledAt: settledAt && iso(settledAt), now: iso(now) }));

      const managers = Array.from({ length: d.upTo(6) }, () => ({ firstWeek: d.between(1, 4), points: d.between(-4, 90), hits: d.pick([0, 0, 4, 8]), hasTeam: true }));
      const played = d.chance(0.9);
      const code = weekAverages(managers.map((one) => ({ firstGameweek: one.firstWeek, total: one.points - one.hits, captain: 0, captainMultiplier: 1.5 })), 3, played);
      averages.same(code.average, orSilent(() => ref.weekAverage(3, managers, played)), managers.length, () => managers);
    }
    final.end();
    averages.end();
  });
});

describe("moved series the site counts in the wrong week", () => {
  test("two series that swap slots, in one read of the schedule", () => {
    const seen = new Compared("two series swapped");
    for (let i = 0; i < 1_000; i++) {
      const d = dice(21, i);
      const region = d.pick(REGIONS);
      const one = d.pick(region.series);
      const other = d.pick(region.series.filter((it) => it.start !== one.start && Math.abs(it.start - one.start) < 8 * MS_PER_DAY));
      const at = Math.min(one.start, other.start) - d.pick([2, 5, 10]) * MS_PER_DAY;
      const { code, spec } = bothAfter(region, [[{ id: one.id, to: other.start }, { id: other.id, to: one.start }]], at, [one.id, other.id]);
      seen.same(code, spec, Math.abs(one.start - other.start), () => ({ region: region.name, one: [iso(one.start), iso(other.start)], other: [iso(other.start), iso(one.start)], at: iso(at) }));
    }
    seen.end();
  });

  test("a series put back, then put where it was", () => {
    const seen = new Compared("put back, then as it was");
    for (let i = 0; i < 1_000; i++) {
      const { region, one, to, was, now } = putBack(dice(22, i), 8);
      if (to <= one.start || now > was + 1) continue;
      const at = one.start - 2 * MS_PER_DAY;
      const { code, spec } = bothAfter(region, [[{ id: one.id, to }], [{ id: one.id, to: one.start }]], at, [one.id]);
      seen.same(code, spec, to - one.start, () => ({ region: region.name, start: iso(one.start), putBackTo: iso(to), at: iso(at) }));
    }
    seen.end();
  });

  test("a series put back past the whole of the next week, to before the usual first series of the week after", () => {
    const seen = new Compared("put back past a week");
    for (let i = 0; i < 2_000; i++) {
      const { region, one, to, at, was, now } = putBack(dice(23, i));
      if (now !== was + 2) continue;
      const { code, spec } = bothAfter(region, [[{ id: one.id, to }]], at, [one.id]);
      seen.same(code, spec, to - one.start, () => ({ region: region.name, from: iso(one.start), to: iso(to), at: iso(at) }));
    }
    seen.end();
  });

  // The same through the schedule page's own store, on data/lck's 2027 weeks 3 and 4, read on Saturday 9 January.
  describe("through the schedule's own store", () => {
    const WED_3 = Date.parse("2027-01-13T08:00Z"), WED_4 = Date.parse("2027-01-20T08:00Z");
    const LATE = 2 * MS_PER_HOUR;
    const slate = () => [WED_3, WED_4].flatMap((wednesday, w) => [0, 1, 2, 3, 4].flatMap((day) => [0, LATE].map((later, n) => ({ matchId: `w${w + 3}d${day}n${n}`, teams: ["T1", "GEN"], startsAt: wednesday + day * MS_PER_DAY + later, over: false, games: [] }))))
      .concat({ matchId: WEEK_2, teams: ["HLE", "KT"], startsAt: WED_3 - 3 * MS_PER_DAY + LATE, over: false, games: [] });
    const SUNDAY_LATE = "w3d4n1", OPENER = "w4d0n0", WEEK_2 = "w2d4n1";
    afterEach(() => void vi.useRealTimers());

    async function read(...changes: Record<string, number>[]) {
      vi.useFakeTimers({ now: Date.parse("2027-01-09T08:00Z"), toFake: ["setTimeout", "Date"] });
      const t = convexTest(schema, modules);
      await t.mutation(internal.world.season.loadSeason, {});
      const list = (moved: Record<string, number>) => t.mutation(internal.feeds.schedule.storeSchedule, { ...LCK, series: slate().map((one) => ({ ...one, startsAt: moved[one.matchId] ?? one.startsAt })) });
      await list({});
      for (const change of changes) await list(change);
      return t.run(async (ctx) => {
        const weeks = (await ctx.db.query("gameweeks").collect()).sort((a, b) => a.number - b.number);
        const listed = await ctx.db.query("scheduledSeries").collect();
        const week = async (id: string) => {
          for (const [i, one] of weeks.entries()) if ((await listedInWeek(ctx, one, weeks[i + 1] ?? null, new Map())).inWeek.some(({ startedAt }) => startedAt === listed.find((row) => row.matchId === id)!.startsAt)) return one.number;
          return null;
        };
        return { deadlines: weeks.slice(2).map(({ deadline }) => iso(deadline)), week2: await week(WEEK_2), sundayLate: await week(SUNDAY_LATE), opener: await week(OPENER) };
      });
    }
    const SUNDAY = WED_3 + 4 * MS_PER_DAY + LATE;
    const ASIS = { deadlines: ["2027-01-13T07:45", "2027-01-20T07:45"], week2: 2, sundayLate: 3, opener: 4 };

    test("nothing moved", async () => expect(await read()).toEqual(ASIS));
    test("week 3's Sunday late series and week 4's Wednesday opener swap: both deadlines stay", async () => {
      expect(await read({ [SUNDAY_LATE]: WED_4, [OPENER]: SUNDAY })).toEqual({ ...ASIS, sundayLate: 4, opener: 3 });
    });
    test("week 3's Sunday late series is put back to Monday, then to Sunday again: as it was", async () => {
      expect(await read({ [SUNDAY_LATE]: SUNDAY + MS_PER_DAY }, {})).toEqual(ASIS);
    });
    test("week 3's Sunday late series is put back past week 4's opener, to Wednesday noon, then to Sunday again: as it was", async () => {
      expect(await read({ [SUNDAY_LATE]: WED_4 + 2 * LATE }, {})).toEqual(ASIS);
    });
    test("week 2's Sunday late series is put back eight days, to week 4's Monday: it opens week 4", async () => {
      expect(await read({ [WEEK_2]: Date.parse("2027-01-18T10:00Z") })).toEqual({ ...ASIS, deadlines: [ASIS.deadlines[0], "2027-01-18T09:45"], week2: 4 });
    });
    test("week 4's opener is put back a day, then to Wednesday again: as it was", async () => {
      expect(await read({ [OPENER]: WED_4 + MS_PER_DAY }, {})).toEqual(ASIS);
    });
  });
});

describe("private leagues", () => {
  test("Join's pause after ten wrong codes in any hour, and who may do what", () => {
    const seen = new Compared("the pause and who may");
    const limit = LCK_2027.settings.wrongCodeLimit!;
    for (let i = 0; i < CASES / 4; i++) {
      const d = dice(14, i);
      const now = Date.UTC(2027, 3, 7, 12);
      const times = Array.from({ length: d.between(6, 16) }, () => now - d.pick([d.upTo(60), d.upTo(90), 60]) * MS_PER_MINUTE).sort((a, b) => a - b);
      // As `windowRetryAt` reads them: older than the hour, or on it, gone.
      const since = now - limit.perHours * MS_PER_HOUR;
      seen.same(retryAt(times.filter((time) => time > since), limit), ref.joinPausedUntil(now, times), times.length, () => times.map((time) => (now - time) / MS_PER_MINUTE));
    }
    for (const action of ["rename", "remove", "delete", "leave"] as const) for (const who of ["maker", "member"] as const) {
      seen.same(mayAct(action, who, "maker"), ref.mayDo(who, action, "other"), 1, () => ({ action, who }));
    }
    seen.end();
  });

  test("on the database: joining, the cap of 25, ten wrong codes, a removed manager and who a league passes to", { timeout: 50_000 }, async () => {
    const seen = new Compared("joining on the database");
    for (let i = 0; i < 6; i++) {
      const d = dice(15, i);
      const { t, t1, gen } = await world();
      const maker = await entryOf(t, "Maker", "United Kingdom", t1);
      const managers: Id<"entries">[] = [];
      for (const name of ["Ann", "Ben", "Cho"]) managers.push(await entryOf(t, name, "South Korea", d.pick([t1, gen])));
      const { league, code } = await make(t, maker);
      const model: ref.PrivateLeague = { code, region: "LCK", makerId: maker, members: [{ managerId: maker, joinedAt: 0 }], removed: [] };
      const [ann] = managers;
      const near = i % 2 === 0;
      if (near) for (let made = 0; made < d.pick([24, 25]); made++) {
        // Straight into the table: 25 of them by the page would meet the hour's write limit.
        await t.run(async (ctx) => {
          const own = await ctx.db.insert("leagues", { ...stripped((await ctx.db.get(league))!), name: `L${made}`, code: `OWN-${made}`, maker: ann! } as never);
          await ctx.db.insert("leagueEntries", { league: own, entry: ann! } as never);
        });
      }
      const privates = async (entry: Id<"entries">) => t.run(async (ctx) => {
        const rows = (await ctx.db.query("leagueEntries").collect()).filter((row) => row.entry === entry);
        return (await Promise.all(rows.map((row) => ctx.db.get(row.league)))).filter((one) => one?.kind === "private").length;
      });
      const wrongs = new Map<string, number>();
      for (let step = 0; step < 26; step++) {
        const who = near ? d.pick(managers) : d.pick([ann!, ann!, ann!, ...managers]);
        const typed = d.pick(near ? [code, code.toLowerCase(), "NOPE-2222"] : ["NOPE-2222", "NOPE-2222", "NOPE-3333", code]);
        const paused = (wrongs.get(who) ?? 0) >= 10 ? 1 : null;
        const spec = ref.joinByCode({ id: who, region: "LCK", privateLeagues: await privates(who), pausedUntil: paused }, typed.toUpperCase(), [model]);
        const member = model.members.some((one) => one.managerId === who);
        const got = await (await onPage(t, who)).join(typed).then(
          (joined) => ("joined" in joined ? (member ? "openTable" : "joined") : "noLeague"),
          (e: { data?: unknown }) => { const said = JSON.stringify(e.data ?? String(e)); return said.includes("joinPaused") ? "paused" : said.includes("privateLeagueCap") ? "cap" : said; });
        const want = spec.kind === "off" ? spec.why : spec.kind;
        // A manager at the cap types nothing on the page: Join is off there. The server still says why a code does nothing.
        const capFirst = want === "cap" && got !== "cap";
        if (!capFirst) seen.same(got, want, step, () => ({ i, step, typed, member, privates: spec }));
        if (got === "joined") model.members.push({ managerId: who, joinedAt: step + 1 });
        if (got === "noLeague") wrongs.set(who, (wrongs.get(who) ?? 0) + 1);
        const out = model.members.at(-1)!;
        if (near && out.managerId !== maker && d.chance(0.25)) {
          await (await onPage(t, maker)).remove(league, out.managerId as Id<"entries">);
          model.members.pop();
          model.removed.push(out.managerId);
        }
      }
      const heir = await t.run(async (ctx) => (await heirOf(ctx, league, maker))?._id ?? null);
      seen.same(heir, ref.nextMaker(model), 1, () => model);
    }
    seen.end();
  });
});

/** A stored row without the fields the database adds. */
const stripped = <T extends { _id: unknown; _creationTime: unknown }>({ _id, _creationTime, ...row }: T) => row;

describe("the tables as the Leagues page reads them", () => {
  test("random managers over two splits, late joiners among them: every tab, tier, gap and chase tag", { timeout: 50_000 }, async () => {
    const seen = new Compared("the Leagues page's tables");
    for (let i = 0; i < 6; i++) {
      const d = dice(16, i);
      const { t, t1, lck } = await world();
      await t.run(async (ctx) => {
        await ctx.db.patch(lck, { splits: TWO_SPLITS });
        for (const week of await ctx.db.query("gameweeks").collect()) await ctx.db.patch(week._id, { split: week.number >= 3 ? 2 : 1 });
      });
      const weeks = [1, 2, 3, 4].map((number) => ({ number, split: number >= 3 ? 2 : 1, pointsIn: false as boolean }));
      const members: Season["members"] = [];
      const add = async (firstWeek: number) => {
        const teamId = members.length + 1;
        const entry = await entryOf(t, `M${teamId}`, "South Korea", t1);
        await t.run((ctx) => ctx.db.patch(entry, { firstGameweek: firstWeek }));
        members.push({ entryId: entry, madeAt: 0, firstGameweek: firstWeek, firstWeek, gameweeks: [], ref: { managerId: entry, teamId, weeks: [] } });
      };
      for (let n = 0; n < d.between(5, 9); n++) await add(1);
      const { league: pub, code } = await make(t, members[0]!.entryId as Id<"entries">, "Pub League", d.pick([1, 2]));
      const start = (await t.run((ctx) => ctx.db.get(pub)))!.kind === "private" ? ((await t.run((ctx) => ctx.db.get(pub))) as { startGameweek: number }).startGameweek : 1;
      for (const one of members.slice(1, 5)) await (await onPage(t, one.entryId as Id<"entries">)).join(code);
      const overall = (await t.run((ctx) => ctx.db.query("leagues").collect())).find((one) => one.kind === "overall")!._id;
      for (const week of weeks) {
        await passDeadlines(t, week.number);
        if (week.number > 1 && d.chance(0.7)) await add(week.number);
        for (const one of members) {
          const scored = one.firstWeek <= week.number;
          const points = scored ? d.pick([10, 10, 20, d.upTo(60)]) : 0;
          const hits = scored ? d.pick([0, 0, 4]) : 0;
          const row = { transfers: scored ? d.upTo(1) : 0, captainPoints: scored ? d.pick([0, 15]) : 0, teamValue: scored ? d.pick([100, 101]) : 0 };
          one.ref.weeks.push({ seasonWeek: week.number, points, hits, kind: "ordinary", ...row });
          await t.run((ctx) => ctx.db.insert("entryGameweeks", { season: lck, entry: one.entryId as Id<"entries">, gameweek: week.number, points: points - hits, hitPoints: hits, state: "final", ...row }));
        }
        await t.run(async (ctx) => {
          const row = (await ctx.db.query("gameweeks").collect()).find((one) => one.number === week.number && one.season === lck)!;
          await ctx.db.patch(row._id, { pointsIn: true });
        });
        week.pointsIn = true;
        // Its last series still to come, then final.
        const isFinal = week.number < 4 || d.chance(0.5);
        await finalUpTo(t, isFinal ? week.number : week.number - 1);
        await t.action((ctx) => keepGroups(ctx, { season: lck, gameweek: week.number }));
        const season: Season = { weeks, members };
        const reader = d.pick(members);
        const caller = await as(t, reader.entryId as Id<"entries">);
        for (const [league, among, from] of [[overall, members, 1], [pub, members.slice(0, 5), start]] as const) for (const split of [undefined, 1, 2]) {
          const read = await tableOf(t, caller, { ...LCK, league, ...(split && { split, ...(league === overall && split === 2 && { group: "all" as const }) }) });
          const spec = orSilent(() => specTable({ ...season, members: [...among] }, split === undefined ? "season" : { split }, from));
          // An ended split's table shows its own last week, so its week is the split's.
          seen.same(read!.rows.map((row) => ({ entryId: row.entry, rank: row.rank, move: row.move, week: row.week, total: row.total })), spec, week.number, () => ({ i, week: week.number, split, league: league === pub ? "pub" : "overall", start, from, rows: among.map((one) => [one.ref.teamId, one.firstWeek, one.ref.weeks]) }));
          if (spec === SILENT) continue;
          const mine = spec.find((row) => row.entryId === reader.entryId);
          const page = await caller.query(api.leagues.tablePage.leagueTablePage, { ...LCK, league, ...(split && { split, ...(league === overall && split === 2 && { group: "all" as const }) }), page: 1 });
          const row = page!.rows.find((one) => one.mine);
          if (mine === undefined) { seen.same(row, undefined, 1, () => "no row"); continue; }
          const tag = orSilent(() => ref.chaseTag(league === pub ? "private" : "overall", mine.rank, spec.map((one) => one.total)));
          seen.same(row!.chase, tag === SILENT || tag === null ? tag : tag.kind === "clear" ? tag : { kind: "chasing", points: tag.points, rank: tag.rankAbove }, week.number, () => ({ i, week: week.number, split, rank: mine.rank, totals: spec.map((one) => one.total) }));
          const firstWeekState = reader.firstWeek < week.number || (reader.firstWeek === week.number && isFinal) ? "final" : "live";
          seen.same(row!.hasTier, !ref.isUnranked(firstWeekState), week.number, () => ({ first: reader.firstWeek, week: week.number, isFinal }));
          const tiers = ref.tableHasTiers(league === pub ? "private" : "overall", split === undefined ? "season" : "split") && firstWeekState === "final";
          const gaps = tiers ? orSilent(() => ref.tierGaps(mine.rank, spec.map((one) => one.total))) : null;
          if (gaps === null) seen.same(page!.tierGaps ?? null, null, week.number, () => ({ split }));
          else seen.same([page!.tierGaps!.promote, page!.tierGaps!.demote].map((gap) => gap && { points: gap.points, tier: tierText(gap.tier) }), gaps === SILENT ? gaps : [gaps.toPromote, gaps.clearOf], week.number, () => ({ rank: mine.rank, totals: spec.map((one) => one.total) }));
        }
      }
    }
    seen.end();
  });
});

