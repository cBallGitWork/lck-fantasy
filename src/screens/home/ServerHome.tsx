import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { api } from "../../../convex/_generated/api";
import { REGION_SEASON } from "../../../shared/region";
import { withLive } from "../../fixtures/streams";
import { useNewsList } from "../../server/news";
import { useStreamList } from "../../server/streams";
import { browserZone, LoadingPage } from "../../parts";
import { useBetweenSplits } from "../../server/betweenSplits";
import { useLeagueRanks, useSplitStanding } from "../../server/leagues";
import { useClock, useTicks } from "../../server/useClock";
import { useShownWeek } from "../../server/useShownWeek";
import { useWeekFigures } from "../../server/weekFigures";
import { useServerCheers } from "../following/useServerCheers";
import { useServerFollowing } from "../following/useServerFollowing";
import { keptSquad } from "../pick-team-signed-out/keptSquad";
import type { HomeCheering } from "./columns";
import { homeOf } from "./server";
import { keptStream } from "./stream";
import type { HomeData } from "./types";

/** Home on the server (spec/12, Home; #817): the manager's own team, week, leagues and next deadline, moving with each
 *  reading of a live series. The streams are those an admin keeps, every one live while the series is. */
export function ServerHome({ children }: { children: (data: HomeData, cheering: HomeCheering) => ReactNode }) {
  const own = useQuery(api.gameweeks.homeFacts.homeFacts, REGION_SEASON);
  // Every manager's Home shares this one read: a save to the open week re-runs it, not each manager's own (#1204).
  const everyone = useQuery(api.gameweeks.allManagers.allManagers, REGION_SEASON);
  const facts = own && everyone && { ...own, ...everyone };
  const mine = useQuery(api.gameweeks.myPoints.myWeekPoints, REGION_SEASON);
  // With no week of their own yet, the region's being played, for its live series (#1059).
  const games = useShownWeek(mine && (mine.week ?? mine.playing));
  const figures = useWeekFigures(mine?.week);
  const open = useQuery(api.squads.weekStore.myWeek, REGION_SEASON);
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, open ? { ...REGION_SEASON, gameweek: open.gameweek } : "skip");
  const market = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  const leagues = useQuery(api.leagues.page.myLeagues, REGION_SEASON);
  const tableOf = useLeagueRanks(leagues?.leagues);
  const overallSplit = useSplitStanding(leagues?.leagues, tableOf);
  const between = useBetweenSplits(browserZone());
  const following = useServerFollowing({ before: false });
  const picker = useServerCheers();
  const streams = useStreamList();
  const news = useNewsList();
  const now = useClock(facts?.simNow ?? null);
  useTicks(open?.deadline, now);
  useTicks(open?.transfers.opensAt ?? undefined, now);

  if (!facts || !mine || open === undefined || market === undefined || leagues === undefined || between === undefined || !following || !streams || !news) return <LoadingPage page="home" />;
  if (open !== null && schedule === undefined) return <LoadingPage page="home" />;
  if ((mine.week ?? mine.playing) && !games) return <LoadingPage page="home" />;
  if (mine.week !== null && figures === undefined) return <LoadingPage page="home" />;
  return children(
    homeOf({
      facts,
      played: mine.week && games && figures !== undefined ? { week: mine.week, games, figures } : null,
      playing: !mine.week && mine.playing && games ? { gameweek: mine.playing.gameweek, games } : null,
      open: open && schedule ? { week: open, schedule } : null,
      onSale: market?.picks ?? [],
      ...(open?.startsAnew && { kept: keptSquad() }),
      leagues: leagues?.leagues ?? [],
      tableOf,
      overallSplit,
      between,
      following,
      streams,
      news,
      pickedStream: keptStream(withLive(streams, true)),
      now: now(),
      zone: browserZone(),
    }),
    { sent: following.sent, onCheer: picker.open, sheet: picker.sheetOn(following) },
  );
}
