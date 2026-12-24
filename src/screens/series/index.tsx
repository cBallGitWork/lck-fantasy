import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, ownOf, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesPage } from "./SeriesPage";
import { ServerSeries } from "./ServerSeries";
import type { SeriesView } from "./types";
import { WORDS } from "./words";

/** The picture's Player stats tab (1440-stats.png), Mid's row opened as the phone's picture draws it (390-stats.png). */
const STATS_PICTURE = { view: SERIES_VIEWS.final, openOn: WORDS.playerStats, openRow: "mid" } as const;

/** The route `/series/$seriesId`, off the server, or the made-up data at the preview's moment where there is none. In dev `?state=series` opens T1 v DK final, the picture's, and `?state=stats` its Player stats tab. */
export function SeriesScreen() {
  const { seriesId } = useParams({ strict: false });
  const dev = useDevState<{ view: SeriesView } & Partial<typeof STATS_PICTURE>>({ series: { view: SERIES_VIEWS.final }, stats: STATS_PICTURE });
  if (dev === undefined && seriesId !== undefined && import.meta.env.VITE_CONVEX_URL) return <ServerSeries id={seriesId} />;
  const view = dev?.view ?? (seriesId === undefined ? undefined : ownOf(SERIES_BY_ID, seriesId));
  if (!view)
    return <NoSuchPage screen="series" active="hub" account={SIGNED_IN} title={WORDS.noSuchSeries} go={{ to: PATHS.hub }} word={WORDS.hub} />;
  return <SeriesPage view={view} account={SIGNED_IN} openOn={dev?.openOn} openRow={dev?.openRow} />;
}
