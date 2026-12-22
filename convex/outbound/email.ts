// Email through Resend (ARCHITECTURE.md, Services). Its key and addresses are the deployment's
// settings, never code.
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import { errorText } from "../helpers";
import { MS_PER_MINUTE, MS_PER_SECOND } from "../../shared/time";

const RESEND_EMAILS = "https://api.resend.com/emails";
/** The deployment settings email needs: Resend's key, the admin's address and the sender's. */
export const EMAIL_SETTINGS = { key: "RESEND_API_KEY", admin: "ADMIN_EMAIL", from: "EMAIL_FROM" } as const;
/** An alert's email is sent this many times at most before it gives up (spec/11, Live: "a few times"). */
export const ALERT_EMAIL_TRIES = 3;
/** The wait before each try again, longer each time: 1 minute, then 2. */
export const ALERT_EMAIL_RETRY_MS = MS_PER_MINUTE;
/** How long Resend may take before a try counts as failed: under a minute, so every try and wait fits
 *  inside `ALERT_EMAIL_LOST_AFTER_MS`. */
const SEND_TIMEOUT_MS = 30 * MS_PER_SECOND;
/** How long an alert's email can still be being tried: every wait (1 + 2 minutes) and a step more for
 *  the tries themselves. One still `pending` after this was lost, its try cut off before it could say. */
export const ALERT_EMAIL_LOST_AFTER_MS = (ALERT_EMAIL_RETRY_MS * ALERT_EMAIL_TRIES * (ALERT_EMAIL_TRIES + 1)) / 2;

function setting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`The deployment setting ${name} isn't set, so no email can be sent.`);
  return value;
}

/** One plain email to the admin. Throws when Resend refuses it or doesn't answer in time. Resend sends
 *  one email per `key` for 24 hours, so a try whose answer was lost is never sent twice
 *  (https://resend.com/docs/dashboard/emails/idempotency-keys). */
async function sendAdmin(key: string, subject: string, text: string): Promise<void> {
  const response = await fetch(RESEND_EMAILS, {
    method: "POST",
    headers: { Authorization: `Bearer ${setting(EMAIL_SETTINGS.key)}`, "Content-Type": "application/json", "Idempotency-Key": key },
    body: JSON.stringify({ from: setting(EMAIL_SETTINGS.from), to: setting(EMAIL_SETTINGS.admin), subject, text }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Resend refused the email (${response.status}): ${await response.text()}`);
}

/** An admin alert's email (convex/admin/alerts.ts). One that fails is tried again, `ALERT_EMAIL_TRIES`
 *  in all; each failure shows in Convex's logs, and the last marks it failed and throws. */
export const emailAdminAlert = internalAction({
  args: { alert: v.id("alerts"), attempt: v.number() },
  handler: async (ctx, { alert, attempt }) => {
    const email = await ctx.runQuery(internal.admin.alerts.alertEmail, { alert });
    try {
      await sendAdmin(alert, email.subject, email.text);
    } catch (e) {
      if (attempt >= ALERT_EMAIL_TRIES) {
        await ctx.runMutation(internal.admin.alerts.alertEmailEnded, { alert, email: "failed" });
        throw e;
      }
      console.error(`Alert ${alert}'s email, try ${attempt} of ${ALERT_EMAIL_TRIES}, failed: ${errorText(e)}`);
      await ctx.scheduler.runAfter(attempt * ALERT_EMAIL_RETRY_MS, internal.outbound.email.emailAdminAlert, { alert, attempt: attempt + 1 });
      return;
    }
    await ctx.runMutation(internal.admin.alerts.alertEmailEnded, { alert, email: "sent" });
  },
});
