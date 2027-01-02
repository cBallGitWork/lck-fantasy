import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { LoadingPage, NoSuchPage, useSignIn, useZone } from "../../parts";
import { PATHS } from "../../paths";
import { cardFinds, heldKeys } from "../../server/card";
import { seriesAt } from "../../server/liveWeek";
import { useShownWeek } from "../../server/useShownWeek";
import { useWeekFigures } from "../../server/weekFigures";
import { SeriesPage } from "./SeriesPage";
import { viewOf } from "./server";
import { WORDS } from "./words";

/** A series on the server (spec/12, Series page), moving with each reading while it is live. Open to a visitor,
 *  who has no points of their own in it. */
export function ServerSeries({ id }: { id: string }) {
  const { signedIn } = useSignIn();
  const zone = useZone();
  const place = useQuery(api.gameweeks.seriesPage.seriesPlace, { ...REGION_SEASON, series: id });
  const market = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  const team = useQuery(api.gameweeks.myPoints.myWeekPoints, signedIn && place ? { ...REGION_SEASON, gameweek: place.gameweek } : "skip");
  // Before the week's deadline no team is fixed for it, so the one held now says who is yours.
  const unfixed = team !== undefined && team !== null && team.week === null;
  const open = useQuery(api.squads.weekStore.myWeek, unfixed ? REGION_SEASON : "skip");
  const week = useShownWeek(place);
  const figures = useWeekFigures(place);
  // Who has a card, so a name links only to one that finds him (#1280).
  const stats = useQuery(api.gameweeks.weekStats.seasonStats, REGION_SEASON);
  const account = team?.teamName ?? null;
  const loading = place === undefined || (place !== null && (market === undefined || stats === undefined || week === undefined || figures === undefined || (signedIn && team === undefined) || (unfixed && open === undefined)));
  if (loading) return <LoadingPage page="series" account={account} />;
  const series = place && week && figures !== undefined && seriesAt(week, place.teams, place.startsAt);
  if (!series) return <NoSuchPage screen="series" active="hub" account={account} title={WORDS.noSuchSeries} go={{ to: PATHS.hub }} word={WORDS.hub} />;
  return <SeriesPage view={viewOf(series, { place, week, figures, mine: team?.week ?? null, held: heldKeys(open ?? null), onSale: market?.picks ?? [], zone, hasCard: cardFinds(stats ?? null) })} account={account} />;
}
