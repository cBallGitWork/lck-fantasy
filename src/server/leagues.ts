// Your leagues as the server reads them (convex/leagues/page.ts's myLeagues), each with its season table
// (standings.ts's leagueStandings): the names, your row and Overall's tier, which Leagues and Points share.
import { useQueries } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";
import type { MyLeague } from "../../convex/leagues/page";
import type { Standings, StandingsLeague, StandingsRow } from "../../convex/leagues/standings";
import { overallTier, type Tier } from "../../convex/leagues/tiers";
import { REGION_SEASON, TIER_CUTOFFS } from "../../shared/region";
import { LEAGUE_NAME } from "../parts/words";

/** A league's season table: none where the server has none, undefined while it loads. */
type SeasonTable = Standings | null | undefined;

const NO_LEAGUES: readonly MyLeague[] = [];

/** Each league's season table, by its id. One that failed is logged and reads as still to come, so a page
 *  shows no rank rather than a wrong one. */
export function useSeasonTables(leagues: readonly MyLeague[] = NO_LEAGUES): (league: string) => SeasonTable {
  // `useQueries` resubscribes whenever its object is a new one, so it is made once per list (#575).
  const queries = useMemo(
    () => Object.fromEntries(leagues.map(({ id }) => [id, { query: api.leagues.standings.leagueStandings, args: { ...REGION_SEASON, league: id } }])),
    [leagues],
  );
  const reads = useQueries(queries);
  return (league) => {
    const read: unknown = reads[league];
    if (!(read instanceof Error)) return read as SeasonTable;
    console.error(`League ${league}'s table didn't load:`, read);
    return undefined;
  };
}

/** A league's name as a page shows it: Overall, the country, `T1 supporters`, or a private league's own. */
export function leagueName(league: MyLeague | StandingsLeague): string {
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
