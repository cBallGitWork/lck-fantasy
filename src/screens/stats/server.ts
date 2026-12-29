// The server's season as Stats' list (spec/12, Stats). Pure, so it is tested without a deployment.
import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { pickKey } from "../../../convex/squads/squad";
import { WON_PER_M } from "../../../shared/money";
import { sum, weekOfSeason } from "../../parts";
import { RIFT_SLOT_OF } from "../../rift";
import { pageId } from "../../server/week";
import type { Captains } from "./CaptainsTab";
import { linesFor, PLAYERS, SEASON, type StatsRow, type StatsView } from "./stats";
import { WORDS } from "./words";

/** A gameweek's span in the address: `week-3`. */
const spanOf = (gameweek: number) => `week-${gameweek}`;

/** Span's choices: the season, then each week with a game counted. */
export const spansOf = ({ weeks }: SeasonStats) => [{ value: SEASON, label: WORDS.season }, ...weeks.map(({ gameweek }) => ({ value: spanOf(gameweek), label: weekOfSeason(gameweek) }))];

/** The list a view's tab and span hold, the dearest first where a sort ties; `mine` is your squad, by `pickKey`. */
export function statsRowsOf(season: SeasonStats, { tab, span }: Pick<StatsView, "tab" | "span">, mine: ReadonlySet<string>): StatsRow[] {
  const weeks = season.weeks.filter(({ gameweek }) => span === SEASON || span === spanOf(gameweek)).map(({ picks }) => new Map(picks.map((pick) => [pick.key, pick])));
  return season.picks
    .filter((pick) => (pick.role === "coach") === (tab !== PLAYERS))
    .sort((a, b) => (b.won ?? 0) - (a.won ?? 0))
    .map((pick) => {
      const key = pickKey(pick);
      const played = weeks.flatMap((week) => week.get(key) ?? []);
      const total = (of: (one: (typeof played)[number]) => number) => sum(played.map(of));
      const won = total((one) => one.seriesWon ?? 0);
      return {
        id: pageId(pick),
        name: pick.name,
        team: pick.teamId,
        role: RIFT_SLOT_OF[pick.role],
        priceM: pick.won === null ? null : pick.won / WON_PER_M,
        moveM: pick.move / WON_PER_M,
        ownedPct: pick.owned === null ? null : Math.round(pick.owned * 100),
        points: total((one) => one.points),
        games: total((one) => one.games),
        mine: mine.has(key),
        lines: Object.fromEntries(linesFor(tab).map(({ key: line }) => [line, total((one) => one.lines[line] ?? 0)])),
        ...(tab !== PLAYERS && { series: [won, total((one) => one.series) - won] as const }),
        ...(pick.nationality !== undefined && { nationality: pick.nationality }),
      };
    });
}


/** The Captains tab's read (convex/leagues/tierPicksStore.ts). */
type TierPicksRead = FunctionReturnType<typeof api.leagues.tierPicksStore.tierPicksOf>;

/** A Captain's handle; he is always a player, so a row with none is broken data, never a blank on the page. */
function handleOf({ team, handle }: { team: string; handle?: string | null }): string {
  if (!handle) throw new Error(`A tier's Captain from ${team} has no handle`);
  return handle;
}

/** The last counted week's Captains and buffs by tier; null before the first count (spec/08). */
export const captainsOf = (read: NonNullable<TierPicksRead> | null): Captains | null =>
  read && {
    week: read.gameweek,
    picks: read.rows.map(({ tier, captain, buff }) => ({
      tier,
      captain: captain && { player: { team: captain.team, id: handleOf(captain), name: captain.name }, share: captain.share },
      buff,
      mine: tier === read.mine,
    })),
  };
