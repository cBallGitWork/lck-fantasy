// Your leagues as the server reads them (convex/leagues/page.ts's myLeagues), each with its season table
// (standings.ts's leagueStandings): the names, your row and Overall's tier, which Leagues and Points share.
import { useQueries } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";
import type { MyLeague } from "../../convex/leagues/page";
import type { ProfileLeague } from "../../convex/profile/page";
import type { Standings, StandingsLeague, StandingsRow } from "../../convex/leagues/standings";
import { overallTier, type Tier } from "../../convex/leagues/tiers";
import { REGION_SEASON, SEASON_DATA, TIER_CUTOFFS } from "../../shared/region";
import type { SplitStanding } from "../parts/display/TierMark";
import { LEAGUE_NAME } from "../parts/words";

/** A league's season table: none where the server has none, undefined while it loads. */
type SeasonTable = Standings | null | undefined;

/** A league as a list names it: yours, or another manager's on their page. */
type Listed = Pick<MyLeague, "id">;

const NO_LEAGUES: readonly MyLeague[] = [];

/** A read that failed is logged and reads as still to come, so a page shows no rank rather than a wrong one. */
function tableRead(read: unknown, league: string): SeasonTable {
  if (!(read instanceof Error)) return read as SeasonTable;
  console.error(`League ${league}'s table didn't load:`, read);
  return undefined;
}

/** Each league's season table, by its id. */
export function useSeasonTables(leagues: readonly Listed[] = NO_LEAGUES): (league: string) => SeasonTable {
  // `useQueries` resubscribes whenever its object is a new one, so it is made once per list (#575).
  const queries = useMemo(
    () => Object.fromEntries(leagues.map(({ id }) => [id, { query: api.leagues.standings.leagueStandings, args: { ...REGION_SEASON, league: id } }])),
    [leagues],
  );
  const reads = useQueries(queries);
  return (league) => tableRead(reads[league], league);
}

/** What a season says of its splits: their names, and each gameweek's. */
type SeasonSplits = { splits: readonly { number: number; name: string }[]; gameweeks: readonly { number: number; split: number }[] };

/** The split whose rank stands beside Overall's: the one `week`, the last with points, is in. None in the season's
 *  first, where the two ranks are the same (spec/08, Overall tiers). */
export function splitBeside(week: number | null | undefined, { splits, gameweeks }: SeasonSplits = SEASON_DATA) {
  const played = gameweeks.find(({ number }) => number === week)?.split;
  const first = Math.min(...splits.map(({ number }) => number));
  return played === first ? undefined : splits.find(({ number }) => number === played);
}

/** The manager's rank in the split being played, out of everyone in it, never Legend's or Rise's alone; none in the
 *  first split, or before it loads. */
export function useSplitStanding(leagues: readonly MyLeague[] = NO_LEAGUES, tableOf: (league: string) => SeasonTable): SplitStanding | undefined {
  const overall = leagues.find(({ kind }) => kind === "overall")?.id;
  const split = splitBeside(overall === undefined ? undefined : tableOf(overall)?.week);
  const number = split?.number;
  const queries = useMemo(
    () => (overall === undefined || number === undefined ? {} : { [overall]: { query: api.leagues.standings.leagueStandings, args: { ...REGION_SEASON, league: overall, split: number, group: "all" as const } } }),
    [overall, number],
  );
  const reads = useQueries(queries);
  if (overall === undefined || split === undefined) return undefined;
  const mine = myRow(tableRead(reads[overall], overall));
  return mine && { name: split.name, rank: mine.rank, move: mine.move };
}

/** A league's name as a page shows it: Overall, the country, `T1 supporters`, or a private league's own. */
export function leagueName(league: MyLeague | StandingsLeague | ProfileLeague): string {
  switch (league.kind) {
    case "overall":
      return LEAGUE_NAME.overall;
    case "country":
      return league.country;
    case "team":
      return LEAGUE_NAME.supporters(league.team);
    case "private":
      return league.name;
  }
}

/** Overall's tier for a row of its whole season table of `managers`; Unranked with no row, or until that
 *  manager's first gameweek is final (spec/08, Overall tiers). */
export const tierOf = (row: Pick<StandingsRow, "rank" | "hasTier"> | undefined, managers: number): Tier =>
  overallTier(row?.hasTier ? row.rank : null, managers, TIER_CUTOFFS);

/** Your row on a league's season table, or none before you hold a rank there. */
export const myRow = (table: SeasonTable) => table?.rows.find((row) => row.mine);

/** A manager's row on a league's season table, by their entry. */
export const rowOf = (table: SeasonTable, entry: string) => table?.rows.find((row) => row.entry === entry);
