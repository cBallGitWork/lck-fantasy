// Your leagues as the server reads them (convex/leagues/page.ts's myLeagues), each with your row on its season table
// (tablePage.ts's leagueTablePage, or on Points still standings.ts's whole leagueStandings): the names, your row and
// Overall's tier, which Leagues, Home, profiles and Points share.
import { useQueries } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import type { MyLeague } from "../../convex/leagues/page";
import type { ProfileLeague } from "../../convex/profile/page";
import type { Standings, StandingsLeague, StandingsRow } from "../../convex/leagues/standings";
import type { TablePage } from "../../convex/leagues/tablePage";
import { overallTier, type Tier } from "../../convex/leagues/tiers";
import { REGION_SEASON, SEASON_DATA, TIER_CUTOFFS } from "../../shared/region";
import type { SplitStanding } from "../parts/display/TierMark";
import { LEAGUE_NAME, type SeasonSplits } from "../parts/words";

/** A league's season table: none where the server has none, undefined while it loads. */
type SeasonTable = Standings | null | undefined;

/** A league's season table as a rank reads it: your row alone, and the size it is ranked out of. */
type RankTable = TablePage | null | undefined;

/** A league as a list names it: yours, or another manager's on their page, `entry` the manager whose row is read with
 *  yours; `season` where it is another region's. */
type Listed = Pick<MyLeague, "id"> & { season?: typeof REGION_SEASON; entry?: string };

const NO_LEAGUES: readonly MyLeague[] = [];

/** A read that failed is logged and reads as still to come, so a page shows no rank rather than a wrong one. */
function tableRead<Table>(read: unknown, league: string): Table | undefined {
  if (!(read instanceof Error)) return read as Table;
  console.error(`League ${league}'s table didn't load:`, read);
  return undefined;
}

/** Each league's season table read whole, by its id: Points' alone, until it reads ranks as the other pages do (#762). */
export function useSeasonTables(leagues: readonly Listed[] = NO_LEAGUES): (league: string) => SeasonTable {
  // `useQueries` resubscribes whenever its object is a new one, so it is made once per list (#575).
  const queries = useMemo(
    () => Object.fromEntries(leagues.map(({ id, season = REGION_SEASON }) => [id, { query: api.leagues.standings.leagueStandings, args: { ...season, league: id } }])),
    [leagues],
  );
  const reads = useQueries(queries);
  return (league) => tableRead<SeasonTable>(reads[league], league);
}

/** Each league's season table as your rank reads it, by its id: your row, and `entry`'s where the list names one, with
 *  its size, never the table's rows. */
export function useLeagueRanks(leagues: readonly Listed[] = NO_LEAGUES): (league: string) => RankTable {
  // Made once per list, as `useSeasonTables`'s.
  const queries = useMemo(
    () =>
      Object.fromEntries(
        leagues.map(({ id, season = REGION_SEASON, entry }) => [id, { query: api.leagues.tablePage.leagueTablePage, args: { ...season, league: id, ...(entry && { entry: entry as Id<"entries"> }) } }]),
      ),
    [leagues],
  );
  const reads = useQueries(queries);
  return (league) => tableRead<RankTable>(reads[league], league);
}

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
    () => (overall === undefined || number === undefined ? {} : { [overall]: { query: api.leagues.tablePage.leagueTablePage, args: { ...REGION_SEASON, league: overall, split: number, group: "all" as const } } }),
    [overall, number],
  );
  const reads = useQueries(queries);
  if (overall === undefined || split === undefined) return undefined;
  const mine = myRow(tableRead<RankTable>(reads[overall], overall));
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

/** Overall's tier for a row of its whole season table of `managers`, on the region's `cutoffs`; Unranked with no row, or
 *  until that manager's first gameweek is final (spec/08, Overall tiers). */
export const tierOf = (row: Pick<StandingsRow, "rank" | "hasTier"> | undefined, managers: number, cutoffs = TIER_CUTOFFS): Tier =>
  overallTier(row?.hasTier ? row.rank : null, managers, cutoffs);

/** Your row on a league's season table, or none before you hold a rank there. */
export const myRow = (table: SeasonTable) => table?.rows.find((row) => row.mine);

/** A manager's row on a league's season table, by their entry. */
export const rowOf = (table: SeasonTable, entry: string) => table?.rows.find((row) => row.entry === entry);
