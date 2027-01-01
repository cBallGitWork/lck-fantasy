// @vitest-environment node
// Price changes on a deployment (spec/12, Price changes): the server's weekly moves, never the made-up ones.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { PriceChanges } from "../../../convex/squads/priceChanges";
import { NO_SIGN_IN, NONE, RIOT_NOTICE } from "../../parts";
import { PATHS } from "../../paths";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { priceWeeksOf } from "./server";
import { WORDS as PARTS_WORDS } from "../../parts/words";
import { WORDS } from "./words";

const NONE_HELD = new Set<string>();
const AT = Date.UTC(2027, 0, 13, 10, 45);
const READ: PriceChanges = {
  current: 4,
  weeks: [
    { gameweek: 2, at: AT - 7 * 86_400_000, changes: [] },
    {
      gameweek: 4,
      at: AT,
      changes: [
        { id: "Bdd", teamId: "KT", role: "mid", name: "Bdd", was: 14_000_000, now: 14_500_000, owned: 0.456 },
        { id: "Guwon", teamId: "T1", role: "mid", name: "Guwon", was: 4_000_000, now: 4_200_000, owned: null },
        { id: "KT", teamId: "KT", role: "coach", name: "Score", was: 6_000_000, now: 5_500_000, owned: 0.1 },
      ],
    },
  ],
};

describe("the server's moves as the page's weeks", () => {
  test("each week's rises and falls, in m, set in your time; owned none before it is counted", () => {
    const weeks = priceWeeksOf(READ, new Set(["player:Bdd"]), "UTC");
    expect([...weeks.keys()]).toEqual([2, 4]);
    const week = weeks.get(4)!;
    expect(week.set).toEqual({ local: "Wed 13 Jan 10:45am" });
    expect(week.rises.map((row) => [row.id, row.wasM, row.nowM, row.ownedPct, row.mine])).toEqual([["bdd", 14, 14.5, 46, true], ["guwon", 4, 4.2, null, false]]);
    expect(week.falls).toMatchObject([{ id: "kt", name: "Score", role: "coach", team: "KT", nowM: 5.5 }]);
  });

  test("before the first move, the current week alone, with no moves and no time", () => {
    expect([...priceWeeksOf({ current: 3, weeks: [] }, NONE_HELD, "UTC")]).toEqual([[3, { week: 3, rises: [], falls: [] }]]);
  });
});

const server = vi.hoisted(() => ({ read: undefined as unknown, team: undefined as unknown, week: undefined as unknown, signedIn: false }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    return name.endsWith(":priceChanges") ? server.read : name.endsWith(":myWeek") ? server.week : server.team;
  },
}));
vi.mock("../../parts", async (actual) => ({ ...(await actual<typeof import("../../parts")>()), useSignIn: () => ({ ...NO_SIGN_IN, signedIn: server.signedIn }) }));

describe("the page", () => {
  beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
  afterAll(() => vi.unstubAllEnvs());
  beforeEach(() => Object.assign(server, { read: READ, team: undefined, week: undefined, signedIn: false }));
  const page = async (path: string = PATHS.priceChanges) => plain(await htmlAt(path));

  test("bare /price-changes opens the latest week's real moves, the biggest first, and none of the made-up ones", async () => {
    const out = await page();
    expectInOrder(out, ["Week 4 prices", "Rises", "Bdd", "46%", "Guwon", NONE, "Falls", "Score"]);
    expect(out).not.toContain("Faker");
  });

  test("‹ steps to the week before with prices; a week with none says so", async () => {
    expect(await htmlAt(PATHS.priceChanges)).toMatch(/<a[^>]*href="\/price-changes\/2"[^>]*>‹<\/a>/);
    expect(await page("/price-changes/2")).toContain(`Week 2 prices›${WORDS.noMoves}${RIOT_NOTICE}`);
    expect(await page("/price-changes/3")).toContain(WORDS.noWeek);
  });

  test("before the first move it says no prices have moved; loading shows no made-up move; no season has no moves", async () => {
    server.read = { current: 2, weeks: [] };
    const before = await page();
    expect(before).toContain(`‹Week 2 prices›${WORDS.noMovesYet}${RIOT_NOTICE}`);
    expect(before).not.toContain(WORDS.changed);
    server.read = undefined;
    expect(await page()).not.toContain("Faker");
    server.read = null;
    expect(await page()).toContain(WORDS.noMovesYet);
  });

  test("a manager's own squad stands first, marked yours, and their team name is on the page", async () => {
    Object.assign(server, { signedIn: true, team: { teamName: "TSM Fans" }, week: { sells: [{ id: "Bdd", teamId: "KT", role: "mid", won: 1 }] } });
    const out = await htmlAt(PATHS.priceChanges);
    expectInOrder(plain(out), ["TSM Fans", WORDS.yourPlayers, "Bdd", "Other rises", "Guwon", "Other falls", "Score"]);
    expect(out.split(`aria-label="${PARTS_WORDS.yourPlayer}"`).length - 1).toBe(1);
  });

  test("a visitor, and a manager with no squad yet, have no Your players band", async () => {
    expect(await page()).not.toContain(WORDS.yourPlayers);
    Object.assign(server, { signedIn: true, team: null, week: null });
    expect(await page()).not.toContain(WORDS.yourPlayers);
  });
});
