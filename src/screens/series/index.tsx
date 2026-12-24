import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, ownOf, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesPage } from "./SeriesPage";
import { ServerSeries } from "./ServerSeries";
import { WORDS } from "./words";

/** The route `/series/$seriesId`, off the server, or the made-up data at the preview's moment where there is none. `?state=series` opens T1 v DK final, the picture's, in dev. */
export function SeriesScreen() {
  const { seriesId } = useParams({ strict: false });
  const dev = useDevState({ series: SERIES_VIEWS.final });
  if (dev === undefined && seriesId !== undefined && import.meta.env.VITE_CONVEX_URL) return <ServerSeries id={seriesId} />;
  const view = dev ?? (seriesId === undefined ? undefined : ownOf(SERIES_BY_ID, seriesId));
  if (!view)
    return <NoSuchPage screen="series" active="hub" account={SIGNED_IN} title={WORDS.noSuchSeries} go={{ to: PATHS.hub }} word={WORDS.hub} />;
  return <SeriesPage view={view} account={SIGNED_IN} />;
}
