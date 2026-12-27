// A page error in a manager's browser, reported to the server and stored as an admin alert (#620), so
// a broken page reaches the admin and isn't lost in someone's console. Anyone can report one, so each
// is cut short and the reports an hour are capped.
import { v } from "convex/values";
import { mutation, type MutationCtx } from "../_generated/server";
import { MS_PER_HOUR } from "../../shared/time";
import { raiseAlert, type AlertHome } from "./alerts";
import { now } from "./clock";

/** Where a page error belongs: no competition, so a region of its own, emailing at most once a day,
 *  its day read in UTC, no league's zone, as a site may hold the LEC alone (#1018). */
export const PAGE_ERROR_HOME: AlertHome = { region: "site", timeZone: "UTC" };
/** Page errors stored in any hour; past it they are dropped until the hour moves on. A broken page
 *  every manager opens says so in its first few, so more is noise and writes. */
export const PAGE_ERRORS_PER_HOUR = 20;
/** The longest error and page kept, in characters: enough for a message and a route, never a dump. */
export const MAX_ERROR_LENGTH = 500;
export const MAX_PAGE_LENGTH = 200;

const cut = (text: string, length: number) => (text.length > length ? `${text.slice(0, length - 1)}…` : text);

/** Whether a page error is stored: not past the hour's cap, nor the same error on the same page
 *  already reported within the hour. */
async function worthStoring(ctx: MutationCtx, at: number, message: string, page: string): Promise<boolean> {
  const lastHour = await ctx.db
    .query("alerts")
    .withIndex("by_kind_at", (q) => q.eq("kind", "pageError").gt("at", at - MS_PER_HOUR))
    .take(PAGE_ERRORS_PER_HOUR);
  return lastHour.length < PAGE_ERRORS_PER_HOUR && !lastHour.some((row) => row.message === message && row.names[0] === page);
}

/** A browser reports a page error: the page it was on and the error's text. */
export const reportPageError = mutation({
  args: { page: v.string(), error: v.string() },
  handler: async (ctx, args) => {
    const page = cut(args.page, MAX_PAGE_LENGTH);
    const message = cut(args.error, MAX_ERROR_LENGTH);
    if (!(await worthStoring(ctx, await now(ctx), message, page))) return;
    await raiseAlert(ctx, { kind: "pageError", message, names: [page] }, PAGE_ERROR_HOME);
  },
});
