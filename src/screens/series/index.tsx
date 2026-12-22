import { useParams } from "@tanstack/react-router";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage, ownOf, useDevState } from "../../parts";
import { PATHS } from "../../paths";
import { SERIES_BY_ID, SERIES_VIEWS } from "./fixtures";
import { SeriesPage } from "./SeriesPage";
import { WORDS } from "./words";

/** The route `/series/$seriesId`, fed by the made-up data at the preview's moment until the backend wires it (#36). `?state=series` opens T1 v DK final, the picture's, in dev. */
export function SeriesScreen() {
  const { seriesId } = useParams({ strict: false });
  const view = useDevState({ series: SERIES_VIEWS.final }) ?? (seriesId === undefined ? undefined : ownOf(SERIES_BY_ID, seriesId));
  if (!view)
    return <NoSuchPage screen="series" active="hub" account={SIGNED_IN} title={WORDS.noSuchSeries} go={{ to: PATHS.hub }} word={WORDS.hub} />;
  return <SeriesPage view={view} account={SIGNED_IN} />;
}
