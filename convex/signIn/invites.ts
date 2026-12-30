// Personal invites to the closed tests (spec/10, The road to launch, step 2): while a season's sign-up
// isn't open, only an account with an invite Craig made signs up. One invite is one person, who may
// then play every region's test. Codes are made the way private leagues' are (convex/leagues).
import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { internalMutation, internalQuery, type MutationCtx } from "../_generated/server";
import { joinCode, normalCode } from "../leagues/membership";
import { inviteLink } from "../../shared/invite";
import inviteData from "../../data/invites.json";

/** How many invites Craig can make, across every region: data/invites.json, which he raises. */
export const INVITE_CAP: number = inviteData.cap;

/** Whether only an invited account signs up to `season`, as in a closed test: its `signUpOpen` is false. Save team
 *  admits by it, and the front door reads it, so a visitor with no invite isn't shown picking (spec/09, #1352). */
export const isInviteOnly = (season: { settings: { signUpOpen?: boolean } }): boolean => season.settings.signUpOpen === false;

/** Why a closed test turns a sign-up away: no invite, a code that isn't one, or one someone else
 *  signed up with. */
export type InviteRefusal = { rule: "closed" } | { rule: "noInvite"; code: string } | { rule: "inviteUsed" };

/** Why `account` can't sign up while sign-up is closed, given the invite it already holds, if any,
 *  and the one its link carries; null when it can. */
function inviteRefusal(account: string, held: Doc<"invites"> | null, code: string | undefined, linked: Doc<"invites"> | null): InviteRefusal | null {
  if (held !== null) return null;
  if (code === undefined || code.trim() === "") return { rule: "closed" };
  if (linked === null) return { rule: "noInvite", code };
  if (linked.used !== undefined && linked.used.account !== account) return { rule: "inviteUsed" };
  return null;
}

/** The sign-up check for a closed test: lets `account` in, claiming its link's invite on first use,
 *  or says why not. Run inside Save team, so a refused Save claims nothing. */
export async function admit(ctx: MutationCtx, account: string, code: string | undefined, at: number): Promise<InviteRefusal | null> {
  const held = await inviteOf(ctx, account);
  const linked = code === undefined ? null : await inviteByCode(ctx, normalCode(code));
  const refusal = inviteRefusal(account, held, code, linked);
  if (refusal === null && held === null && linked !== null) await ctx.db.patch(linked._id, { used: { account, at } });
  return refusal;
}

/** Delete account unties the invite `account` signed up with, so its link works again for the same person
 *  on a new account and no account id is left on it (#1180). */
export async function freeInvite(ctx: MutationCtx, account: string): Promise<void> {
  const held = await inviteOf(ctx, account);
  if (held !== null) await ctx.db.patch(held._id, { used: undefined });
}

/** The personal link for `code`, on this deployment's own site (ARCHITECTURE.md, Deploys: `SITE_URL`). */
function linkFor(code: string): string {
  const site = process.env.SITE_URL;
  if (!site) throw new Error("SITE_URL is empty: set it to the site's address on this deployment, so an invite's link can be written.");
  return inviteLink(site, code);
}

/** Craig makes an invite for one person and sends them its link. Refused past the cap. */
export const makeInvite = internalMutation({
  args: { for: v.string() },
  handler: async (ctx, args) => {
    const made = (await ctx.db.query("invites").collect()).length;
    if (made >= INVITE_CAP) throw new Error(`All ${INVITE_CAP} invites are made; raise the cap in data/invites.json.`);
    let code: string;
    do code = joinCode("", Math.random);
    while ((await inviteByCode(ctx, code)) !== null);
    await ctx.db.insert("invites", { code, for: args.for.trim() });
    return { code, link: linkFor(code) };
  },
});

/** Every invite, oldest first: who it is for, its link, and when it was used, if it has been. */
export const invites = internalQuery({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query("invites").collect()).map((invite) => ({ for: invite.for, link: linkFor(invite.code), usedAt: invite.used?.at ?? null })),
});

/** The invite `account` signed up with, if any. */
const inviteOf = (ctx: MutationCtx, account: string) => ctx.db.query("invites").withIndex("by_account", (q) => q.eq("used.account", account)).first();

const inviteByCode = (ctx: MutationCtx, code: string) => ctx.db.query("invites").withIndex("by_code", (q) => q.eq("code", code)).unique();
