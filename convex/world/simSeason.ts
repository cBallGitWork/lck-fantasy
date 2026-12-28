// The sim's season (spec/10, The road to launch; spec/15, The replay; #399): the LCK's 2026 laid out
// as 2027's, from data/lck/2026's plan and Oracle's Elixir's rows. Each stage is the file's split and
// playoffs columns; the Cup is in none, so it is left out. A gameweek is one LCK week, its deadline
// 15 minutes before its first scheduled series, not its first game's actual start (spec/10, Gameweeks;
// spec/15, The clock); 2026's real dates are kept.
import type { Infer } from "convex/values";
import { internalMutation } from "../_generated/server";
import { requireSim } from "../admin/clock";
import type { OeGame, OeRow } from "../feeds/oraclesElixir";
import { LCK_2027, storeSeason, type SeasonFile } from "./season";
import type { split, stage } from "./seasonSettings";
import { splitPrices, type SimIds } from "./simPrices";
import { codesByOeId } from "./teams";
import plan from "../../data/lck/2026/sim-plan.json";
import season2026 from "../../data/lck/2026/season-2026.json";
import schedule2026 from "../../data/lck/2026/schedule-2026.json";
import lckPlayers from "../../data/lck/players.json";
import { DAYS_PER_WEEK, MS_PER_DAY, MS_PER_MINUTE } from "../../shared/time";
import { zoneDate } from "../../shared/zone";

interface SimPlan {
  note?: string;
  league: string;
  year: number;
  splits: Infer<typeof split>[];
  deadlineMinutesBefore: number;
  /** The sim's live settings, over the season's: a quicker read, and how long a replayed game takes. */
  live: { pollSeconds: number; replaySeconds: number };
  /** Each series is final as soon as a press has played it (spec/15, The clock), as the clock stops at midnight. */
  settled: { finalAfterHours: number };
  /** Whether anyone may sign up, over the season's: the sim's stays open while 2027's Cup is a closed test. */
  signUpOpen: boolean;
  /** Buffs the sim plays over the season's: Limitless, which goes live once it has been played here clean (spec/06). */
  buffs: SeasonFile["settings"]["buffs"];
  /** Each stage with its source: the file's `split`, and whether its `playoffs` column is 1. */
  stages: (Infer<typeof stage> & { source: { split: string; playoffs: boolean } })[];
}

/** data/lck/2026's plan, and the season file made from it (convex/world/simSeason.test.ts keeps it true). */
export const SIM_PLAN = plan as SimPlan;
export const LCK_2026_SIM = season2026 as SeasonFile;
/** Each 2026 series' scheduled start, as an instant, from data/lck/2026/schedule-2026.json (Leaguepedia's). */
export const SIM_SCHEDULE: readonly number[] = schedule2026.series.map((s) => Date.parse(s.start));

/** The day an LCK week starts on, as JavaScript counts weekdays (0 is Sunday). */
const MONDAY = 1;

/** Stores the sim's season: its competition, settings, stages and gameweeks. Its games load
 *  through convex/feeds/load.ts's `loadOracleElixir`, fed `simRows`. The load's first step, so off the
 *  sim it is refused before anything is stored. */
export const loadSimSeason = internalMutation({
  args: {},
  handler: (ctx) => {
    requireSim();
    return storeSeason(ctx, LCK_2026_SIM);
  },
});

/** The stage a row's game is in; undefined for one the plan leaves out. */
export function stageOf(plan: SimPlan, row: OeRow): SimPlan["stages"][number] | undefined {
  return plan.stages.find((s) => s.source.split === row.split && s.source.playoffs === (row.playoffs === "1"));
}

/** The file's rows the sim plays: its league's, in one of its stages. */
export function simRows(plan: SimPlan, rows: readonly OeRow[]): OeRow[] {
  return rows.filter((row) => row.league === plan.league && stageOf(plan, row) !== undefined);
}

/** The sim's season file: 2027's competition and settings with the plan's live settings and its buffs added, its stages,
 *  a gameweek for each week a game of a stage starts in, in `zone`'s calendar, its deadline before the
 *  week's first start in `schedule` (each series' scheduled start), and each split's first
 *  prices from its first gameweek and its line: Split 1's on `lastYear` alone, each later split's on
 *  the split before it and `lastYear` (Craig, 30 Nov 2026). */
export function simSeasonFile(plan: SimPlan, games: readonly OeGame[], lastYear: readonly OeGame[], schedule: readonly number[], base: SeasonFile = LCK_2027): SeasonFile {
  const zone = base.competition.timeZone;
  const weeks = new Map<number, SimPlan["stages"][number]>();
  for (const game of games) {
    const gameStage = stageOf(plan, game.teams[0].raw);
    if (gameStage === undefined) continue;
    const week = weekStart(game.startedAt, zone);
    const held = weeks.get(week);
    if (held !== undefined && held !== gameStage) throw new Error(`The week of ${dayOf(week)} holds two stages.`);
    weeks.set(week, gameStage);
  }
  const firstScheduled = (week: number) => {
    const first = Math.min(...schedule.filter((start) => weekStart(start, zone) === week));
    if (first === Infinity) throw new Error(`The week of ${dayOf(week)} has no scheduled series.`);
    return first;
  };
  const gameweeks = [...weeks.entries()]
    .sort(([a], [b]) => a - b)
    .map(([week, s], i) => ({
      number: i + 1,
      split: s.split,
      deadline: new Date(firstScheduled(week) - plan.deadlineMinutesBefore * MS_PER_MINUTE).toISOString(),
      state: "toCome" as const,
      stage: s.name,
    }));
  const settings = { ...base.settings, live: { ...base.settings.live, ...plan.live }, settled: { ...base.settings.settled, ...plan.settled }, signUpOpen: plan.signUpOpen, buffs: [...base.settings.buffs, ...plan.buffs] };
  const ids = simIds(plan.league);
  const gamesOf = (splitNumber: number) => games.filter((g) => stageOf(plan, g.teams[0].raw)?.split === splitNumber);
  const priced = plan.splits.map(({ number }, i) => ({
    split: number,
    fromGameweek: gameweeks.find((gw) => gw.split === number)!.number,
    ...splitPrices(gamesOf(number), i === 0 ? [lastYear] : [gamesOf(plan.splits[i - 1]!.number), lastYear], ids, settings),
  }));
  return {
    note: `The LCK's 2026 as the sim plays it, made from data/lck/2026's sim-plan.json and Oracle's Elixir's rows (data/lck/2025's for first prices) by convex/world/simSeason.ts: change the plan, not this file.`,
    madeUp: false,
    competition: base.competition,
    year: plan.year,
    splits: plan.splits,
    settings,
    stages: plan.stages.map(({ name, split, teamCap, budget, unlimitedTransfers }) => ({ name, split, teamCap, budget, unlimitedTransfers })),
    gameweeks,
    prices: priced.map(({ fromGameweek, picks }) => ({ fromGameweek, picks })),
    priceLines: priced.map(({ split, line, teamShares }) => ({ split, line, teamShares })),
  };
}

/** Each league's players with a new id in a later year's file (data/<region>/players.json); a league with none has no file. */
const RENAMED_IDS: Record<string, readonly { oeId: string; pastOeIds: string[] }[]> = { LCK: lckPlayers.players };

/** The league's ids across years, from data/<region>'s teams.json and players.json. */
export function simIds(league: string): SimIds {
  const renamed = RENAMED_IDS[league] ?? [];
  return { teams: codesByOeId(league), players: new Map(renamed.flatMap((p) => p.pastOeIds.map((past) => [past, p.oeId] as const))) };
}

/** A week's key as its date, for an error. */
const dayOf = (week: number) => new Date(week).toISOString().slice(0, 10);

/** The Monday that starts `instant`'s week in `zone`, as that date's UTC midnight: a week's key. */
function weekStart(instant: number, zone: string): number {
  const date = zoneDate(instant, zone);
  const sinceMonday = (new Date(date).getUTCDay() - MONDAY + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  return date - sinceMonday * MS_PER_DAY;
}
