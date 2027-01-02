// @vitest-environment node
// The Following page on a deployment: its lists and feed read from the server (spec/14).
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import type { Id } from "../../../convex/_generated/dataModel";
import type { OfferedLine, WeekCheers } from "../../../convex/following/cheerStore";
import type { FollowedGameweek, FollowedWeek } from "../../../convex/following/weeks";
import { DOT, NO_SIGN_IN } from "../../parts";
import { MS_PER_DAY } from "../../../shared/time";
import { cardGo } from "../../paths";
import { GAMES, WEDNESDAY } from "../../testing/playedWeek";
import { expectInOrder, html, htmlAt, noop, plain } from "../../testing/render";
import { bdd, canyon, faker, WEEK } from "../../testing/serverWeek";
import { given, Stepped, type Step } from "../../testing/steps";
import { shownWeek } from "../../server/liveWeek";
import { CheerPicker } from "./CheerPicker";
import { FollowingLists } from "./FollowingLists";
import { ServerFollowing } from "./ServerFollowing";
import { dataOf, type MyFollowing } from "./server";

const server = vi.hoisted(() => ({ lists: undefined as unknown, weeks: {} as Record<string, unknown>, games: {} as Record<string, unknown>, asked: [] as unknown[], cheers: null as unknown, lines: undefined as unknown, sent: [] as unknown[], called: [] as string[] }));
vi.mock("convex/react", async (actual) => ({
  ...(await actual<typeof import("convex/react")>()),
  useQuery: (query: FunctionReference<"query">, args: "skip" | { gameweek?: number }) => {
    if (args === "skip") return undefined;
    const name = getFunctionName(query);
    if (name.endsWith(":hasTeam")) return true;
    if (name.endsWith(":myFollowing")) return server.lists;
    if (name.endsWith(":myCheers")) return server.cheers;
    if (name.endsWith(":linesFor")) return server.lines;
    if (name.endsWith(":followedWeeks")) return server.weeks[args.gameweek ?? "latest"];
    if (name.endsWith(":playedGames")) {
      server.asked.push(args.gameweek);
      return server.games[args.gameweek!];
    }
    return [];
  },
  useMutation: (mutation: FunctionReference<"mutation">) => async (args: unknown) => {
    if (getFunctionName(mutation).endsWith(":send")) server.sent.push(args);
    else server.called.push(`${getFunctionName(mutation).split(":")[1]} ${(args as { entry: string }).entry}`);
    return null;
  },
}));
vi.mock("../../parts", async (actual) => ({
  ...(await actual<typeof import("../../parts")>()),
  useZone: () => "Europe/London",
}));

beforeAll(() => vi.stubEnv("VITE_CONVEX_URL", "https://flol.example"));
afterAll(() => vi.unstubAllEnvs());

const named = (entry: string, team: string, supports: string | null) => ({ entry: entry as Id<"entries">, team, supports });
const [MINJI, DAN, ELLA] = [named("minji", "Minji's Mains", "GEN"), named("dan", "Dan's Den", "HLE"), named("ella", "Ella's Elders", null)];
const LISTS: MyFollowing = { followCap: 50, following: [MINJI, DAN], waiting: [], requests: [ELLA], followers: [DAN], blocked: [] };

/** Minji's nine, Faker Captain. */
const minjis = (more: Partial<FollowedWeek> = {}): FollowedWeek => ({ ...MINJI, squad: WEEK.squad, armband: { captain: "Faker" }, buff: null, buffName: null, hits: 0, transfers: [], ...more });
const gameweek = (managers: FollowedWeek[], more: Partial<FollowedGameweek> = {}): FollowedGameweek => ({
  gameweek: 3, latest: 3, deadline: Date.UTC(2027, 0, 13, 7, 45), managers,
  names: [{ key: "player:Zeus", name: "Zeus" }, { key: "player:Bdd", name: "Bidi" }, { key: "coach:T1", name: "Tom" }],
  rules: { captainMultiplier: 1.5, hitPoints: 6, bestGames: 2 }, ...more,
});
const cheers = (more: Partial<WeekCheers> = {}): WeekCheers => ({ gameweek: 3, open: true, received: [], more: false, sent: [], ...more });
const LINES: OfferedLine[] = [
  { id: "c13", kind: "cheer", text: "WE BELIEVE." },
  { id: "p26", kind: "jeer", text: "EXPLAIN YOURSELF." },
  { id: "p24", kind: "jeer", text: "24 POINTS. WE ARE GUTTED." },
];
const shown = shownWeek(GAMES, [], [], 2);
const feedOf = (followed: FollowedGameweek, games: Parameters<typeof dataOf>[1][number]["games"] = shown) => dataOf(LISTS, [{ followed, games }], null, "UTC").feed;

beforeEach(() => {
  server.lists = LISTS;
  server.weeks = { latest: gameweek([minjis()]), 2: gameweek([], { gameweek: 2 }) };
  server.games = { 3: GAMES };
  server.asked = [];
  server.cheers = cheers({ open: false });
  server.lines = LINES;
  server.sent = [];
  server.called = [];
});

describe("Following on the server", () => {
  test("the counts and Requests are the server's; a followed manager's points by series, the Captain's sum once, and no cheer key until a line is approved", async () => {
    const out = plain(await htmlAt("/following", { ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" }));
    expectInOrder(out, [
      "Following 2 of 50 ›", "Followers 1 ›", "Requests1", "Ella's Elders", "Accept", "Decline", "Week 3", "No cheers or jeers this week",
      "Week 3", "Not final", "Minji's Mains", "HLE 1–2 T1", "Ended Wed 13 Jan 10:00am", "24 pts", "HLE Zeus 7", "T1 Faker C 13 9 × 1.5", "T1 Tom 4",
    ]);
    expect(out).not.toContain("Cheer / Jeer");
    expect(out).not.toContain("Chovy Was Right There");
    // Bdd is on the bench, so his series has no row.
    expect(out).not.toContain("DNS");
  });

  test("a week with nobody followed in it asks for no games", async () => {
    await htmlAt("/following", { ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" });
    expect(server.asked.every((asked) => asked === 3)).toBe(true);
  });

  test("before the first deadline: the lists, and no feed", async () => {
    server.weeks = { latest: null };
    server.cheers = null;
    const out = plain(await htmlAt("/following", { ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" }));
    expectInOrder(out, ["Following 2 of 50 ›", "Requests1", "No cheers or jeers this week"]);
    expect(out).not.toContain("Week");
  });

  test("following no one says so", async () => {
    server.lists = { ...LISTS, following: [] };
    server.weeks = { latest: gameweek([]) };
    expect(plain(await htmlAt("/following", { ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" }))).toContain("You follow no one");
  });

  test("who you've blocked is the server's, by their team, for the Followers list's Unblock", () => {
    expect(dataOf({ ...LISTS, blocked: [ELLA] }, [], null, "UTC").blocked).toEqual([{ id: "ella", team: "Ella's Elders" }]);
  });

  test("#1227: the opened Following list names a follow and a request still waiting; Cancel on the request stops it", () => {
    const lists = { ...LISTS, following: [MINJI], waiting: [ELLA] };
    const data = dataOf(lists, [], null, "UTC");
    expect(data.waiting).toEqual([{ id: "ella", team: "Ella's Elders" }]);
    const page = <FollowingLists data={data} account="Sam's Nine" onAccept={noop} onDecline={noop} onUnfollow={noop} onCancel={noop} onRemove={noop} onBlock={noop} onUnblock={noop} initialList="following" />;
    // From the opened list's own count on: the page under it lists Ella's request to you too.
    const out = plain(html(page));
    expectInOrder(out.slice(out.lastIndexOf("1 of 50")), ["1 of 50", "Minji's Mains", "Unfollow", "Requested", "Ella's Elders", "Cancel"]);
    expect(html(page)).toContain('aria-label="Cancel Ella&#x27;s Elders"');

    server.lists = lists;
    const cancel: Step = (page) => given(page, FollowingLists).onCancel("ella");
    html(<Stepped draw={ServerFollowing} steps={[cancel]} />);
    expect(server.called).toEqual(["stopFollowing ella"]);
  });
});

describe("cheers and jeers on the server (spec/14)", () => {
  const signedIn = { ...NO_SIGN_IN, signedIn: true, teamName: "Sam's Nine" };

  test("one received shows its kind, line and sender; a manager you follow has the key on the latest week alone", async () => {
    server.cheers = cheers({ received: [{ id: "x" as Id<"cheers">, kind: "jeer", text: "EXPLAIN YOURSELF.", from: ELLA }] });
    server.weeks = { latest: gameweek([minjis()]), 2: gameweek([minjis()], { gameweek: 2 }) };
    server.games = { 3: GAMES, 2: GAMES };
    const out = plain(await htmlAt("/following", signedIn));
    expectInOrder(out, ["Cheers and jeers1", "Week 3", "Jeer EXPLAIN YOURSELF. Ella's Elders", "Week 3", "24 pts", "Cheer / Jeer", "Week 2", "24 pts"]);
    expect(out.match(/Cheer \/ Jeer/g)).toHaveLength(1);
  });

  test("#1229: the strip over them is the cheers' own week, with nobody followed or only the week before in the feed", async () => {
    const jeered = [{ id: "x" as Id<"cheers">, kind: "jeer" as const, text: "EXPLAIN YOURSELF.", from: DAN }];
    server.lists = { ...LISTS, following: [] };
    server.weeks = { latest: gameweek([]) };
    server.cheers = cheers({ received: jeered });
    expectInOrder(plain(await htmlAt("/following", signedIn)), ["Cheers and jeers1", "Week 3", "Jeer EXPLAIN YOURSELF. Dan's Den"]);
    const data = dataOf(LISTS, [{ followed: gameweek([minjis()], { gameweek: 9 }), games: shown }], cheers({ gameweek: 10, received: jeered }), "UTC");
    expect(data.week).toBe(10);
  });

  test("#1175: with more sent than the list holds, its head reads 100+; with 100 sent, a plain 100", async () => {
    const received = Array.from({ length: 100 }, (_, i) => ({ id: `c${i}` as Id<"cheers">, kind: "jeer" as const, text: `JEER ${i}`, from: ELLA }));
    server.cheers = cheers({ received, more: true });
    expect(plain(await htmlAt("/following", signedIn))).toContain("Cheers and jeers100+");
    server.cheers = cheers({ received });
    const out = plain(await htmlAt("/following", signedIn));
    expect(out).toContain("Cheers and jeers100");
    expect(out).not.toContain("100+");
  });

  test("one sent greys the key and says which went", async () => {
    server.cheers = cheers({ sent: [{ entry: MINJI.entry, kind: "jeer" }] });
    const out = plain(await htmlAt("/following", signedIn));
    expect(out).toContain("Jeer sent");
    expect(out).not.toContain("Cheer / Jeer");
  });

  /** The picker as it stands after `steps`, each on the page. */
  function pickerAfter(...steps: Step[]) {
    server.cheers = cheers();
    let sheet: unknown;
    const last: Step = (page) => void (sheet = given(page, FollowingLists).sheet);
    // Only what the page passes on is wanted, so it isn't drawn.
    function Undrawn() {
      Stepped({ draw: ServerFollowing, steps: [...steps, last] });
      return null;
    }
    html(<Undrawn />);
    return sheet as Parameters<typeof given>[0];
  }
  const open: Step = (page) => given(page, FollowingLists).onCheer!("minji");
  const onPicker = (press: (picker: ReturnType<typeof given<typeof CheerPicker>>) => void): Step => (page) => press(given(given(page, FollowingLists).sheet, CheerPicker));

  test("the key opens the picker on Cheer, its first line picked, over the points so far; Jeer picks its own first", () => {
    expect(given(pickerAfter(open), CheerPicker)).toMatchObject({ receiver: { team: "Minji's Mains" }, kind: "cheer", picked: "c13", line: `Week 3${DOT}24 pts so far` });
    expect(given(pickerAfter(open, onPicker((picker) => picker.onKind("jeer"))), CheerPicker)).toMatchObject({ kind: "jeer", picked: "p26" });
  });

  test("Send sends the line picked to that manager; Cancel sends nothing and closes it", () => {
    pickerAfter(open, onPicker((picker) => picker.onKind("jeer")), onPicker((picker) => picker.onPick("p24")), onPicker((picker) => picker.onSend()));
    expect(server.sent).toEqual([expect.objectContaining({ entry: "minji", kind: "jeer", line: "p24" })]);
    server.sent = [];
    expect(pickerAfter(open, onPicker((picker) => picker.onClose()))).toBeNull();
    expect(server.sent).toEqual([]);
  });

  test("with no line that fits, nothing is picked or sent", () => {
    server.lines = [];
    expect(given(pickerAfter(open, onPicker((picker) => picker.onSend())), CheerPicker)).toMatchObject({ picked: undefined, lines: [] });
    expect(server.sent).toEqual([]);
  });
});

describe("a gameweek of the feed", () => {
  test("a deadline row: the buff by name, the hit in points, and each swap's gain so far", () => {
    const week = minjis({ buff: { effect: "doubleCaptain", multiplier: 2 }, buffName: "Double Captain", armband: { captain: "Faker", secondCaptain: "Zeus" }, hits: 1, transfers: [{ out: bdd, in: faker }] });
    const [{ items, deadline }] = feedOf(gameweek([week])) as [ReturnType<typeof feedOf>[number]];
    expect(deadline).toEqual({ local: "Wed 13 Jan 7:45am" });
    expect(items.at(-1)).toEqual({
      kind: "deadline", id: "3-minji", manager: { id: "minji", team: "Minji's Mains", supports: "GEN" }, buff: { name: "Double Captain", effect: "doubleCaptain" }, transfers: 1, hit: 6,
      swaps: [{ out: "Bidi", in: "Faker", teams: { out: "KT", in: "T1" }, ids: { out: "Bdd", in: "Faker" }, go: { out: cardGo("bdd", false), in: cardGo("faker", false) }, soFar: 3 }],
    });
    // Both Captains take its ×2, not the season's ×1.5.
    expect(items[0]).toMatchObject({ points: 36, players: [{ name: "Zeus", points: 14, captain: { before: 7, by: 2 } }, { name: "Faker", points: 18, captain: { before: 9, by: 2 } }, { name: "Tom", points: 4 }] });
  });

  test("each player opens his card, the coach the coach card, and the series its page (Craig, 2 Jan 2027)", () => {
    const item = feedOf(gameweek([minjis()]))[0]!.items[0];
    expect(item).toMatchObject({ seriesId: shown.series[0]!.id, players: [{ go: cardGo("zeus", false) }, { go: cardGo("faker", false) }, { go: cardGo("t1", true) }] });
  });

  test("a deadline's swaps stand in role order by the player in, whatever order they were made", () => {
    const week = minjis({ transfers: [{ out: bdd, in: faker }, { out: faker, in: canyon }] });
    const moves = feedOf(gameweek([week]))[0]!.items.at(-1);
    expect(moves).toMatchObject({ kind: "deadline", swaps: [{ in: "Canyon" }, { in: "Faker" }] });
  });

  test("#1213: the points so far take the Captain's ×1.5 once on his week: 5 and 5 make 15, though each row shows 7", () => {
    const fives = { ...shown, series: shown.series.map((one) => ({ ...one, picks: [{ key: "player:Faker", team: "T1", points: 5, games: [] }] })) };
    const data = dataOf(LISTS, [{ followed: gameweek([minjis()]), games: fives }], cheers(), "UTC");
    expect(data.feed[0]!.items.filter((item) => item.kind === "series")).toMatchObject([{ points: 7 }, { points: 7 }]);
    expect(data.receivers.minji).toEqual({ pointsSoFar: 15, lines: [] });
  });

  test("a series still being played has no row, and its points move no swap yet", () => {
    const [first, second] = shown.series;
    const live = { ...shown, series: [{ ...first!, state: "live" as const }, second!] };
    const [week] = feedOf(gameweek([minjis({ transfers: [{ out: bdd, in: faker }] })]), live);
    expect(week!.items).toHaveLength(1);
    expect(week!.items[0]).toMatchObject({ kind: "deadline", swaps: [{ soFar: -6 }] });
  });

  test("a Captain's 20 in a series is big, by the season's data; the coach is never a Captain", () => {
    const big = { ...shown, series: [{ ...shown.series[0]!, picks: [{ key: "player:Faker", team: "T1", points: 14, games: [] }] }] };
    expect(feedOf(gameweek([minjis()]), big)[0]!.items[0]).toMatchObject({ points: 21, bigCaptain: true });
    expect(feedOf(gameweek([minjis()]))[0]!.items[0]).toMatchObject({ bigCaptain: false });
  });

  test("a week where nobody followed played or moved has no head", () => {
    const quiet = minjis({ squad: { ...WEEK.squad, starters: WEEK.squad.starters.filter(({ pick }) => pick === canyon) }, armband: { captain: "Canyon" } });
    expect(feedOf(gameweek([quiet]))).toEqual([]);
  });

  test("a series over with its end not stored shows no time", () => {
    const open = { ...shown.series[0]!, startedAt: WEDNESDAY + MS_PER_DAY, endedAt: undefined };
    expect(feedOf(gameweek([minjis()]), { ...shown, series: [open] })[0]!.items[0]).not.toHaveProperty("ended");
  });
});

