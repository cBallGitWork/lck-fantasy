// Healthchecks (docs/PIPELINE.md's account): each scheduled job pings its own check when it ends, so a
// job that stops running, or fails, emails Craig. The ping URL is the deployment's setting, never code.
import { errorText } from "../helpers";
import { MS_PER_SECOND } from "../../shared/time";

/** The deployment setting holding the project's ping URL (`https://hc-ping.com/<ping key>`), as the
 *  pipeline's secret is named. Unset, no job pings, so only the deployment it is set on is watched. */
export const HEALTHCHECKS_SETTING = "HEALTHCHECKS_PING_URL";
/** Each scheduled job's check, by its slug. `?create=1` makes the check on its first ping. */
export const JOB_CHECKS = {
  scheduleRead: "flol-schedule-read",
  settledStats: "flol-settled-stats",
  priceMoves: "flol-price-moves",
} as const;
/** How long a ping may take, so a slow Healthchecks holds up no job. */
const PING_TIMEOUT_MS = 10 * MS_PER_SECOND;

/** One ping, ok or failed with the reason. A ping that doesn't land is logged, never thrown: the job's
 *  own work has already happened, and Healthchecks emails when the pings stop. */
async function ping(slug: string, failure?: string) {
  const base = process.env[HEALTHCHECKS_SETTING];
  if (!base) return;
  const url = `${base}/${slug}${failure === undefined ? "" : "/fail"}?create=1`;
  try {
    const response = await fetch(url, { method: "POST", body: failure ?? "", signal: AbortSignal.timeout(PING_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Healthchecks answered ${response.status}`);
  } catch (e) {
    console.error(`The ${slug} ping didn't reach Healthchecks: ${errorText(e)}`);
  }
}

/** Runs a scheduled job and pings its check: ok when it ends, failed with the error when it throws,
 *  and the error is thrown on so Convex's logs show it too. */
export async function watchedJob<T>(slug: string, job: () => Promise<T>): Promise<T> {
  let result: T;
  try {
    result = await job();
  } catch (e) {
    await ping(slug, errorText(e));
    throw e;
  }
  await ping(slug);
  return result;
}
