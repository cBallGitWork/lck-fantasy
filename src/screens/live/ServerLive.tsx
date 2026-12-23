import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, LoadingPage, NoSuchPage, useDeadline } from "../../parts";
import { PATHS, SCREEN_NAME } from "../../paths";
import { shownWeek, type ShownWeek, type ToCome } from "../../server/liveWeek";
import type { MyPoints, MyWeek } from "../../server/myPoints";
import { useClock } from "../../server/useClock";
import { useShownWeek } from "../../server/useShownWeek";
import { useWeekFigures, type WeekFigures } from "../../server/weekFigures";
import { IDLE_STREAMS } from "./fixtures";
import { LiveDown, LiveIdle, LiveNow } from "./Live";
import { lastBug, liveBug, nextSeries, onStage, panelOf } from "./server";
import type { Picker } from "./types";
import { WORDS } from "./words";

/** Live on the server (spec/12, Live): the manager's own latest week beside the series being played, moving with
 *  each reading. The streams are the made-up list until an admin keeps them. */
export function ServerLive({ picker }: { picker: Picker }) {
  const mine = useQuery(api.gameweeks.myPoints.myWeekPoints, REGION_SEASON);
  const games = useShownWeek(mine?.week);
  const figures = useWeekFigures(mine?.week);
  if (!mine) return <LoadingPage page="live" />;
  if (!mine.week) return <NoSuchPage screen="live" active="live" account={mine.teamName} title={WORDS.noPoints} go={{ to: PATHS.pickTeam }} word={SCREEN_NAME.pickTeam} />;
  if (!games || figures === undefined) return <LoadingPage page="live" />;
  const stage = onStage(games);
  if (!stage?.live) return <Waiting mine={mine} week={mine.week} games={games} figures={figures} picker={picker} />;
  const Page = stage.live.down ? LiveDown : LiveNow;
  return <Page account={mine.teamName} bug={liveBug(stage, stage.live.game, mine.week)} panel={panelOf(mine.week, games, figures)} picker={picker} />;
}

/** Nothing live: the countdown to the next series, which may be the next gameweek's. */
function Waiting({ mine, week, games, figures, picker }: { mine: MyPoints; week: MyWeek; games: ShownWeek; figures: WeekFigures | null; picker: Picker }) {
  const [inWeek] = games.toCome;
  const after = useQuery(api.gameweeks.liveWeek.weekSchedule, inWeek ? "skip" : { ...REGION_SEASON, gameweek: week.gameweek + 1 });
  const next = inWeek ?? (after && shownWeek({ final: false, series: [] }, [], after, week.rules.bestGames).toCome[0]);
  const now = useClock(mine.simNow);
  useTicks(next, now);
  const zone = browserZone();
  const last = onStage(games);
  return (
    <LiveIdle
      account={mine.teamName}
      next={next && nextSeries(next, inWeek && week, zone, now())}
      last={last && lastBug(last, week, zone)}
      panel={panelOf(week, games, figures)}
      picker={{ ...picker, streams: IDLE_STREAMS }}
    />
  );
}

/** Draws the page again each minute until the next series starts. */
function useTicks(next: ToCome | undefined, now: () => number) {
  useDeadline({ at: new Date(next?.startsAt ?? 0).toISOString(), local: "", countdown: "" }, null, now);
}
