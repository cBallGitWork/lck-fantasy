// What runs on a schedule, with no one pressing anything.
import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Settled stats (spec/11, Final): each hour checks which seasons in play are due, each by its own
// `settled.fetchEveryHours` (convex/outbound/settledStats.ts).
crons.hourly("settled stats", { minuteUTC: 0 }, internal.outbound.settledStats.fetchDueSeasons);

export default crons;
