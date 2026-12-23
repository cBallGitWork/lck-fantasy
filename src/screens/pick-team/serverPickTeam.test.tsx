// @vitest-environment node
// Pick Team on a deployment (spec/12, Pick Team and Transfers): the manager's own team read from the server,
// what Save sends, and what the page does when a save is refused or another page's save lands.
import { ConvexError } from "convex/values";
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { SEASON_DATA } from "../../../shared/region";
import { MS_PER_DAY, MS_PER_MINUTE } from "../../../shared/time";
import { BUFF_DOES } from "../../fixtures/week3";
import { NO_SIGN_IN, savedOrRefused } from "../../parts";
import { PATHS, pickTeamSwapping } from "../../paths";
import { expectInOrder, htmlAt, plain } from "../../testing/render";
import { stubStorage, keptStorage } from "../../testing/storage";
import { canSave, pickReducer, sameTeam, type PickState, type PickTeam } from "./model";
import { dataOf, refusedLine, sentTeam, teamOf, type OnSale, type Refusal, type ServerWeek } from "./server";
import { SAVE_FAILED, SEASON_OVER } from "./words";

const server = vi.hoisted(() => ({ week: undefined as unknown, market: undefined as unknown, hasTeam: true as boolean | undefined }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: unknown) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    return name.endsWith(":hasTeam") ? server.hasTeam : name.endsWith(":myWeek") ? server.week : server.market;
  },
  useMutation: () => async () => null,
}));

const player = (id: string, teamId: string, role: "top" | "jungle" | "mid" | "bot" | "support") => ({ id, teamId, role });
const [zeus, canyon, faker, ruler, delight, siwoo, coach, bdd, cuzz] = [
  player("Zeus", "HLE", "top"), player("Canyon", "GEN", "jungle"), player("Faker", "T1", "mid"), player("Ruler", "GEN", "bot"), player("Delight", "HLE", "support"),
  player("Siwoo", "DK", "top"), { id: "T1", teamId: "T1", role: "coach" as const }, player("Bdd", "KT", "mid"), player("Cuzz", "KT", "jungle"),
];
const NINE = [zeus, canyon, faker, ruler, delight, siwoo, coach, bdd, cuzz];
const DEADLINE = Date.UTC(2027, 0, 20, 7, 45);

const WEEK: ServerWeek = {
  simNow: DEADLINE - 2 * MS_PER_DAY,
  teamName: "Sam's Nine",
  gameweek: 4,
  split: 1,
  deadline: DEADLINE,
  nextDeadline: DEADLINE + 7 * MS_PER_DAY,
  startsAnew: false,
  squad: {
    starters: [
      { slot: "top", pick: zeus }, { slot: "jungle", pick: canyon }, { slot: "mid", pick: faker }, { slot: "bot", pick: ruler },
      { slot: "support", pick: delight }, { slot: "flex", pick: siwoo }, { slot: "coach", pick: coach },
    ],
    bench: [bdd, cuzz],
  },
  armband: { captain: "Ruler" },
  buff: null,
  buffs: [
    { name: "Bench Boost", effect: "benchBoost", problems: [], playedIn: null },
    { name: "Double Captain", effect: "doubleCaptain", problems: [{ rule: "noneLeftThisSplit", perSplit: 1 }], playedIn: 2 },
  ],
  bank: 500_000,
  sells: NINE.map((pick) => ({ ...pick, won: 9_000_000 })),
  rules: { squad: SEASON_DATA.settings.squad, raise: 0 },
  transfers: { opensAt: null, unlimited: false, freeLeft: 1, hitPoints: 6, hits: 0, hit: 0, confirms: [] },
};
/** Everyone on sale but Cuzz, who has left the list; Bdd renamed. */
const ON_SALE: OnSale = NINE.filter((pick) => pick !== cuzz).map((pick) => ({ ...pick, won: 10_500_000, name: pick === bdd ? "Bidi" : pick.id }));

const saved = teamOf(WEEK);
const data = dataOf(WEEK, ON_SALE, "Europe/London");
const roleOf = (id: string) => data.players[id]!.role;
const reduce = pickReducer(roleOf, (id) => data.players[id]!.priceM);
const fresh: PickState = { saved, draft: saved, view: "rift" };
const changed = reduce(fresh, { type: "makeCaptain", id: "zeus" });

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());
afterEach(() => vi.restoreAllMocks());
beforeEach(() => {
  stubStorage(keptStorage() as Storage);
  Object.assign(server, { week: WEEK, market: { picks: ON_SALE }, hasTeam: true });
});

describe("the page", () => {
  const at = (path: string) => htmlAt(path, { ...NO_SIGN_IN, signedIn: true });
  const page = async () => plain(await at(PATHS.pickTeam));

  test("shows the saved team, its week, its deadline on the server's clock, and no made-up figure or series", async () => {
    const out = await page();
    expectInOrder(out, ["Split 1 Week 4", "2d 0h 0m", "Double Captain", "Played Week 2", "Zeus—", "Bidi", "Cuzz", "No changes", "Save team"]);
    expect(out).toContain("Sam's Nine");
    expect(out).not.toContain("kkOma");
    expect(out).not.toContain("This week's series");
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

  test("a player card's Swap opens with him tapped", async () => {
    expect(await at(pickTeamSwapping("faker"))).toContain("tile--selected");
  });
});

describe("the server's week as the page's", () => {
  test("a player's price is today's, his name the server's; one no longer on sale keeps his handle and what he sells for", () => {
    expect(data.players.bdd).toMatchObject({ name: "Bidi", priceM: 10.5, role: "mid", team: "KT", stats: null });
    expect(data.players.cuzz).toMatchObject({ name: "Cuzz", priceM: 9 });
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
    expect(await refuse({ rule: "tooManyWrites", kind: "saves", retryAt: Date.parse("2027-01-21T09:00:00Z") })).toEqual({ refused: "Not saved. Too many saves. Try again Thu 9:00am." });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await refuse({ rule: "noTransfers" })).toEqual({ refused: SAVE_FAILED });
    expect(logged).toHaveBeenCalledOnce();
  });
});
