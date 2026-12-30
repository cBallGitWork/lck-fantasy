// Reading lolesports.com's league pages (spec/11, Live): each competition's latest season's page,
// fetched and read by convex/feeds/schedulePage.ts, its series handed to convex/feeds/schedule.ts. A
// page that can't be fetched or read is handed over too, so an admin hears of it.
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { isSim } from "../admin/clock";
import { errorText } from "../helpers";
import { readSchedulePage } from "../feeds/schedulePage";
import { MS_PER_SECOND } from "../../shared/time";
import { fetchOk } from "./fetchOk";
import { JOB_CHECKS, watchedJob } from "./healthchecks";

/** A league's page on lolesports.com, by its slug: its schedule carries each game's feed id. */
export const LEAGUE_PAGE = "https://lolesports.com/en-US/leagues/";
/** How long a page may take before it counts as unread, so one hung page holds up no other. */
const PAGE_TIMEOUT_MS = 30 * MS_PER_SECOND;

export const readSchedules = internalAction({
  args: {},
  handler: (ctx) =>
    watchedJob(JOB_CHECKS.scheduleRead, async () => {
      // The sim reads no page: Next day starts its replays (convex/feeds/replay.ts).
      if (isSim()) return;
      for (const { competition, year, leagueSlug } of await ctx.runQuery(internal.feeds.schedule.schedulesToRead, {})) {
        const page = LEAGUE_PAGE + encodeURIComponent(leagueSlug);
        try {
          const response = await fetchOk(page, "the page", PAGE_TIMEOUT_MS);
          const series = readSchedulePage(await response.text(), leagueSlug);
          await ctx.runMutation(internal.feeds.schedule.storeSchedule, { competition, year, series });
          await ctx.runMutation(internal.feeds.schedule.scheduleRead, { page });
        } catch (e) {
          await ctx.runMutation(internal.feeds.schedule.scheduleUnread, { competition, year, page, error: errorText(e) });
        }
      }
    }),
});
