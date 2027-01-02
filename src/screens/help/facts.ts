// Help's numbers, each read from the data the game itself runs on: the season's settings, the
// scoring tables (spec/05), the buffs (spec/06) and the tier cut-offs (spec/08). Help writes them,
// never its own copy of them.
import type { CoachLine, CoachTable, PlayerLine, PlayerTable } from "../../../convex/scoring/game";
import type { SeriesRules } from "../../../convex/scoring/series";
import type { RankedTier, TierCutoff, TierName } from "../../../convex/leagues/tiers";
import type { SeasonFile } from "../../../convex/world/season";
import { PLAYER_ROLES, type PlayerRole } from "../../../convex/squads/squad";
import { isLimitless } from "../../../convex/squads/buffs";
import { isKnockout } from "../../../convex/squads/weekRules";
import { formatWon, formatWonShort, momentIn } from "../../parts";
import { addTo } from "../../../shared/addTo";
import { SEASON_DATA as season } from "../../../shared/region";
import { headCoach, TEAM_CAP } from "../../fixtures/competition";
import { RIFT_SLOT_OF, ROLE_NAME, SQUAD_SIZE } from "../../rift";

const settings = season.settings;
/** The season's stages; none in a season whose dates aren't out. */
const stages: NonNullable<SeasonFile["stages"]> = ("stages" in season ? (season.stages as SeasonFile["stages"]) : undefined) ?? [];

export const BENCH = settings.squad.benchSize;
export const STARTERS = SQUAD_SIZE - BENCH;
/** The squad's players: everyone in it but the coach, who is a whole team. */
export const PLAYERS = SQUAD_SIZE - settings.squad.starterSlots.coach;
/** The players who can be Captain: every starter but the coach (spec/04). */
export const CAPTAIN_CHOICES = STARTERS - settings.squad.starterSlots.coach;
export const BUDGET = formatWon(settings.budget);
/** The same with no tenths, as Rules sets it large: `₩100m`. */
export const BUDGET_SHORT = formatWonShort(settings.budget);
export const FREE_PER_WEEK = settings.transfers.freePerGameweek;
export const BANK_CAP = settings.transfers.bankCap;
export const FREE_AFTER_UNLIMITED = settings.transfers.freeAfterUnlimited;
/** Days from a split's end until the next one's transfers open (spec/03, Between the splits). */
export const REOPEN_DAYS = settings.transfers.reopenDays;
/** The splits Overall's Legend and Rise come from and play in, by name: the season's first two, a closed test's left out
 *  (spec/08, Legend and Rise, whose names stand until the season's data has the split). None in the LEC, whose Overall stays whole (spec/16). */
const [firstSplit, secondSplit] = (season.splits as SeasonFile["splits"]).filter((split) => split.closedTest !== true);
export const OVERALL_CUT = settings.overallSplits ? { from: firstSplit?.name ?? "Split 1", into: secondSplit?.name ?? "Split 2" } : null;
/** The season's knockout stages, as its data names them (`Road to MSI`, `Playoffs`): those with a bigger team cap
 *  (spec/10, Knockouts). None in a season whose stages aren't out. */
export const KNOCKOUT_STAGES: readonly string[] = [
  ...new Set(stages.filter((stage) => isKnockout(stage, settings.squad.teamCap)).map((stage) => stage.name)),
];

const raised = stages.find((stage) => isKnockout(stage, settings.squad.teamCap));
/** The knockouts' two bigger limits (spec/10, Knockouts): the team cap, one more where the stages aren't out (spec/03), and the budget, none there. */
export const RAISED = { teamCap: raised?.teamCap ?? TEAM_CAP + 1, budget: raised ? formatWonShort(raised.budget!) : null };

/** The season's buffs with what each does to a week, for its icon. */
export const SEASON_BUFFS = (settings.buffs as SeasonFile["settings"]["buffs"]).map(({ name, effect }) => ({ name, effect }));
/** Whether the season has Limitless (spec/06): the LCK's doesn't yet. */
export const HAS_LIMITLESS = SEASON_BUFFS.some((buff) => isLimitless(buff));

/** A player from the season's first prices, as an example names him: `Chovy`, `GEN`, `Mid`, and his price. */
export interface ExamplePlayer {
  name: string;
  team: string;
  role: string;
  won: number;
}

type FirstPick = SeasonFile["prices"][number]["picks"][number];
const firstPicks = ((season.prices[0]?.picks ?? []) as readonly FirstPick[])
  .filter((pick): pick is FirstPick & { handle: string } => pick.role !== "coach" && pick.handle !== undefined)
  .sort((a, b) => b.won - a.won);

function example(pick: (typeof firstPicks)[number] | undefined, what: string): ExamplePlayer {
  if (!pick) throw new Error(`The season's first prices have no ${what} for Help's examples.`);
  return { name: pick.handle, team: pick.team, role: ROLE_NAME[RIFT_SLOT_OF[pick.role as PlayerRole]], won: pick.won };
}

/** The region's priciest Mid, the prices' example: Chovy in the LCK, Caps in the LEC. */
export const STAR = example(
  firstPicks.find((pick) => pick.role === "mid"),
  "Mid",
);
/** The priciest player of another team, the Captain's example. */
export const CAPTAIN_PICK = example(
  firstPicks.find((pick) => pick.team !== STAR.team),
  "second player",
);

/** The coach Rules shows, from the first example's team that has one named. */
export const COACH_PICK = [CAPTAIN_PICK, STAR].map(({ team }) => ({ team, name: headCoach(team) })).find((pick): pick is { team: string; name: string } => pick.name !== undefined);

/** The smallest and the biggest price move, up or down, from transfers or recent points (spec/02, Price moves). */
export const PRICE_STEPS = { smallest: settings.prices.step, biggest: Math.max(...settings.prices.biggerMoves.map((move) => move.step)) };

/** The data Help's tables read: the scoring, and the competition's tier cut-offs and deadlines. */
export interface HelpData {
  player: PlayerTable;
  coach: CoachTable;
  series: SeriesRules;
  tiers: readonly TierCutoff[];
  /** The season's weeks and their deadlines, as instants; undefined while the server's load. */
  deadlines: readonly { week: number; deadline: string | number }[] | undefined;
  /** The manager's time zone, as the browser gives it. */
  zone: string;
  /** The moment now: Rules shows the deadlines still to come. */
  now: number;
}

/** A value and the roles that share it: kills' `3` for Jungle, Mid and Bot. */
export type RoleGroup = { per: number; roles: PlayerRole[] };

/** One line of the players' points table, as the table holds it; words.ts says it. */
export type PlayerRow =
  | { line: "kills" | "deaths"; points: number; cap: number; groups: RoleGroup[] }
  | { line: "assists"; points: number; cap: number; per: number }
  | { line: "goldLeadAt"; points: number; atMinutes: number }
  | { line: "multikill"; points: number; size: number }
  | { line: Exclude<PlayerLine, "kills" | "deaths" | "assists" | "goldLeadAt" | "multikill">; points: number };

/** The roles grouped by their value, the most-shared value first: kills' 3 (Jungle, Mid, Bot), then 2. */
function byValue(per: Record<PlayerRole, number>): RoleGroup[] {
  const groups = new Map<number, PlayerRole[]>();
  for (const role of PLAYER_ROLES) addTo(groups, per[role], role);
  return [...groups].map(([value, roles]) => ({ per: value, roles })).sort((a, b) => b.roles.length - a.roles.length);
}

/** Every line of the players' table that is on, in its own order; a multikill one row per size. */
export function playerRows(table: PlayerTable): PlayerRow[] {
  return (Object.keys(table) as PlayerLine[]).flatMap((line): PlayerRow[] => {
    if (!table[line].on) return [];
    switch (line) {
      case "kills":
      case "deaths": {
        const sign = line === "deaths" ? -1 : 1;
        return [{ line, points: sign, cap: sign * table[line].max, groups: byValue(table[line].per) }];
      }
      case "assists":
        return [{ line, points: 1, cap: table.assists.max, per: table.assists.per }];
      case "goldLeadAt":
        return [{ line, points: table.goldLeadAt.points, atMinutes: table.goldLeadAt.atMinutes }];
      case "multikill":
        return Object.entries(table.multikill.points)
          .map(([size, points]) => ({ line, points, size: Number(size) }))
          .sort((a, b) => a.size - b.size);
      default:
        return [{ line, points: table[line].points }];
    }
  });
}

/** One line of the coach's table: a game's line, or the series won or lost. */
export type CoachRow = { line: CoachLine | "seriesWin" | "seriesLoss"; points: number };

/** The coach's game lines that are on, then the series' win and loss. */
export function coachRows(table: CoachTable, series: SeriesRules): { game: CoachRow[]; series: CoachRow[] } {
  return {
    game: (Object.keys(table) as CoachLine[]).filter((line) => table[line].on).map((line) => ({ line, points: table[line].points })),
    series: [
      { line: "seriesWin", points: series.coachSeriesWin },
      { line: "seriesLoss", points: series.coachSeriesLoss },
    ],
  };
}

/** One tier's row: its cut-offs, best division first (I to IV), or one for a tier with none. */
interface TierRow {
  tier: TierName;
  tops: number[];
}

/** The cut-offs as Ranks' table rows, best tier first. */
export function tierRows(cutoffs: readonly TierCutoff[]): TierRow[] {
  const rows: TierRow[] = [];
  for (const cutoff of cutoffs) {
    const row = rows.find((r) => r.tier === cutoff.tier);
    if (row) row.tops.push(cutoff.topPercent);
    else rows.push({ tier: cutoff.tier, tops: [cutoff.topPercent] });
  }
  return rows;
}

/** Places a tier holds however few play: ranks `from` to `to`, and whether it is the top line, so
 *  nothing better is open to them. */
export interface TierFloor extends RankedTier {
  from: number;
  to: number;
  top: boolean;
}

/** The lines with a least number of places, best first, each holding the ranks past the line above's
 *  (spec/08, Overall tiers). A line whose least adds no rank is left out. */
export function tierFloors(cutoffs: readonly TierCutoff[]): TierFloor[] {
  const floors: TierFloor[] = [];
  let held = 0;
  cutoffs.forEach(({ tier, division, atLeast }, i) => {
    if (atLeast === undefined || atLeast <= held) return;
    floors.push({ tier, division, from: held + 1, to: atLeast, top: i === 0 });
    held = atLeast;
  });
  return floors;
}

/** A deadline's day with its date, and its time, apart (plate.md, rule 8): `Wed 30 Dec` and `7:45am`. */
export function deadlineIn(instant: string | number, zone: string): { day: string; time: string } {
  return { day: momentIn(instant, zone, { time: false }), time: momentIn(instant, zone, { day: false }) };
}

/** The weeks whose deadline is still to come; every week once none is. */
export function deadlinesAhead({ deadlines, now }: Pick<HelpData, "deadlines" | "now">) {
  const ahead = deadlines?.filter(({ deadline }) => new Date(deadline).getTime() > now);
  return ahead?.length ? ahead : deadlines;
}

/** The cut-offs as Ranks draws them, Iron first (approved/help/, What binds 12). */
export const tiersUp = (cutoffs: readonly TierCutoff[]): TierRow[] => tierRows(cutoffs).reverse();
