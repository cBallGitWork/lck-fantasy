import { useParams } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { LoadingPage, NoSuchPage, useZone, weekName } from "../../parts";
import { PATHS, SCREEN_NAME } from "../../paths";
import { keepView, keptView } from "../../rift";
import { useLeagueRanks, useSplitStanding } from "../../server/leagues";
import { useShownWeek } from "../../server/useShownWeek";
import { usePerfectRules, useWeekFigures } from "../../server/weekFigures";
import { PointsPage } from "./PointsPage";
import { dataOf, leaguesOf, namesFrom } from "./server";
import { WORDS } from "./words";

/** No season has one: an address that isn't a number asks for it, and is told it doesn't exist. */
const NO_WEEK = 0;

/**
 * Points on the server (spec/12): the manager's own squad for the path's week, the latest at a bare `/points`,
 * scored on the week's games, its live ones as they are read, with your rank in each league. Before the team's first deadline there are no points.
 */
export function ServerPoints() {
  const { week: param } = useParams({ strict: false });
  const asked = param === undefined ? undefined : /^\d+$/.test(param) ? Number(param) : NO_WEEK;
  const mine = useQuery(api.gameweeks.myPoints.myWeekPoints, { ...REGION_SEASON, gameweek: asked });
  const week = mine?.week;
  const games = useShownWeek(week);
  const figures = useWeekFigures(week);
  const perfectRules = usePerfectRules(week);
  const market = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  const leagues = useQuery(api.leagues.page.myLeagues, REGION_SEASON)?.leagues;
  const tableOf = useLeagueRanks(leagues);
  const overallSplit = useSplitStanding(leagues, tableOf);
  const zone = useZone();

  if (!mine) return <LoadingPage page="points" />;
  if (!mine.weeks) return <NoSuchPage screen="points" active="points" account={mine.teamName} title={WORDS.noPoints} go={{ to: PATHS.pickTeam }} word={SCREEN_NAME.pickTeam} />;
  if (!week) return <NoSuchPage screen="points" active="points" account={mine.teamName} title={WORDS.noWeek} go={{ to: PATHS.points }} word={weekName(mine.weeks.latest)} />;
  if (!games || figures === undefined || perfectRules === undefined || market === undefined) return <LoadingPage page="points" />;
  const data = { ...dataOf({ mine, week, weeks: mine.weeks, games, figures, perfectRules, nameOf: namesFrom(week, market?.picks ?? []), zone }), ...leaguesOf(leagues ?? [], tableOf), overallSplit };
  // Keyed by week, so stepping to another week closes the open player's week.
  return <PointsPage key={week.gameweek} data={data} view={keptView()} onView={keepView} />;
}
