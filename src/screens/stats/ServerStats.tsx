import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { pickKey, type Pick } from "../../../convex/squads/squad";
import { REGION_SEASON } from "../../../shared/region";
import { Loading, PageFrame, useSignIn, useZone } from "../../parts";
import { useClock } from "../../server/useClock";
import { weekFacts, type ServerWeek } from "../../server/week";
import { captainsOf, spansOf, statsRowsOf } from "./server";
import { CAPTAINS, type StatsView } from "./stats";
import { StatsPage, type StatsDeadline } from "./StatsPage";
import { useStatsView } from "./useStatsView";

/** A season not stored lists nobody. */
const NOBODY: SeasonStats = { picks: [], weeks: [] };

/** Stats on the server (spec/12, Stats), moving as each series is counted. Open to a visitor; a manager's own squad for
 *  the open week carries the dot. */
export function ServerStats() {
  const { signedIn } = useSignIn();
  const mine = signedIn ? REGION_SEASON : "skip";
  const season = useQuery(api.gameweeks.weekStats.seasonStats, REGION_SEASON);
  const team = useQuery(api.gameweeks.myPoints.myWeekPoints, mine);
  const week = useQuery(api.squads.weekStore.myWeek, mine);
  const account = team?.teamName ?? null;
  const now = useClock(week?.simNow ?? null);
  const zone = useZone();
  if (season === undefined || (signedIn && (team === undefined || week === undefined))) {
    return (
      <PageFrame screen="stats" active="stats" account={account}>
        <Loading />
      </PageFrame>
    );
  }
  return <Listed account={account} season={season ?? NOBODY} squad={new Set(week?.sells.map((pick) => pickKey(pick as Pick)))} due={week ? dueOf(week, now, zone) : undefined} />;
}

/** The head's deadline, from the week a manager's squad is read with; a visitor's head is the page's name alone. */
function dueOf(week: ServerWeek, now: () => number, zone: string): StatsDeadline {
  const { deadline, nextDeadline } = weekFacts(week, zone);
  return { deadline, next: nextDeadline, now };
}

function Listed({ account, season, squad, due }: { account: string | null; season: SeasonStats; squad: ReadonlySet<string>; due?: StatsDeadline }) {
  const spans = spansOf(season);
  const rowsOn = (view: StatsView) => statsRowsOf(season, view, squad);
  const { view, onChange } = useStatsView(spans, rowsOn);
  const picks = useQuery(api.leagues.tierPicksStore.tierPicksOf, view.tab === CAPTAINS ? REGION_SEASON : "skip");
  return <StatsPage account={account} view={view} rows={rowsOn(view)} spans={spans} due={due} captains={picks === undefined ? undefined : captainsOf(picks)} onChange={onChange} />;
}
