// Reading lolesports.com's league pages (spec/11, Live): each competition's latest season's page,
// fetched and read by convex/feeds/schedulePage.ts, its series handed to convex/feeds/schedule.ts. A
// page that can't be fetched or read is handed over too, so an admin hears of it.
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { isSim } from "../admin/clock";
import { errorText } from "../helpers";
import { readSchedulePage } from "../feeds/schedulePage";

/** A league's page on lolesports.com, by its slug: its schedule carries each game's feed id. */
export const LEAGUE_PAGE = "https://lolesports.com/en-US/leagues/";

export const readSchedules = internalAction({
  args: {},
  handler: async (ctx) => {
    // The sim reads no page: Next day starts its replays (convex/feeds/replay.ts).
    if (isSim()) return;
    for (const { competition, year, leagueSlug } of await ctx.runQuery(internal.feeds.schedule.schedulesToRead, {})) {
      const page = LEAGUE_PAGE + encodeURIComponent(leagueSlug);
      try {
        const response = await fetch(page);
        if (!response.ok) throw new Error(`the page answered ${response.status}`);
        const series = readSchedulePage(await response.text(), leagueSlug);
        await ctx.runMutation(internal.feeds.schedule.storeSchedule, { competition, year, series });
      } catch (e) {
        await ctx.runMutation(internal.feeds.schedule.scheduleUnread, { competition, year, page, error: errorText(e) });
      }
    }
  },
});
