// @vitest-environment node
// Transfers on a deployment (spec/03, spec/12): the manager's own squad read from the server, what a confirm
// sends, and what the page says when a confirm or an Undo is refused.
import { ConvexError } from "convex/values";
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { MS_PER_HOUR, MS_PER_MINUTE } from "../../../shared/time";
import { ALREADY_UNLIMITED, NO_SIGN_IN, savedOrRefused, SEASON_OVER } from "../../parts";
import { BUY_SEARCH, PATHS, SELL_SEARCH } from "../../paths";
import type { Refusal, ServerWeek } from "../../server/week";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { bdd, cuzz, DEADLINE, faker, ON_SALE, SCHEDULE, siwoo, STATS, WEEK } from "../../testing/serverWeek";
import { keptStorage, stubStorage } from "../../testing/storage";
import { Confirmed } from "./Confirmed";
import { reviewBlock } from "./confirm";
import { listRows, NO_FILTERS } from "./list";
import { add, EMPTY_PLAN, remove } from "./plan";
import { dataOf, refusedLine, sentTransfers, type Asking } from "./server";
import { TransfersPage } from "./TransfersPage";
import { FAILED, WORDS } from "./words";

const server = vi.hoisted(() => ({ week: undefined as unknown, market: undefined as unknown, schedule: undefined as unknown, stats: undefined as unknown, hasTeam: true as boolean | undefined,
  rows: {
    last3: [{ opponent: "KT", points: 12 }, { opponent: "GEN", points: 9 }, { opponent: "DK", points: 6 }],
    next3: [{ opponent: "HLE", day: "Wed" }],
  } as unknown,
}));
/** A tapped player's series, as his full card reads them (useCard.ts): two played, the last being played, and one to come. */
vi.mock("../../server/CardSeries", () => ({ CardSeries: ({ children }: { children: (rows: unknown) => unknown }) => children(server.rows) }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    return name.endsWith(":hasTeam") ? server.hasTeam : /:(betweenSplits|lastDays)$/.test(name) ? null : name.endsWith(":myWeek") ? server.week : name.endsWith(":weekSchedule") ? server.schedule : name.endsWith(":seasonStats") ? server.stats : server.market;
  },
  useMutation: () => async () => null,
}));

const kingen = { id: "Kingen", teamId: "NS", role: "top" as const };
const showMaker = { id: "ShowMaker", teamId: "DK", role: "mid" as const };
const MARKET = {
  picks: [...ON_SALE, { ...kingen, won: 6_500_000, name: "Kingen" }, { ...showMaker, won: 20_000_000, name: "ShowMaker" }],
  teams: ["T1", "NS", "DK"].map((code) => ({ code })),
};
const ZONE = "Europe/London";
const read = (week: Partial<ServerWeek> = {}) => dataOf({ ...WEEK, ...week }, MARKET, { schedule: SCHEDULE, stats: STATS }, ZONE);
const withTransfers = (transfers: Partial<ServerWeek["transfers"]>) => ({ transfers: { ...WEEK.transfers, ...transfers } });
const data = read();
const listed = (id: string) => data.players.find((p) => p.id === id)!;
/** Siwoo sold for one bought into his place. */
const swapSiwoo = (id: string) => add(data.squad, remove(data.squad, EMPTY_PLAN, "flex").plan, listed(id), data.rules).plan;
const made = (at: string, ...pairs: [typeof siwoo, typeof siwoo][]) => ({
  at: Date.parse(at),
  limitless: false,
  transfers: pairs.map(([out, pickIn]) => ({ out: out!, in: pickIn!, outPrice: 1, inPrice: 1 })),
});

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
afterEach(() => vi.restoreAllMocks());
beforeEach(() => {
  stubStorage(keptStorage() as Storage);
  Object.assign(server, { week: WEEK, market: MARKET, schedule: SCHEDULE, stats: STATS, hasTeam: true });
});

describe("the page", () => {
  const page = async (path: string = PATHS.transfers) => plain(await htmlAt(path, { ...NO_SIGN_IN, signedIn: true }));

  test("shows the manager's squad, week and bank on the server's clock, and no made-up figure", async () => {
    const out = await page();
    expectInOrder(out, ["Week 4", "2d 0h 0m", "Budget₩0.5m", "Free transfers1", "Cost to confirm0", "₩9.0m", WORDS.noChanges]);
    expect(out).toContain("Sam's Nine");
    expect(out).toContain("Bidi");
    // Faker has points, so the list sorts by them, though Bidi has none yet (#678).
    expect(out).toContain("SortPoints");
    // The one Owned the server has given: Faker's, on his row in the list.
    expect(out.match(/\d+%/g)).toEqual(["40%"]);
    expect(out).not.toContain("kkOma");
  });

  test("who each player plays shows by day, the same in his row and in the list, a dash where his team has none", async () => {
    const out = await page();
    expect(out).toMatch(/T1 Faker\d\d\/\d\d v KT · \d\d\/\d\d v HLE₩[\d.]+m\d+ pts/);
    expect(out).toMatch(/DK Siwoo—₩[\d.]+m(\d+|—) pts/);
    const list = out.slice(out.indexOf("SortPoints"));
    expect(list).toMatch(/NS Kingen ₩6\.5m — — \d\d\/\d\d v BFX/);
    expect(list).toMatch(/DK ShowMaker ₩20\.0m — — —/);
  });

  test("opens from a card's Sell with him sold, and from its Buy with his role listed", async () => {
    expect(await page(`${PATHS.transfers}?${SELL_SEARCH}=siwoo`)).toMatch(/ReplacingClose ✕DK Siwoo/);
    const buying = await page(`${PATHS.transfers}?${BUY_SEARCH}=showmaker`);
    expect(buying).toContain("ShowMaker");
    expect(buying).not.toContain("Kingen");
  });

  test("the player picked to buy has his card filled, his series read as he is tapped", async () => {
    const out = await page(`${PATHS.transfers}?${BUY_SEARCH}=showmaker`);
    expectInOrder(out, ["DK ShowMaker", "Price₩20.0m", "Next 3HLE", "Full card ›", "Buy"]);
  });

  test("with no team it goes to pick one, while it loads it shows none, and at the season's end it says so", async () => {
    server.hasTeam = false;
    expect(await page()).not.toContain("Zeus");
    Object.assign(server, { hasTeam: true, week: undefined });
    expect(await page()).not.toContain("Zeus");
    Object.assign(server, { week: WEEK, schedule: undefined });
    expect(await page()).not.toContain("Zeus");
    server.week = null;
    expectInOrder(await page(), [SEASON_OVER.title, SEASON_OVER.line]);
  });
});

describe("the server's week as the page's", () => {
  test("each of the nine is at what he sells for, with what he cost and costs now, and the list at today's price", () => {
    expect(data.squad.find((p) => p.slot === "mid")).toEqual({ id: "faker", name: "Faker", team: "T1", role: "mid", priceWon: 9_000_000, stats: { points: 21, ownedPct: 40 }, slot: "mid", bought: { paidWon: 7_500_000, nowWon: 10_500_000 } });
    expect(listed("faker").priceWon).toBe(10_500_000);
    expect(data.squad.filter((p) => p.mark).map((p) => p.id)).toEqual(["ruler"]);
    expect(data.squad.find((p) => p.id === "cuzz")).toMatchObject({ name: "Cuzz", slot: "bench2" });
  });

  test("each one's strip holds his price's last move as his full card does (#837), none before it moves", () => {
    expect(data.cards).toEqual({
      faker: { priceMoveWon: 500_000 },
      bdd: {},
    });
    expect(dataOf(WEEK, MARKET, { schedule: SCHEDULE, stats: null }, ZONE).cards).toEqual({});
  });

  test("each team's opponents in the order played, on the manager's own days; none for a side not known yet", () => {
    expect(data.fixtures).toEqual({
      KT: [{ opponent: "T1", day: "Wed 20 Jan" }],
      T1: [{ opponent: "KT", day: "Wed 20 Jan" }, { opponent: "HLE", day: "Sat 23 Jan" }],
      NS: [{ opponent: "BFX", day: "Thu 21 Jan" }],
      BFX: [{ opponent: "NS", day: "Thu 21 Jan" }],
      HLE: [{ opponent: "T1", day: "Sat 23 Jan" }],
    });
  });

  test("the bank holds a stage's raise, and with the budget off nothing is over it", () => {
    expect(read({ bank: -4_000_000, rules: { ...WEEK.rules, raise: 10_000_000 } }).rules.bank).toBe(6_000_000);
    const off = read({ bank: null });
    expect(off.rules.bank).toBeNull();
    expect(reviewBlock(off.squad, swapSiwoo("showmaker"), off.rules)).toBeUndefined();
    expect(reviewBlock(data.squad, swapSiwoo("showmaker"), data.rules)).toBe(WORDS.overBudget);
    expect(text(<TransfersPage {...off} />)).toContain("BudgetNo limit");
  });

  test("each confirm shows the hit its own transfers took, the free ones going to the first made", () => {
    const confirms = [
      { confirm: 1, ...made("2027-01-18T18:02:00Z", [siwoo, kingen]) },
      { confirm: 2, ...made("2027-01-19T21:10:00Z", [faker, showMaker], [bdd, faker]) },
    ];
    // Two free: the first confirm's one, and one of the second's two.
    const paid = read(withTransfers({ freeLeft: 0, hits: 1, hit: 6, confirms }));
    expect(paid.confirms.map((c) => [c.id, c.local, c.hit])).toEqual([["1", "Mon 18 Jan 6:02pm", 0], ["2", "Tue 19 Jan 9:10pm", 6]]);
    expect(paid.confirms[1]!.moves).toEqual([
      { out: { id: "faker", name: "Faker", team: "T1" }, in: { id: "showmaker", name: "ShowMaker", team: "DK" } },
      { out: { id: "bdd", name: "Bidi", team: "KT" }, in: { id: "faker", name: "Faker", team: "T1" } },
    ]);
    expect(read(withTransfers({ unlimited: true, confirms })).confirms.map((c) => c.hit)).toEqual([0, 0]);
  });

  test("Flol's fix at the deadline is a Confirmed row of `Flol:` moves at no cost, with no Undo and out of the week's count (spec/03)", () => {
    const flol = { at: Date.parse("2027-01-18T10:00:00Z"), transfers: [{ out: faker, in: bdd }] };
    const shown = read(withTransfers({ confirms: [{ confirm: 1, ...made("2027-01-19T21:10:00Z", [siwoo, kingen]) }], flol }));
    expect(shown.confirms.map((c) => [c.id, c.hit, c.flol])).toEqual([["1", 0, undefined], ["flol", 0, true]]);
    const listed = (confirms: typeof shown.confirms) => text(<Confirmed confirms={confirms} hitPoints={6} open onOpen={() => {}} onUndo={() => {}} />);
    const out = listed(shown.confirms);
    expectInOrder(out, ["Confirmed 1 transfer · No cost", "Kingen", "Undo", `${WORDS.byFlol}T1 Faker→KT Bidi`, "No cost"]);
    expect(out.match(/Undo/g)).toHaveLength(1);
    // Flol's alone: nothing of the manager's to undo or count.
    const alone = listed(read(withTransfers({ flol })).confirms);
    expect(alone).toContain("Confirmed 0 transfers · No cost");
    expect(alone).not.toContain("Undo");
  });

  test("a player with no figures yet comes after those with some, whatever the sort", () => {
    const some = data.players.map((p) => (p.id === "kingen" ? { ...p, stats: { points: -3, ownedPct: 1 } } : p));
    expect(listRows(data.squad, EMPTY_PLAN, some, { ...NO_FILTERS, sort: "points" }).map((p) => p.stats?.points ?? null)).toEqual([21, -3, ...Array<null>(data.players.length - 2).fill(null)]);
  });
});

describe("when Confirm is off", () => {
  const plan = swapSiwoo("kingen");
  const block = (week: Partial<ServerWeek>, now: number) => html(<TransfersPage {...read(week)} initialPlan={plan} now={() => now} />).match(/save-bar__count">([^<]*)/)?.[1];

  test("while next week loads, until its transfers open by the page's own clock, when the save bar counts the change again", () => {
    const opensAt = DEADLINE - 6 * 24 * MS_PER_HOUR;
    expect(block(withTransfers({ opensAt }), opensAt - MS_PER_MINUTE)).toBe(WORDS.loading);
    expect(block(withTransfers({ opensAt }), opensAt)).toBe("");
  });

  test("between the splits it says when they open (spec/03)", () => {
    const opensAt = Date.UTC(2027, 6, 7, 7, 45);
    const anew = { startsAnew: true, deadline: opensAt + 14 * 24 * MS_PER_HOUR, ...withTransfers({ opensAt }) };
    expect(block(anew, opensAt - MS_PER_HOUR)).toBe("Transfers open Wed 7 Jul 8:45am");
    // Until then only, by the page's clock, though the server's answer read before still says shut (#1212).
    expect(block(anew, opensAt)).toBe("");
  });
});

test("a confirm sends each pick as the server gave him, one of the nine who has left the list included", () => {
  expect(sentTransfers([{ out: "siwoo", in: "kingen" }, { out: "cuzz", in: "showmaker" }], WEEK, MARKET.picks)).toEqual([{ out: siwoo, in: kingen }, { out: cuzz, in: showMaker }]);
  expect(() => sentTransfers([{ out: "showmaker", in: "zeus" }], WEEK, MARKET.picks)).toThrow("showmaker");
});

describe("Remake (spec/06; approved/transfers/, What binds 20 to 22)", () => {
  const REMAKE = { name: "Remake", effect: "freeTransfers" as const, problems: [] as ServerWeek["buffs"][number]["problems"], playedIn: null as number | null };
  const withRemake = (remake: Partial<typeof REMAKE> = {}, week: Partial<ServerWeek> = {}): ServerWeek => ({ ...WEEK, ...week, buffs: [...WEEK.buffs, { ...REMAKE, ...remake }] });
  const stateIn = (week: ServerWeek) => read(week).buffs?.map(({ name, state }) => [name, state]);

  test("it alone is played here, its line said, and a season without it has no section", () => {
    expect(read(withRemake()).buffs).toEqual([{ name: "Remake", effect: "freeTransfers", does: "Free, unlimited transfers this week", state: { kind: "available" } }]);
    expect(read().buffs).toBeUndefined();
  });

  test("it says it is on, the week it was played, or why it can't be", () => {
    expect(stateIn(withRemake({ problems: [{ rule: "alreadyUnlimited" }] }, { buff: "Remake" }))).toEqual([["Remake", { kind: "on" }]]);
    expect(stateIn(withRemake({ playedIn: 3, problems: [{ rule: "noneLeftThisSplit", perSplit: 1 }] }))).toEqual([["Remake", { kind: "played", week: 3 }]]);
    expect(stateIn(withRemake({ problems: [{ rule: "oneBuffPerGameweek", playedBuffId: "Double Captain" }] }, { buff: "Double Captain" }))).toEqual([["Remake", { kind: "unavailable", why: "Double Captain on" }]]);
    expect(stateIn(withRemake({ problems: [{ rule: "alreadyUnlimited" }] }))).toEqual([["Remake", { kind: "unavailable", why: ALREADY_UNLIMITED }]]);
    expect(stateIn(withRemake({ problems: [{ rule: "notInThisStage", stageId: "playoffs" }] }))).toEqual([["Remake", { kind: "unavailable" }]]);
  });

  test("the page offers Play; once on, transfers are Unlimited at no cost, and there is no Play or Cancel", async () => {
    const page = async () => plain(await htmlAt(PATHS.transfers, { ...NO_SIGN_IN, signedIn: true }));
    server.week = withRemake();
    expectInOrder(await page(), [WORDS.buffs, "Remake Play"]);
    server.week = withRemake({ problems: [{ rule: "alreadyUnlimited" }] }, { buff: "Remake", ...withTransfers({ unlimited: true, confirms: [{ confirm: 1, ...made("2027-01-19T09:00:00Z", [siwoo, kingen], [faker, showMaker]) }] }) });
    const on = await page();
    expectInOrder(on, [`${WORDS.freeTransfers}${WORDS.unlimited}`, `${WORDS.cost} ${WORDS.toConfirm}0`, "Remake", "On this week", "Top", WORDS.free]);
    expect(on.slice(on.indexOf("On this week"), on.indexOf("Top", on.indexOf("On this week")))).not.toMatch(/Play|Cancel/);
  });
});

describe("Limitless (spec/06; approved/transfers/, What binds 20 to 22)", () => {
  const LIMITLESS = { name: "Limitless", effect: "limitless" as const, problems: [] as ServerWeek["buffs"][number]["problems"], playedIn: null };
  const REMAKE = { name: "Remake", effect: "freeTransfers" as const, problems: [], playedIn: null };
  const withLimitless = (week: Partial<ServerWeek> = {}): Partial<ServerWeek> => ({ buffs: [...WEEK.buffs, REMAKE, LIMITLESS], ...week });
  /** Limitless on: no budget or cap, a free confirm and a −6 made before it, and one of three made in it. */
  const on = withLimitless({
    buff: "Limitless",
    rules: { squad: { ...WEEK.rules.squad, teamCap: null }, raise: null },
    ...withTransfers({
      unlimited: true,
      hits: 1,
      hit: 6,
      confirms: [
        { confirm: 1, ...made("2027-01-18T18:02:00Z", [siwoo, kingen]) },
        { confirm: 2, ...made("2027-01-19T21:10:00Z", [faker, showMaker]) },
        { confirm: 3, ...made("2027-01-19T21:20:00Z", [bdd, faker], [cuzz, bdd], [showMaker, cuzz]), limitless: true },
      ],
    }),
  });

  test("beside Remake it says its line and the week the old squad is back; none in a split's last week, whose teams are wiped after it", () => {
    expect(read(withLimitless()).buffs).toEqual([
      { name: "Remake", effect: "freeTransfers", does: "Free, unlimited transfers this week", state: { kind: "available" } },
      { name: "Limitless", effect: "limitless", does: "No budget or team cap for one week", state: { kind: "available" }, back: "Week 5" },
    ]);
    expect(read(withLimitless({ carriesInto: null })).buffs![1]).not.toHaveProperty("back");
    expect(read({ ...on, carriesInto: null }).buffs![1]!.state).toEqual({ kind: "on" });
  });

  test("on, it says when the old squad is back, and Remake is greyed with why", () => {
    expect(read(on).buffs!.map(({ state }) => state)).toEqual([{ kind: "unavailable", why: "Limitless on" }, { kind: "on", then: "old squad back Week 5" }]);
  });

  test("the hit confirmed before it stays on its own confirm, and those made in it are free", () => {
    expect(read(on).confirms.map(({ hit, keeps }) => [hit, keeps])).toEqual([[0, true], [6, true], [0, undefined]]);
  });

  test("a fourth player from one team over the budget can be confirmed; without it the bank stops him", () => {
    const over = read(on);
    const plan = add(over.squad, remove(over.squad, EMPTY_PLAN, "flex").plan, over.players.find((p) => p.id === "showmaker")!, over.rules).plan;
    expect(over.rules).toMatchObject({ unlimited: true, bank: null, teamCap: Infinity });
    expect(reviewBlock(over.squad, plan, over.rules)).toBeUndefined();
    expect(reviewBlock(data.squad, swapSiwoo("showmaker"), data.rules)).toBe(WORDS.overBudget);
  });

  test("the page reads No limit, Unlimited and 0, with an Undo only for the confirm made in it", async () => {
    server.week = { ...WEEK, ...on };
    const page = async () => plain(await htmlAt(PATHS.transfers, { ...NO_SIGN_IN, signedIn: true }));
    const shown = await page();
    expectInOrder(shown, ["BudgetNo limit", "Free transfersUnlimited", "Cost to confirm0", "Unavailable, Limitless on", "On this week, old squad back Week 5"]);
    const undos = (confirms: ReturnType<typeof read>["confirms"]) => html(<Confirmed confirms={confirms} hitPoints={6} open onOpen={() => {}} onUndo={() => {}} />).match(/transfers__undo/g)?.length ?? 0;
    expect(undos(read(on).confirms)).toBe(1);
    expect(undos(read(on).confirms.slice(0, 2))).toBe(0);
  });

  test("an Undo of one made before it, from a page opened earlier, says why not", () => {
    expect(refusedLine({ rule: "beforeLimitless" }, "undo", ZONE)).toBe("Not undone. Transfers made before Limitless stay.");
  });
});

test("each refusal says what didn't happen and why; one with no words is logged and said as a failure", async () => {
  const refuse = (refusal: Refusal, did: Asking = "confirm") =>
    savedOrRefused<Refusal>(async () => Promise.reject(new ConvexError({ ...refusal })), (rule) => refusedLine(rule, did, ZONE), FAILED[did]);
  expect(await refuse({ rule: "overBudget", bank: -1 })).toEqual({ refused: "Not confirmed. You're over budget." });
  expect(await refuse({ rule: "nothingToUndo" }, "undo")).toEqual({ refused: "Not undone. Your transfers have changed." });
  expect(await refuse({ rule: "transfersLocked", opensAt: Date.UTC(2027, 6, 7, 7, 45) })).toEqual({ refused: "Not confirmed. Transfers open Wed 7 Jul 8:45am." });
  expect(await refuse({ rule: "tooManyWrites", kind: "transfers", retryAt: Date.parse("2027-01-21T09:00:00Z") })).toEqual({ refused: "Not confirmed. Too many tries. Try again Thu 21 Jan 9:00am." });
  expect(await refuse({ rule: "transfers", problems: [{ rule: "overTeamCap", teamId: "T1", cap: 2, actual: 3 }] })).toEqual({ refused: "Not confirmed. Max 2 from T1." });
  expect(await refuse({ rule: "buff", problems: [{ rule: "alreadyUnlimited" }] }, "play")).toEqual({ refused: "Not played. You can't play that buff this week." });
  const logged = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await refuse({ rule: "noTransfers" })).toEqual({ refused: FAILED.confirm });
  expect(logged).toHaveBeenCalledOnce();
});
