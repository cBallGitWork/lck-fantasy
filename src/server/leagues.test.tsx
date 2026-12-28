// @vitest-environment node
// The split's rank beside Overall's (spec/08, Overall tiers), on a season with two splits: the simulated 2026.
import { afterEach, describe, expect, test, vi } from "vitest";
import type { MyLeague } from "../../convex/leagues/page";
import type { StandingsRow } from "../../convex/leagues/standings";
import type { TablePage } from "../../convex/leagues/tablePage";
import season2026 from "../../data/lck/2026/season-2026.json";
import { html } from "../testing/render";
import { splitBeside, useSplitStanding } from "./leagues";

const server = vi.hoisted(() => ({ asked: [] as unknown[], read: undefined as unknown }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQueries: (queries: Record<string, { args: unknown }>) => {
    server.asked.push(...Object.values(queries).map(({ args }) => args));
    return Object.fromEntries(Object.keys(queries).map((id) => [id, server.read]));
  },
}));
vi.mock("../../shared/region", async (actual) => ({ ...(await actual<typeof import("../../shared/region")>()), SEASON_DATA: season2026 }));

const weekOf = (split: number) => season2026.gameweeks.find((one) => one.split === split)!.number;
const OVERALL = { id: "overall", kind: "overall", size: 50 } as unknown as MyLeague;
const row = { rank: 4, move: 2, mine: true } as StandingsRow;
const table = (week: number | null, rows: StandingsRow[] = [row]): TablePage => ({ league: { kind: "overall" }, week, rows, size: 50, runs: [] });

/** What the hook gives a page, with Overall's season table counted up to `week`. */
function standing(week: number | null) {
  let got: unknown;
  const Page = () => {
    got = useSplitStanding([OVERALL], () => table(week));
    return null;
  };
  html(<Page />);
  return got;
}

afterEach(() => {
  server.asked = [];
  server.read = undefined;
  vi.restoreAllMocks();
});

describe("the split beside Overall", () => {
  test("none in the season's first split, whose ranks are Overall's own, nor before any week has points", () => {
    expect(splitBeside(weekOf(1))).toBeUndefined();
    expect(splitBeside(null)).toBeUndefined();
    expect(splitBeside(undefined)).toBeUndefined();
  });

  test("the second split's from its first week with points", () => {
    expect(splitBeside(weekOf(2) - 1)).toBeUndefined();
    expect(splitBeside(weekOf(2))).toEqual({ number: 2, name: "Split 2" });
  });

  test("a closed test as split 1, the LCK Cup, is left out: none in it or in split 2, the first past the wipe, and split 3's beside (#1063)", () => {
    const season = {
      splits: [{ number: 1, name: "LCK Cup", closedTest: true }, { number: 2, name: "Split 1" }, { number: 3, name: "Split 2" }],
      gameweeks: [1, 2, 3].map((split) => ({ number: split, split })),
    };
    expect(splitBeside(1, season)).toBeUndefined();
    expect(splitBeside(2, season)).toBeUndefined();
    expect(splitBeside(3, season)).toEqual({ number: 3, name: "Split 2" });
  });

  test("your rank there is read from the split's whole table, never Legend's or Rise's", () => {
    server.read = table(weekOf(2));
    expect(standing(weekOf(2))).toEqual({ name: "Split 2", rank: 4, move: 2 });
    expect(server.asked).toEqual([expect.objectContaining({ league: "overall", split: 2, group: "all" })]);
  });

  test("in the first split nothing is read", () => {
    expect(standing(weekOf(1))).toBeUndefined();
    expect(server.asked).toEqual([]);
  });

  test("no rank while it loads, without a row of yours, or when it fails, which is logged", () => {
    expect(standing(weekOf(2))).toBeUndefined();
    server.read = table(weekOf(2), []);
    expect(standing(weekOf(2))).toBeUndefined();
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    server.read = new Error("down");
    expect(standing(weekOf(2))).toBeUndefined();
    expect(logged).toHaveBeenCalled();
  });
});
