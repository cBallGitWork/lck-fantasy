import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { Empty, LinkGo, PageFrame, rememberedView, rememberView, VIEW_KEYS, weekInPath, weekName } from "../../parts";
import { LATEST_WEEK, POINTS_WEEKS } from "./fixtures";
import { PointsPage } from "./PointsPage";
import { POINTS_VIEWS, type PointsView } from "./types";
import { WORDS } from "./words";

/** Points shares its view with Pick Team and Perfect game (spec/12). */
const keepView = (view: PointsView) => rememberView(VIEW_KEYS.board, view);

/** The week a path names: `/points` the latest, `/points/2` Week 2; undefined for any other. */
export const weekOf = (param: string | undefined) => weekInPath(param, POINTS_WEEKS, LATEST_WEEK);

/** The Points routes, `/points` and `/points/$week`, on made-up Weeks 1 to 3 until the backend feeds them. */
export function PointsScreen() {
  const { week: param } = useParams({ strict: false });
  const week = weekOf(param);
  const data = week === undefined ? undefined : POINTS_WEEKS.get(week);
  if (!data)
    return (
      <PageFrame screen="points" active="points" account={SIGNED_IN}>
        <Empty wholePage title={WORDS.noWeek}>
          <LinkGo go={{ to: PATHS.points }}>{weekName(LATEST_WEEK)}</LinkGo>
        </Empty>
      </PageFrame>
    );
  // Keyed by week, so stepping to another week closes the open player's card.
  return <PointsPage key={week} data={data} view={rememberedView(VIEW_KEYS.board, POINTS_VIEWS)} onView={keepView} />;
}
