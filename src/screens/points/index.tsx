import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { NeedsTeam, NoSuchPage, useDevState, weekInPath, weekName } from "../../parts";
import { LATEST_WEEK, POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { ServerPoints } from "./ServerPoints";
import type { PointsData } from "./types";
import { WORDS } from "./words";

/** The week a path names: `/points` the latest, `/points/2` Week 2; undefined for any other. */
export const weekOf = (param: string | undefined) => weekInPath(param, POINTS_WEEKS, LATEST_WEEK);

/** The Points routes, `/points` and `/points/$week`: a manager with no team has no Points page, so goes to pick one (spec/12). */
export function PointsScreen() {
  return (
    <NeedsTeam page="points">
      {import.meta.env.VITE_CONVEX_URL ? <ServerPoints /> : <PointsWeek />}
    </NeedsTeam>
  );
}

/** What a week with no team saved for its split changes in a made-up one: only its Killers are left. */
const missed = ({ yourWeek }: PointsData): Partial<PointsData> => ({ total: 0, starters: [], bench: [], yourWeek: yourWeek.filter(({ label }) => label === "Killer"), hit: undefined, live: undefined });

/** The path's week on made-up Weeks 1 to 3, where there is no server; `?state=missed` one with no team, in dev. */
function PointsWeek() {
  const { week: param } = useParams({ strict: false });
  const week = weekOf(param);
  const dev = useDevState({ missed });
  const data = week === undefined ? undefined : POINTS_WEEKS.get(week);
  if (!data)
    return <NoSuchPage screen="points" active="points" account={SIGNED_IN} title={WORDS.noWeek} go={{ to: PATHS.points }} word={weekName(LATEST_WEEK)} />;
  // Keyed by week, so stepping to another week closes the open player's week.
  return <PointsPage key={week} data={{ ...data, ...dev?.(data) }} />;
}
