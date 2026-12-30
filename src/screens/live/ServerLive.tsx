import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { PlayingWeek } from "../../../convex/gameweeks/myPoints";
import { REGION_SEASON } from "../../../shared/region";
import { LoadingPage, NoSuchPage, useZone } from "../../parts";
import { PATHS, SCREEN_NAME } from "../../paths";
import { shownWeek, type ShownWeek } from "../../server/liveWeek";
import type { MyPoints } from "../../server/myPoints";
import { useClock, useTicks } from "../../server/useClock";
import { useShownWeek } from "../../server/useShownWeek";
import { useWeekFigures } from "../../server/weekFigures";
import { withLive } from "../../fixtures/streams";
import { useStreamList } from "../../server/streams";
import { LiveDown, LiveIdle, LiveNow } from "./Live";
import { lastBug, liveBug, nextSeries, nextToCome, onStage, panelOf } from "./server";
import type { Panel, Picker, PickerOf } from "./types";
import { WORDS } from "./words";

/** Live on the server (spec/12, Live): the manager's own latest week beside the series being played, moving with
 *  each reading. Before their first deadline it is the region's week being played, with No points yet in the panel's
 *  place (#1059). The streams are those an admin keeps, every one live while the series is (Craig, 27 Dec 2026). */
export function ServerLive({ pickerOf }: { pickerOf: PickerOf }) {
  const mine = useQuery(api.gameweeks.myPoints.myWeekPoints, REGION_SEASON);
  const week = mine && (mine.week ?? mine.playing);
  const games = useShownWeek(week);
  const figures = useWeekFigures(mine?.week);
  const streams = useStreamList();
  const zone = useZone();
  if (!mine) return <LoadingPage page="live" />;
  if (!week) return <NoSuchPage screen="live" active="live" account={mine.teamName} title={WORDS.noPoints} go={{ to: PATHS.pickTeam }} word={SCREEN_NAME.pickTeam} />;
  if (!games || (mine.week && figures === undefined) || !streams) return <LoadingPage page="live" />;
  const panel = mine.week && panelOf(mine.week, games, figures ?? null, zone);
  const stage = onStage(games);
  if (!stage?.live) return <Waiting mine={mine} week={week} games={games} panel={panel} picker={pickerOf(withLive(streams, false))} />;
  const Page = stage.live.down ? LiveDown : LiveNow;
  return <Page account={mine.teamName} bug={liveBug(stage, stage.live.game, week)} panel={panel} picker={pickerOf(withLive(streams, true))} />;
}

/** Nothing live: the countdown to the next series, which may be the next gameweek's. */
function Waiting({ mine, week, games, panel, picker }: { mine: MyPoints; week: PlayingWeek; games: ShownWeek; panel: Panel | null; picker: Picker }) {
  const now = useClock(mine.simNow);
  const inWeek = nextToCome(games, now());
  const after = useQuery(api.gameweeks.liveWeek.weekSchedule, inWeek ? "skip" : { ...REGION_SEASON, gameweek: week.gameweek + 1 });
  const next = inWeek ?? (after && nextToCome(shownWeek({ final: false, series: [] }, [], after, week.rules.bestGames), now()));
  useTicks(next?.startsAt, now);
  const zone = useZone();
  const last = onStage(games);
  return <LiveIdle account={mine.teamName} next={next && nextSeries(next, inWeek && week, zone, now())} last={last && lastBug(last, week, zone)} panel={panel} picker={picker} />;
}
