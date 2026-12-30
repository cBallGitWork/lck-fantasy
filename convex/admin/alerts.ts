// Admin alerts (spec/11, Live; Craig, 19 Nov 2026, #401): what an admin must fix, such as the live feed
// going down or a test manager's points not matching. Each is a stored row on the admin's list, with
// its kind, what it names, and open until an admin closes it. The first of a region's match day also
// emails the admin through Resend, and later ones that day only add rows; an email that fails is tried
// again, and until one gets through, the day's later alerts try too (Craig, 9 Dec 2026).
import { v, type Infer } from "convex/values";
import { internal } from "../_generated/api";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import { requireAdmin } from "./access";
import { ALERT_KINDS, type AlertKind, type NewAlert } from "./alertKinds";
import { nextMidnight } from "../../shared/zone";
import { now } from "./clock";
import { literals } from "../helpers";
import type { Doc, Id } from "../_generated/dataModel";
import { ALERT_EMAIL_LOST_AFTER_MS } from "../outbound/email";

/** The email's subject: the message itself is its body. */
export const ALERT_SUBJECT = "Flol admin alert";
/** How many of the newest alerts the admin's list shows: an alert is one game's feed going down, so
 *  100 is weeks of them. Older rows stay in the `alerts` table, read in the Convex dashboard's data view. */
const LIST_LENGTH = 100;

/** Where an alert belongs: the region it emails once a day for, and the zone its match day is read
 *  in. A competition is one. */
export const alertHome = v.object({ region: v.string(), timeZone: v.string() });
export type AlertHome = Infer<typeof alertHome>;

/** The alerts of `region`'s match day ending at `matchDayEnd`. */
function sameDay(ctx: QueryCtx, region: string, matchDayEnd: number) {
  return ctx.db.query("alerts").withIndex("by_region_matchDayEnd", (q) => q.eq("region", region).eq("matchDayEnd", matchDayEnd));
}

/** Stores an alert, dated in its `home`'s zone: `raiseAlerts` for one. */
export const raiseAlert = (ctx: MutationCtx, alert: NewAlert, home: AlertHome): Promise<void> => raiseAlerts(ctx, [alert], home);

/** Stores each alert, dated in their `home`'s zone, the day's earlier ones read once for them all. The
 *  first emails the admin unless an email of that region's match day got through or is still being
 *  tried: one that failed every try, or was lost mid-try, leaves the next alert to. */
export async function raiseAlerts(ctx: MutationCtx, alerts: readonly NewAlert[], home: AlertHome): Promise<void> {
  if (alerts.length === 0) return;
  const at = await now(ctx);
  const matchDayEnd = nextMidnight(at, home.timeZone);
  const day = await sameDay(ctx, home.region, matchDayEnd).collect();
  const trying = (row: Doc<"alerts">) => row.email === "pending" && at - row.at < ALERT_EMAIL_LOST_AFTER_MS;
  let emails = !day.some((row) => row.email === "sent" || trying(row));
  for (const alert of alerts) {
    const id = await ctx.db.insert("alerts", { at, matchDayEnd, region: home.region, ...alert, ...(emails ? { email: "pending" as const } : {}) });
    if (emails) await ctx.scheduler.runAfter(0, internal.outbound.email.emailAdminAlert, { alert: id, attempt: 1 });
    // That email is being tried now, so the rest are rows only.
    emails = false;
  }
}

/** The email an alert sends. */
export const alertEmail = internalQuery({
  args: { alert: v.id("alerts") },
  handler: async (ctx, { alert }): Promise<{ subject: string; text: string }> => {
    const row = await ctx.db.get(alert);
    if (row === null) throw new Error(`Alert ${alert} is gone, so its email can't be sent.`);
    return { subject: ALERT_SUBJECT, text: row.message };
  },
});

/** How an alert's email ended: `sent`, so its region's match day emails no more, or `failed` on every
 *  try, so the day's next alert tries. */
export const alertEmailEnded = internalMutation({
  args: { alert: v.id("alerts"), email: literals(["sent", "failed"]) },
  handler: async (ctx, { alert, email }) => {
    await ctx.db.patch(alert, { email });
  },
});

/** Every alert no admin has closed yet. */
export const openAlerts = (ctx: QueryCtx): Promise<Doc<"alerts">[]> =>
  ctx.db.query("alerts").withIndex("by_closedAt", (q) => q.eq("closedAt", undefined)).collect();

/** Whether two alerts name the same things, compared name by name: a comma inside one is no break. */
const sameNames = (a: readonly string[], b: readonly string[]) => JSON.stringify(a) === JSON.stringify(b);

/** Whether an alert of `kind` naming `names` is still open: a fault that lasts is one row while it
 *  is, not one each time it is met. */
export async function hasOpenAlert(ctx: QueryCtx, kind: AlertKind, names: readonly string[]): Promise<boolean> {
  return (await openAlertsNaming(ctx, kind, names)).length > 0;
}

/** Closes each open alert of `kind` naming `names`, as the fault it tells of is gone: the next time it
 *  is met is a new row. */
export async function closeOpenAlerts(ctx: MutationCtx, kind: AlertKind, names: readonly string[]): Promise<void> {
  const at = await now(ctx);
  for (const { _id } of await openAlertsNaming(ctx, kind, names)) await ctx.db.patch(_id, { closedAt: at });
}

const openAlertsNaming = async (ctx: QueryCtx, kind: AlertKind, names: readonly string[]) =>
  (await openAlerts(ctx)).filter((alert) => alert.kind === kind && sameNames(alert.names, names));

/** Stores an alert unless one of its kind naming the same already stands: raised this region's match
 *  day when `scope` is "matchDay", or ever when "ever". Returns whether it raised one. */
export async function raiseAlertOnce(ctx: MutationCtx, alert: NewAlert, home: AlertHome, scope: "matchDay" | "ever"): Promise<boolean> {
  const earlier =
    scope === "matchDay"
      ? sameDay(ctx, home.region, nextMidnight(await now(ctx), home.timeZone))
      : ctx.db.query("alerts").withIndex("by_kind_at", (q) => q.eq("kind", alert.kind));
  for await (const row of earlier) {
    if (row.kind === alert.kind && sameNames(row.names, alert.names)) return false;
  }
  await raiseAlert(ctx, alert, home);
  return true;
}

/** `raiseAlertOnce` in a run of its own, scheduled by a module that can't import this one without
 *  a cycle through the sign-in, as convex/world/season.ts can't. */
export const raiseAlertOnceRun = internalMutation({
  args: { kind: literals(ALERT_KINDS), message: v.string(), names: v.array(v.string()), season: v.optional(v.id("seasons")), home: alertHome, scope: v.union(v.literal("matchDay"), v.literal("ever")) },
  handler: async (ctx, { home, scope, ...alert }) => {
    await raiseAlertOnce(ctx, alert, home, scope);
  },
});

/** An alert on the admin's list. */
export interface ListedAlert {
  id: string;
  at: number;
  kind: AlertKind;
  message: string;
  names: string[];
  open: boolean;
}

/** The admin's list: the newest alerts first. */
async function newestAlerts(ctx: QueryCtx): Promise<ListedAlert[]> {
  const rows = await ctx.db.query("alerts").order("desc").take(LIST_LENGTH);
  return rows.map(({ _id, at, kind, message, names, closedAt }) => ({ id: _id, at, kind, message, names, open: closedAt === undefined }));
}

/** The list on the admin section's Alerts tab, for a signed-in admin. */
export const alertList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return newestAlerts(ctx);
  },
});

/** An admin closes an alert once it is dealt with; closing it again changes nothing. */
export const closeAlert = mutation({
  args: { alert: v.id("alerts") },
  handler: async (ctx, { alert }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get(alert);
    if (row === null) throw new Error(`Alert ${alert} is gone.`);
    if (row.closedAt === undefined) await ctx.db.patch(alert, { closedAt: await now(ctx) });
  },
});

export type AlertCounts = Record<AlertKind, number>;

const noAlerts = () => Object.fromEntries(ALERT_KINDS.map((kind) => [kind, 0])) as AlertCounts;

/** Each kind's open alerts, counted, for the season report: the season's, and the site's own, which name
 *  no season. Another season's are in neither. */
export async function openAlertCounts(ctx: QueryCtx, season: Id<"seasons"> | undefined): Promise<{ season: AlertCounts; site: AlertCounts }> {
  const counts = { season: noAlerts(), site: noAlerts() };
  for (const alert of await openAlerts(ctx)) {
    if (alert.season === undefined) counts.site[alert.kind] += 1;
    else if (alert.season === season) counts.season[alert.kind] += 1;
  }
  return counts;
}

/** Every points mismatch raised in a season, open or closed, for its report. */
export async function mismatchCount(ctx: QueryCtx, season: Id<"seasons">): Promise<number> {
  return (await ctx.db.query("alerts").withIndex("by_season_kind", (q) => q.eq("season", season).eq("kind", "pointsMismatch")).collect()).length;
}
