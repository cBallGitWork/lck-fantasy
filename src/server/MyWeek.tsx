import { Navigate } from "@tanstack/react-router";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import type { WeekSeries } from "../../convex/gameweeks/liveWeek";
import type { SeasonStats } from "../../convex/gameweeks/weekStats";
import { REGION_SEASON } from "../../shared/region";
import { LoadingPage, SeasonOver, useZone } from "../parts";
import { PATHS } from "../paths";
import { BreakWeek } from "./BreakWeek";
import { useBetweenSplits } from "./betweenSplits";
import { useClock, useTicks } from "./useClock";
import { useMyWeek } from "./useMyWeek";
import { needsNewTeam, type OnSale, type ServerWeek } from "./week";

/** What a squad page is drawn from on the server. */
interface MyWeekRead {
  week: ServerWeek;
  /** Everyone on sale, or in the game in a locked last week, and the teams. */
  market: { picks: OnSale; teams: readonly { code: string }[] };
  /** The open week's series. */
  schedule: readonly WeekSeries[];
  /** Everyone's season, their figures; null with none stored. */
  stats: SeasonStats | null;
  /** The clock, in ms: the real one, or the sim's on the sim. */
  now: () => number;
  /** The manager's zone. */
  zone: string;
}

const NOTHING_ON_SALE: MyWeekRead["market"] = { picks: [], teams: [] };

/**
 * A squad page on the server (spec/12, Pick Team and Transfers): the manager's own open week and the players on
 * sale for it, with the week's series and everyone's figures. It shows what the server holds now, a save made on another page included.
 * Between the splits it is the break's page, and once transfers reopen the manager goes to Pick your squad until a team is saved for the new split (spec/03). After a
 * split's last deadline, with the next split's weeks not out yet, it is the locked team until the last series finishes, or the break's empty squad for a manager with no team that split. Loading until all are read, and the season's end once there is no such week.
 */
export function MyWeek({ page, children }: { page: "pickTeam" | "transfers"; children: (read: MyWeekRead) => ReactNode }) {
  const zone = useZone();
  const between = useBetweenSplits(zone);
  const { week, locked } = useMyWeek(REGION_SEASON);
  // With no team that split, its last days are the break's empty squad (spec/09; Craig, 30 Dec 2026).
  const lastDays = useBetweenSplits(zone, week === null ? "lastDays" : null);
  const onSale = useQuery(api.signIn.frontDoor.frontDoor, REGION_SEASON);
  // With every deadline passed nobody is on sale, so a locked week's names and prices are the teams' own.
  const rosters = useQuery(api.gameweeks.seasonSchedule.teamRosters, locked ? REGION_SEASON : "skip");
  const market = locked ? rosters && { picks: rosters.flatMap(({ picks }) => picks), teams: rosters.map(({ team }) => ({ code: team })) } : onSale;
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, week ? { ...REGION_SEASON, gameweek: week.gameweek } : "skip");
  const stats = useQuery(api.gameweeks.weekStats.seasonStats, REGION_SEASON);
  const simNow = week?.simNow ?? null;
  const now = useClock(simNow);
  // Drawn again as shut transfers open, for a page left open on them.
  useTicks(week?.transfers.opensAt ?? undefined, now);
  if (between === undefined) return <LoadingPage page={page} />;
  if (between !== null) return <BreakWeek page={page} between={between} />;
  if (week === undefined || market === undefined) return <LoadingPage page={page} />;
  if (week === null) return lastDays === undefined ? <LoadingPage page={page} /> : lastDays ? <BreakWeek page={page} between={lastDays} /> : <SeasonOver page={page} />;
  if (needsNewTeam(week, now())) return <Navigate to={PATHS.createTeam} replace />;
  if (schedule === undefined || stats === undefined) return <LoadingPage page={page} />;
  return children({ week, market: market ?? NOTHING_ON_SALE, schedule, stats, now, zone });
}
