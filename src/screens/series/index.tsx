import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { Empty, LinkGo, PageFrame, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesPage } from "./SeriesPage";
import { WORDS } from "./words";

/** The route `/series/$seriesId`, fed by the made-up data at the preview's moment until the backend wires it (#36). `?state=series` opens T1 v DK final, the picture's, in dev. */
export function SeriesScreen() {
  const { seriesId } = useParams({ strict: false });
  const view = useDevState({ series: SERIES_VIEWS.final }) ?? (seriesId !== undefined && Object.hasOwn(SERIES_BY_ID, seriesId) ? SERIES_BY_ID[seriesId] : undefined);
  if (!view)
    return (
      <PageFrame screen="series" active="hub" account={SIGNED_IN}>
        <Empty wholePage title={WORDS.noSuchSeries}>
          <LinkGo go={{ to: PATHS.hub }}>{WORDS.hub}</LinkGo>
        </Empty>
      </PageFrame>
    );
  return <SeriesPage view={view} account={SIGNED_IN} />;
}
