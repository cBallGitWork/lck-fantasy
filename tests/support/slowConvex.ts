import type { Page } from "@playwright/test";

/** The deployment the app under test is pointed at: no such place, its socket answered by `slowConvex` alone. */
export const SLOW_CONVEX_URL = "https://slow.convex.cloud";

/** What the made-up server says to a query, by its path (`gameweeks/weekStats:seasonStats`) and its arguments. */
export type Answers = (query: string, args: Record<string, unknown>) => unknown;

interface Message {
  type: string;
  baseVersion: number;
  newVersion: number;
  modifications: { type: "Add" | "Remove"; queryId: number; udfPath: string; args: Record<string, unknown>[] }[];
}

/** Where Convex Auth keeps a sign-in in the browser for this deployment: its token, and what it asks a new one with. */
const [TOKEN_KEY, REFRESH_KEY] = ["JWT", "RefreshToken"].map((what) => `__convexAuth${what}_${SLOW_CONVEX_URL.replace(/[^a-zA-Z0-9]/g, "")}`);

/** A made-up token of a manager's sign-in: only its times are read in the browser, and nothing checks who signed it. */
function madeUpToken(): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const iat = Math.floor(Date.now() / 1000);
  return `${part({ alg: "none" })}.${part({ sub: "manager", iat, exp: iat + 3600 })}.x`;
}

/** Opens the page signed in, by the token a sign-in leaves in the browser. */
export async function signedIn(page: Page): Promise<void> {
  const token = madeUpToken();
  await page.addInitScript((kept) => kept.forEach(([key, value]) => localStorage.setItem(key!, value!)), [[TOKEN_KEY, token], [REFRESH_KEY, "x"]]);
  await page.route(`${SLOW_CONVEX_URL}/api/action`, (route) => route.fulfill({ json: { status: "success", value: { tokens: { token, refreshToken: "x" } }, logLines: [] }, headers: { "access-control-allow-origin": "*" } }));
}

/** The server's clock as Convex sends it: a count in eight bytes, the smallest first, in base64. */
const stamp = (n: number) => {
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64LE(BigInt(n));
  return bytes.toString("base64");
};

/**
 * Answers a page's Convex socket in place of a deployment, `after()` ms late each time, so a test sees what a slow server
 * shows. It speaks only what a page needs: its queries and who is signed in. Gives back every query asked, in order.
 */
export async function slowConvex(page: Page, answers: Answers, after: () => number): Promise<string[]> {
  const asked: string[] = [];
  await page.routeWebSocket(/\/sync$/, (socket) => {
    let at = { querySet: 0, identity: 0, ts: stamp(0) };
    let clock = 0;
    const move = (to: Partial<typeof at>, modifications: unknown[]) =>
      setTimeout(() => {
        const endVersion = { ...at, ...to, ts: stamp((clock += 1)) };
        socket.send(JSON.stringify({ type: "Transition", startVersion: at, endVersion, modifications }));
        at = endVersion;
      }, after());
    socket.onMessage((raw) => {
      const message = JSON.parse(String(raw)) as Message;
      if (message.type === "Authenticate") move({ identity: message.baseVersion + 1 }, []);
      if (message.type !== "ModifyQuerySet") return;
      const added = message.modifications.filter((change) => change.type === "Add");
      asked.push(...added.map((change) => change.udfPath));
      move(
        { querySet: message.newVersion },
        added.map(({ queryId, udfPath, args }) => ({ type: "QueryUpdated", queryId, value: answers(udfPath, args[0] ?? {}), logLines: [], journal: null })),
      );
    });
  });
  return asked;
}
