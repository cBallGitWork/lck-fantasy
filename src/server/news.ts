// The region's news as an admin keeps it (spec/12, News): a pick's line for his card, and his Not starting flag with
// the day of the series it holds for, for the warnings on Home and Pick Team (Craig, 28 Dec 2026).
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { pickKey, type Pick } from "../../convex/squads/squad";
import type { StoredNews } from "../../convex/world/news";
import { isSame } from "../../shared/sameSeries";
import { REGION_SEASON } from "../../shared/region";
import { momentIn, NOT_STARTING, type PlayerNews } from "../parts";

/** The region's news, each flag gone once its series is played; undefined until read. */
export const useNewsList = (): StoredNews[] | undefined => useQuery(api.world.news.newsList, REGION_SEASON);

/** A pick's line, as his card shows it under the head; none with no news. */
export const newsLine = (news: readonly StoredNews[], pick: Pick): string | undefined => news.find(({ key }) => key === pickKey(pick))?.line;

/** A pick's flag where it holds for one of `series`, `Not starting` with the series' day in `zone`, `Wed`; none else. */
export function flagIn(news: readonly StoredNews[], pick: Pick, series: readonly { teams: readonly (string | null)[]; startsAt: number }[], zone: string): PlayerNews | undefined {
  const flag = news.find(({ key }) => key === pickKey(pick))?.flag;
  const flagged = flag && series.find(({ teams, startsAt }) => isSame({ teams, startedAt: startsAt }, { teams: flag.teams, startedAt: flag.startsAt }));
  return flagged && { flag: NOT_STARTING, note: momentIn(flagged.startsAt, zone, { time: false }) };
}
