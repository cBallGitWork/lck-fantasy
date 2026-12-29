// The server's own clock (Convex crons): what runs with nobody pressing anything.
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

/** How often lolesports.com's league pages are read for new series and series now over: a series is
 *  listed days before it starts, so a quarter-hour finds each in time, and stops an unplayed game soon after. */
const SCHEDULE_READ_MINUTES = 15;

/** How often passed deadlines are checked for a price move still to run: the move lands within
 *  a minute or so of a deadline, inside the window transfers stay locked after it (spec/03, After a deadline). */
const DEADLINE_CHECK_MINUTES = 1;

/** How often open gameweeks are checked for a series now final: ranks move about 3 hours after it ends
 *  (spec/11, What moves when), so a few minutes more is soon enough. */
const WEEK_CHECK_MINUTES = 5;

/** How often games being read are checked for a read that died (#1173): a minute, the feed's own pace. */
const LOST_READ_CHECK_MINUTES = 1;

const crons = cronJobs();

crons.interval("read the league schedules", { minutes: SCHEDULE_READ_MINUTES }, internal.outbound.schedulePage.readSchedules);
crons.interval("move prices at each deadline", { minutes: DEADLINE_CHECK_MINUTES }, internal.squads.priceMoveStore.watchDeadlines);
crons.interval("finish gameweeks", { minutes: WEEK_CHECK_MINUTES }, internal.gameweeks.finishWeek.watchWeeks);
crons.interval("read live games again after a lost read", { minutes: LOST_READ_CHECK_MINUTES }, internal.feeds.live.readLostGames);

// Settled stats (spec/11, Final): each hour checks which seasons in play are due, each by its own
// `settled.fetchEveryHours` (convex/outbound/settledStats.ts).
crons.hourly("settled stats", { minuteUTC: 0 }, internal.outbound.settledStats.fetchDueSeasons);

export default crons;
