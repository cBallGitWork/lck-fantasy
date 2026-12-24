import { useQuery } from "convex/react";
import { useMemo } from "react";
import { api } from "../../convex/_generated/api";
import { REGION_SEASON } from "../../shared/region";
import { shownWeek, type PlayedGames, type ShownWeek } from "./liveWeek";

const NONE_PLAYED: PlayedGames = { final: false, series: [] };

/** A gameweek's series as they stand, its live games moving with each reading; undefined until every read is in,
 *  or with no `week` to ask for. A final week has nothing live, so its games alone are read; one whose deadline
 *  is still to come has none played. */
export function useShownWeek(week: { gameweek: number; rules: { bestGames: number } } | null | undefined): ShownWeek | undefined {
  const args = week ? { ...REGION_SEASON, gameweek: week.gameweek } : "skip";
  const best = week?.rules.bestGames;
  const played = useQuery(api.gameweeks.myPoints.playedGames, args);
  const open = args !== "skip" && played !== undefined && !played?.final ? args : "skip";
  const reading = useQuery(api.gameweeks.liveWeek.liveGames, open === "skip" ? open : { ...open, finished: false });
  const read = useQuery(api.gameweeks.liveWeek.liveGames, open === "skip" ? open : { ...open, finished: true });
  const schedule = useQuery(api.gameweeks.liveWeek.weekSchedule, open);
  return useMemo(() => {
    if (played === undefined || best === undefined) return undefined;
    if (played?.final) return shownWeek(played, [], [], best);
    return reading && read && schedule && shownWeek(played ?? NONE_PLAYED, [...read, ...reading], schedule, best);
  }, [played, reading, read, schedule, best]);
}
