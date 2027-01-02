// @vitest-environment node
// Compare on a deployment (#894): any two priced players, or two coaches, on their cards' figures, never the made-up four.
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { SeasonStats } from "../../../convex/gameweeks/weekStats";
import { NO_SIGN_IN, NONE } from "../../parts";
import { firstWeekWithoutLinePoints, reads, SCHEDULE, STATS, stored } from "../../server/card.fixture";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { searchRowsOf } from "./server";
import { WORDS } from "./words";

const server = vi.hoisted(() => ({ stats: undefined as unknown, series: {} as Record<string, unknown> }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: { key: string } | "skip") => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":seasonStats")) return server.stats;
    if (name.endsWith(":seasonSchedule")) return SCHEDULE;
    if (name.endsWith(":newsList")) return [];
    if (name.endsWith(":pickTransfers")) return null;
    return name.endsWith(":seasonSeries") ? server.series[args.key] : undefined;
  },
}));
vi.mock("../../server/useShownWeek", () => ({ useShownWeek: () => ({ final: true, series: [], toCome: [] }) }));
vi.mock("../../parts", async (actual) => ({ ...(await actual<typeof import("../../parts")>()), useSignIn: () => NO_SIGN_IN }));

const RYU = { ...STATS.picks.find((pick) => pick.role === "coach")!, id: "GEN", teamId: "GEN", name: "Ryu" };
const WITH_RYU: SeasonStats = { ...STATS, picks: [...STATS.picks, RYU] };
/** The sheet's board or search, its pinned row left out. */
const sheetAt = async (address: string) => {
  const out = await htmlAt(address);
  return plain(`<${out.slice(out.indexOf('class="compare"'))}`);
};

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => {
  server.stats = WITH_RYU;
  server.series = { "player:Faker": [stored("s1", 1, "KT", 12, null, ["Azir"])], "player:Chovy": [], "player:Bdd": [], "player:Zeus": [], "coach:T1": [], "coach:GEN": [] };
});

describe("the page off the server", () => {
  test("two players the address names, each on his card's figures, each line's points beside its name (#1021)", async () => {
    const out = await sheetAt("/compare/faker?with=zeus");
    expectInOrder(out, ["T1", "Mid", "Faker", "₩18.5m", "Season", "21", "1st of 3 mids", "v", "5", "1st of 1 tops", "T1", "Top", "Zeus", "₩10.0m", "Change"]);
    expectInOrder(out, ["40%", "Owned", "20%", "Last 3", "Next 3", "8", "1.6", "+7", "Kills", "0", "0.0", "0", "−2", "Deaths", "0"]);
  });

  test("a week stored before line points were reads a dash for every line's points", async () => {
    server.stats = firstWeekWithoutLinePoints(WITH_RYU);
    expectInOrder(await sheetAt("/compare/faker?with=zeus"), ["8", "1.6", NONE, "Kills", NONE, "0.0", "0"]);
  });

  test("a player with no game yet reads dashes, not 0, with no place", async () => {
    const out = await sheetAt("/compare/bdd?with=faker");
    expectInOrder(out, ["Bdd", "Season", NONE, "v", "21", "1st of 3 mids", NONE, "Owned", "40%"]);
  });

  test("a season with no series yet is a small dash, never one at the score's size; a score keeps its own (fireteam, F25)", async () => {
    const out = await htmlAt("/compare/bdd?with=faker");
    expect(out).toMatch(/compare__total--left compare__total--none">/);
    expect(out).toMatch(/compare__total--right">/);
  });

  test("with neither played yet there is no Last 3; with one of them played there is (fireteam, F25)", async () => {
    expect(await sheetAt("/compare/bdd?with=chovy")).not.toContain(WORDS.last3);
    expect(await sheetAt("/compare/bdd?with=faker")).toContain(WORDS.last3);
  });

  test("two coaches, by their teams' codes, the series lines scored", async () => {
    expectInOrder(await sheetAt("/compare/t1?with=gen"), ["kkOma", "v", "Ryu", "First tower", "+3", "Series win", "0", "−1", "Series loss", "0"]);
  });

  test("with no second named, or one he can't face, the search lists the season's own players", async () => {
    for (const address of ["/compare/faker", "/compare/faker?with=t1", "/compare/faker?with=faker", "/compare/faker?with=nobody"]) {
      const out = await sheetAt(address);
      expectInOrder(out, ["Faker", "v", "Mids", "Other roles ›", "GEN", "Chovy", "20", "KT", "Bdd", NONE]);
      expect(out).not.toContain("Zeka");
    }
  });

  test("an address naming nobody says so, with a way to Stats, never another's figures (Craig, 8 Dec 2026)", async () => {
    const out = plain(await htmlAt("/compare/nobody"));
    expectInOrder(out, [WORDS.noSuchPlayer, "Stats ›"]);
    expect(out).not.toContain("Faker");
  });

  test("while the season loads, neither a dash nor a name", async () => {
    server.stats = undefined;
    expect(plain(await htmlAt("/compare/faker"))).not.toMatch(/Faker|No such player/);
  });
});

test("the search holds everyone the season prices, by the one id every page uses", () => {
  expect(searchRowsOf(reads({ stats: WITH_RYU })).map(({ id, role, points }) => [id, role, points])).toEqual([["faker", "mid", 21], ["chovy", "mid", 20], ["bdd", "mid", null], ["zeus", "top", 5], ["t1", "coach", 8], ["gen", "coach", null]]);
});

test("each row of the search has his own team's next series, one being played left out; one who has left has none", () => {
  const gone = { ...STATS.picks[0]!, id: "Gone", name: "Gone", left: true as const };
  const rows = searchRowsOf(reads({ stats: { ...WITH_RYU, picks: [...WITH_RYU.picks, gone] } }));
  const next = (id: string) => rows.find((row) => row.id === id)!.next.map(({ day, opponent }) => [day, opponent]);
  expect(next("faker")).toEqual([["Wed 3 Feb", "HLE"]]);
  expect(next("zeus")).toEqual(next("faker"));
  expect(next("chovy")).toEqual([]);
  expect(next("gone")).toEqual([]);
});
