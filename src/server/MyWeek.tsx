import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import type { ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import type { WeekSeries } from "../../convex/gameweeks/liveWeek";
import { REGION_SEASON } from "../../shared/region";
import { browserZone, LoadingPage, SeasonOver } from "../parts";
import { BreakWeek } from "./BreakWeek";
import { useBetweenSplits } from "./betweenSplits";
import { useClock } from "./useClock";
import type { ServerWeek } from "./week";

type Market = NonNullable<FunctionReturnType<typeof api.signIn.frontDoor.frontDoor>>;

/** What a squad page is drawn from on the server. */
interface MyWeekRead {
  week: ServerWeek;
  /** Everyone on sale, and the teams. */
  market: Pick<Market, "picks" | "teams">;
  /** The open week's series. */
  schedule: readonly WeekSeries[];
  /** The clock, in ms: the real one, or the sim's on the sim. */
  now: () => number;
  /** The manager's zone. */
  zone: string;
}

const NOTHING_ON_SALE: MyWeekRead["market"] = { picks: [], teams: [] };

/**
 * A squad page on the server (spec/12, Pick Team and Transfers): the manager's own open week and the players on
 * sale for it, with the week's series. It shows what the server holds now, a save made on another page included.
 * Between the splits it is the break's page (spec/03). Loading until all three are read, and the season's end once every deadline has passed.
 */
export function MyWeek({ page, hangul, children }: { page: "pickTeam" | "transfers"; hangul?: string; children: (read: MyWeekRead) => ReactNode }) {
  const between = useBetweenSplits(browserZone());
  const week = useQuery(api.squads.weekStore.myWeek, REGION_SEASON);
  const market = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, week ? { ...REGION_SEASON, gameweek: week.gameweek } : "skip");
  const simNow = week?.simNow ?? null;
  const now = useClock(simNow);
  if (between === undefined) return <LoadingPage page={page} />;
  if (between !== null) return <BreakWeek page={page} between={between} />;
  if (week === undefined || market === undefined) return <LoadingPage page={page} />;
  if (week === null) return <SeasonOver page={page} hangul={hangul} />;
  if (schedule === undefined) return <LoadingPage page={page} />;
  return children({ week, market: market ?? NOTHING_ON_SALE, schedule, now, zone: browserZone() });
}
