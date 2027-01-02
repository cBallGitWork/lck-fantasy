// @vitest-environment node
// Pick Team on a deployment (spec/12, Pick Team and Transfers): the manager's own team read from the server,
// what Save sends, and what the page does when a save is refused or another page's save lands.
import { ConvexError } from "convex/values";
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { SEASON_DATA } from "../../../shared/region";
import type { StoredNews } from "../../../convex/world/news";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../../shared/time";
import { BUFF_DOES } from "../../fixtures/week3";
import { ALREADY_UNLIMITED, NO_SIGN_IN, savedOrRefused, SEASON_OVER, VIEW_KEYS } from "../../parts";
import { PATHS, pickTeamSwapping } from "../../paths";
import type { Refusal, ServerWeek } from "../../server/week";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { bdd, cuzz, DEADLINE, faker, ON_SALE, SCHEDULE, STATS, WEEK } from "../../testing/serverWeek";
import { stubStorage, keptStorage } from "../../testing/storage";
import { canSave, pickReducer, sameTeam, type PickState, type PickTeam } from "./model";
import { dataOf, refusedLine, sentTeam, teamOf } from "./server";
import { SAVE_FAILED } from "./words";

const server = vi.hoisted(() => ({ week: undefined as unknown, market: undefined as unknown, schedule: undefined as unknown, stats: undefined as unknown, news: [] as unknown, hasTeam: true as boolean | undefined,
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
    return name.endsWith(":hasTeam") ? server.hasTeam : /:(betweenSplits|lastDays)$/.test(name) ? null : name.endsWith(":myWeek") ? server.week : name.endsWith(":weekSchedule") ? server.schedule : name.endsWith(":seasonStats") ? server.stats : name.endsWith(":newsList") ? server.news : server.market;
  },
  useMutation: () => async () => null,
}));

const ROWS = server.rows;

const saved = teamOf(WEEK);
const data = dataOf(WEEK, ON_SALE, { schedule: SCHEDULE, stats: STATS, news: [] }, "Europe/London");
/** Faker flagged for KT v T1, the week's first series, on the Wednesday; Bidi for a series not this week's. */
const NEWS: StoredNews[] = [
  { key: "player:Faker", pick: faker, line: "Benched for the Wednesday series", flag: { teams: ["T1", "KT"], startsAt: SCHEDULE[1]!.startsAt } },
  { key: "player:Bdd", pick: bdd, line: "Out next week", flag: { teams: ["KT", "GEN"], startsAt: DEADLINE + 7 * MS_PER_DAY } },
];
const roleOf = (id: string) => data.players[id]!.role;
const reduce = pickReducer(roleOf, (id) => data.players[id]!.priceM);
const fresh: PickState = { saved, draft: saved, view: "slots" };
const changed = reduce(fresh, { type: "makeCaptain", id: "zeus" });

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
afterEach(() => vi.restoreAllMocks());
beforeEach(() => {
  stubStorage(keptStorage() as Storage);
  Object.assign(server, { week: WEEK, market: { picks: ON_SALE }, schedule: SCHEDULE, stats: STATS, news: [], hasTeam: true, rows: ROWS });
});

describe("the page", () => {
  const at = (path: string) => htmlAt(path, { ...NO_SIGN_IN, signedIn: true });
  const page = async () => plain(await at(PATHS.pickTeam));

  test("shows the saved team, its week, its deadline on the server's clock, who each plays, the week's series and no made-up figure", async () => {
    const out = await page();
    // A first visit opens Rift view (spec/12): each starter on his tile, the bench beside the Rift.
    expectInOrder(out, ["Pick Team", "Week 4", "Rift view", "List view", "2d 0h 0m", "Zeusv T1", "Bidi", "Cuzz", "Week 4 series", "Wed", "KT", "T1", "Double Captain", "Played Week 2", "No changes", "Save team"]);
    expect(out).toContain("Sam's Nine");
    expect(out).not.toContain("kkOma");
    expect(out).not.toContain("Split 1");
  });

  test("the sim's clock, not today's, says whether the deadline has passed", async () => {
    server.week = { ...WEEK, simNow: DEADLINE + MS_PER_MINUTE };
    expect(await page()).toContain("Deadline passed");
  });

  test("the last gameweek has no next deadline to turn to", async () => {
    server.week = { ...WEEK, nextDeadline: null };
    expect(await page()).toContain("2d 0h 0m");
  });

  test("with every deadline passed, it says the season's over", async () => {
    server.week = null;
    expectInOrder(await page(), [SEASON_OVER.title, SEASON_OVER.line]);
  });

  test("while it loads it shows no team, and with none it goes to pick one", async () => {
    server.week = undefined;
    expect(await page()).not.toContain("Zeus");
    server.hasTeam = false;
    expect(await page()).not.toContain("Zeus");
  });

  test("it opens on the view the browser keeps: the slots where Card view was last chosen", async () => {
    stubStorage(keptStorage({ [VIEW_KEYS.board]: "Card view" }));
    expectInOrder(await page(), ["Pick Team", "Week 4", "2d 0h 0m", "Zeus", "v T1", "₩", "Faker", "₩", "Bidi", "Cuzz", "Double Captain", "Played Week 2", "No changes", "Save team"]);
  });

  test("a player card's Swap opens with him tapped", async () => {
    const out = await at(pickTeamSwapping("faker"));
    expect(out).toMatch(/week-rift__tile--tapped(?:(?!<li ).)*<b>Faker</);
    // His card's figures are his full card's (#837).
    expectInOrder(plain(out), ["Among 2 mids", "Owned40%", "1st", "Season21", "1st", "Last 3 series", "KT12", "GEN9", "DK6"]);
  });

  test("a player flagged for one of the week's series says Not starting and its day on his tile (Craig, 28 Dec 2026)", async () => {
    server.news = NEWS;
    expect(await at(PATHS.pickTeam)).toContain('Not starting <span class="week-rift__news-note">Wed 20 Jan</span>');
    server.news = undefined;
    expect(await page()).not.toContain("Zeus");
  });

  test("a player with no game yet has dashes and no rank, and one the season has no figures on the same", async () => {
    server.rows = undefined;
    for (const id of ["bdd", "cuzz"]) expect(plain(await at(pickTeamSwapping(id)))).toContain("Owned—Season—Last 3 series—");
  });
});

describe("the server's week as the page's", () => {
  test("a player's price is today's, his name the server's; one no longer on sale keeps his handle and what he sells for", () => {
    expect(data.players.bdd).toMatchObject({ name: "Bidi", priceM: 10.5, role: "mid", team: "KT", stats: { season: null, ownedPct: null } });
    expect(data.players.faker).toMatchObject({ priceMove: 0.5 });
    expect(data.players.cuzz).toMatchObject({ name: "Cuzz", priceM: 9, stats: null });
    expect(Object.values(data.players).filter((p) => p.news)).toEqual([]);
  });

  test("his news is the flag with its series' day, only for a series of this week's", () => {
    const flagged = dataOf(WEEK, ON_SALE, { schedule: SCHEDULE, stats: STATS, news: NEWS }, "Europe/London");
    expect(flagged.players.faker!.news).toEqual({ flag: "Not starting", note: "Wed 20 Jan" });
    expect(flagged.players.bdd!.news).toBeUndefined();
  });

  test("what Save sends is what the server gave, placed anew: ids, the bench's order, both Captains and the buff's name", () => {
    expect(sentTeam(saved, WEEK)).toEqual({ squad: WEEK.squad, captain: "Ruler", buff: null });
    const swapped = [{ type: "select", id: "faker" } as const, { type: "select", id: "bdd" } as const, { type: "playBuff", buff: "doubleCaptain" } as const].reduce(reduce, fresh).draft;
    const sent = sentTeam(swapped, WEEK);
    expect(sent.squad.starters.find((s) => s.slot === "mid")!.pick).toEqual(bdd);
    expect(sent.squad.bench).toEqual([faker, cuzz]);
    expect(sent).toMatchObject({ captain: "Ruler", secondCaptain: "Zeus", buff: "Double Captain" });
  });

  test("a played buff and its second Captain come back as saved", () => {
    const played = teamOf({ ...WEEK, armband: { captain: "Ruler", secondCaptain: "Faker" }, buff: "Double Captain" });
    expect(played).toMatchObject({ captain: "ruler", secondCaptain: "faker", buff: "doubleCaptain" });
  });

  test("Remake is Transfers': apart from the buffs played here, and while it is on a Save sends it back (spec/06, The buffs)", () => {
    const remade: ServerWeek = { ...WEEK, buff: "Remake", buffs: [...WEEK.buffs, { name: "Remake", effect: "freeTransfers", problems: [], playedIn: null }] };
    expect(dataOf(remade, ON_SALE, { schedule: [], stats: null, news: [] }, "UTC").buffs.map((buff) => buff.name)).toEqual(["Double Captain"]);
    expect(dataOf(remade, ON_SALE, { schedule: [], stats: null, news: [] }, "UTC").onTransfers).toMatchObject([{ name: "Remake", state: { kind: "on" } }]);
    expect(sentTeam(teamOf(remade), remade).buff).toBe("Remake");
  });

  test("in a split's first week Remake and Limitless are still there, unavailable and saying why (Craig, 28 Dec 2026)", () => {
    const problems = [{ rule: "alreadyUnlimited" as const }];
    const first: ServerWeek = { ...WEEK, buffs: [...WEEK.buffs, { name: "Remake", effect: "freeTransfers", problems, playedIn: null }, { name: "Limitless", effect: "limitless", problems, playedIn: null }] };
    const why = { kind: "unavailable", why: ALREADY_UNLIMITED };
    expect(dataOf(first, ON_SALE, { schedule: [], stats: null, news: [] }, "UTC").onTransfers).toMatchObject([{ name: "Remake", state: why }, { name: "Limitless", state: why }]);
  });

  test("every buff in the season's data has words", () => {
    for (const { name } of SEASON_DATA.settings.buffs) expect(Object.keys(BUFF_DOES)).toContain(name);
  });
});

describe("a save", () => {
  const sending = reduce(changed, { type: "sending" });
  /** The state as another page's save arrives. */
  const heard = (state: PickState, team: PickTeam) => reduce(state, { type: "server", team });

  test("on its way, the draft holds still; stored, the page says Saved, whichever of the answer and the new team comes first", () => {
    expect(reduce(sending, { type: "makeCaptain", id: "faker" })).toBe(sending);
    const landed = heard(sending, changed.draft);
    for (const done of [reduce(landed, { type: "save" }), heard(reduce(sending, { type: "save" }), changed.draft)]) {
      expect(done).toMatchObject({ saved: { captain: "zeus" }, draft: { captain: "zeus" }, justSaved: true });
      expect(canSave(done)).toBe(false);
      expect(done.saving).toBeUndefined();
    }
  });

  test("refused, the page keeps the changes and can save again", () => {
    const refused = reduce(sending, { type: "refused" });
    expect(refused.draft).toEqual(changed.draft);
    expect(canSave(refused)).toBe(true);
    expect(refused.justSaved).toBeUndefined();
  });

  test("saved on another page, the team shows here straight away, the latest save winning (spec/12)", () => {
    const theirs = { ...saved, captain: "faker" };
    const now = heard(changed, theirs);
    expect(sameTeam(now.saved, theirs) && sameTeam(now.draft, theirs)).toBe(true);
    // The same team read again changes nothing.
    expect(heard(changed, { ...saved })).toBe(changed);
  });

  test("each refusal says why; one it has no words for is logged and said as a failure", async () => {
    const zone = "Europe/London";
    const refuse = (refusal: Refusal) =>
      savedOrRefused<Refusal>(async () => Promise.reject(new ConvexError({ ...refusal })), (rule) => refusedLine(rule, zone), SAVE_FAILED);
    expect(await refuse({ rule: "deadlinePassed", gameweek: 4 })).toEqual({ refused: "Not saved. The deadline has passed." });
    expect(await refuse({ rule: "tooManyWrites", kind: "saves", retryAt: Date.parse("2027-01-21T09:00:00Z") })).toEqual({ refused: "Not saved. Too many saves. Try again Thu 21 Jan 9:00am." });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await refuse({ rule: "noTransfers" })).toEqual({ refused: SAVE_FAILED });
    expect(logged).toHaveBeenCalledOnce();
  });
});

// While a split's last week is played, the next split's first week shows the wiped team, locked till its transfers open (spec/03, Between the splits; #1061).
describe("a wiped team before the next split's transfers open", () => {
  const OPENS = Date.parse("2027-07-15T07:45:00Z");
  const zone = "Europe/London";
  const shut: ServerWeek = { ...WEEK, startsAnew: true, transfers: { ...WEEK.transfers, opensAt: OPENS, opensSplit: true } };
  const opens = "Transfers open Thu 15 Jul 8:45am";
  const shutTillOf = (week: ServerWeek) => dataOf(week, ON_SALE, { schedule: [], stats: null, news: [] }, zone).shutTill;

  test("the page shows it with Save off, saying when transfers open", async () => {
    server.week = shut;
    const markup = await htmlAt(PATHS.pickTeam, { ...NO_SIGN_IN, signedIn: true });
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Save team/);
    // In the browser's zone: the day, whatever the hour.
    expect(plain(markup)).toContain("Transfers open Thu 15 Jul");
    expect(shutTillOf(shut)).toBe("Thu 15 Jul 8:45am");
  });

  test("only that stretch: an open week, or the hour after an ordinary deadline, isn't shut", () => {
    const loading: ServerWeek = { ...WEEK, transfers: { ...WEEK.transfers, opensAt: OPENS, opensSplit: false } };
    expect(shutTillOf(WEEK)).toBeUndefined();
    expect(shutTillOf(loading)).toBeUndefined();
  });

  test("a transfersLocked refusal names the day", () => {
    expect(refusedLine({ rule: "transfersLocked", opensAt: OPENS }, zone)).toBe(`Not saved. ${opens}.`);
  });
});
