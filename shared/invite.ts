// A personal invite's address (spec/10, The road to launch, step 2), in one home: the server writes the
// link Craig sends, and the router opens it.

/** An invite's path; its region's address, if any, goes in front. One invite is for every region, so its link names none. */
export const INVITE_PATH = "/invite/$code";

/** The whole link for `code` on `site` (`https://flol.gg`): `https://flol.gg/invite/GANK-4TQ1`. */
export const inviteLink = (site: string, code: string) => new URL(INVITE_PATH.replace("$code", encodeURIComponent(code)), site).href;
