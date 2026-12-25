import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { REGION_SEASON } from "../../shared/region";
import { LoadingPage } from "../parts";
import { leagueGo, PATHS } from "../paths";
import { BreakPage } from "../rift";
import type { ShownBreak } from "./betweenSplits";
import { myRow, tierOf, useSeasonTables } from "./leagues";

/** Pick Team or Transfers between the splits on the server: the manager's season so far beside the empty squad. */
export function BreakWeek({ page, between }: { page: "pickTeam" | "transfers"; between: ShownBreak }) {
  const facts = useQuery(api.gameweeks.homeFacts.homeFacts, REGION_SEASON);
  const leagues = useQuery(api.leagues.page.myLeagues, REGION_SEASON)?.leagues;
  const tableOf = useSeasonTables(leagues);
  if (!facts || leagues === undefined) return <LoadingPage page={page} />;
  const overall = leagues.find(({ kind }) => kind === "overall");
  const table = overall && tableOf(overall.id);
  const row = myRow(table);
  return (
    <BreakPage
      page={page}
      data={{
        account: facts.teamName,
        over: between.over,
        next: between.next,
        overall: { tier: tierOf(row, table?.rows.length ?? 0), rank: row?.rank ?? null, move: row?.move ?? null },
        overallGo: overall ? leagueGo(overall.id) : { to: PATHS.leagues },
        points: row?.total ?? null,
      }}
    />
  );
}
