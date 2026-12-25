import type { ComponentProps } from "react";
import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, ownOf, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesPage } from "./SeriesPage";
import { ServerSeries } from "./ServerSeries";
import type { SeriesView } from "./types";
import { WORDS } from "./words";

/** The picture's two tabs: Player stats with Mid's row opened (1440.png), and Events (1440-events.png). */
const PICTURES = { series: { view: SERIES_VIEWS.final, openRow: "mid" }, events: { view: SERIES_VIEWS.final, openOn: "Events" } } as const;

/** The route `/series/$seriesId`, off the server, or the made-up data at the preview's moment where there is none. In dev `?state=series` opens T1 v DK final, the picture's, and `?state=events` its Events tab. */
export function SeriesScreen() {
  const { seriesId } = useParams({ strict: false });
  const dev = useDevState<{ view: SeriesView } & Pick<ComponentProps<typeof SeriesPage>, "openOn" | "openRow">>(PICTURES);
  if (dev === undefined && seriesId !== undefined && import.meta.env.VITE_CONVEX_URL) return <ServerSeries id={seriesId} />;
  const view = dev?.view ?? (seriesId === undefined ? undefined : ownOf(SERIES_BY_ID, seriesId));
  if (!view)
    return <NoSuchPage screen="series" active="hub" account={SIGNED_IN} title={WORDS.noSuchSeries} go={{ to: PATHS.hub }} word={WORDS.hub} />;
  return <SeriesPage view={view} account={SIGNED_IN} openOn={dev?.openOn} openRow={dev?.openRow} />;
}
