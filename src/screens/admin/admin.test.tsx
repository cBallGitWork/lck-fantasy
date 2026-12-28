// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { expectInOrder, html, noop, text } from "../../testing/render";
import { AdminPage, playedLine, WipeSheet, Shut, simMoment, type Alert, type Read } from "./AdminPage";
import { ALERT_KINDS } from "../../../convex/admin/alertKinds";
import type { AlertCounts } from "../../../convex/admin/alerts";
import type { SeasonReport } from "../../../convex/admin/seasonReport";
import type { CheerLine } from "../../../convex/following/lines";
import type { SimState } from "../../../convex/admin/sim";
import type { TopUps } from "../../../convex/admin/topUps";
import { STREAMS } from "../../fixtures/streams";
import { TAB_NAMES, TABS, WORDS, type AdminTab } from "./words";
import { ConvexProvider, type ConvexReactClient } from "convex/react";
import { getFunctionName } from "convex/server";
import { ConvexError } from "convex/values";
import type { AdminRefusal } from "../../../convex/admin/access";
import { useState } from "react";
import { Opened, signInError } from "./index";
import type { Jobs } from "./jobs";

/** A day in January 2027, at `hour` in KST (UTC+9), the league's zone the sim runs on. */
const kst = (day: number, hour: number) => Date.UTC(2027, 0, day, hour - 9);

/** The admin's own zone: London, UTC+0 in January. */
const ZONE = "Europe/London";

const NO_ALERTS = Object.fromEntries(ALERT_KINDS.map((kind) => [kind, 0])) as AlertCounts;

const page = (sim: Read<SimState>, alerts: Read<Alert[]> = [], tab?: AdminTab, report: Read<SeasonReport> = undefined, lines: Read<CheerLine[]> = [], topUps: Read<TopUps> = undefined) => (
  <AdminPage
    sim={sim}
    alerts={alerts}
    report={report}
    lines={lines}
    topUps={topUps}
    onTopUp={() => Promise.reject(new Error("untopped"))}
    streams={STREAMS}
    onAddStream={() => Promise.reject(new Error("unadded"))}
    onEditStream={() => Promise.reject(new Error("unedited"))}
    onRemoveStream={() => Promise.reject(new Error("unremoved"))}
    onDrafts={() => Promise.reject(new Error("unloaded"))}
    onAdd={() => Promise.reject(new Error("unadded"))}
    onApprove={() => Promise.reject(new Error("unapproved"))}
    tab={tab}
    zone={ZONE}
    onPress={() => Promise.reject(new Error("unpressed"))}
    onStart={() => Promise.reject(new Error("unstarted"))}
    onWipe={() => Promise.reject(new Error("unwiped"))}
    onClose={() => Promise.reject(new Error("unclosed"))}
    jobs={NO_JOBS}
    newsDesk={{ rosters: undefined, schedule: undefined, news: undefined, onSetNews: unasked, onClearNews: unasked }}
  />
);

/** The Corrections and Stats file tabs' reads still to come; their own tests press them. */
const unasked = () => Promise.reject(new Error("unasked"));
const NO_JOBS: Jobs = {
  forfeits: undefined, moves: undefined, oeFile: undefined,
  onForfeit: unasked, onMove: unasked, onFindTeams: unasked, onResetTeam: unasked, onFindLeagues: unasked, onRenameLeague: unasked, onSetFile: unasked,
};

/** The Sim tab's keys that can be pressed, in order. */
const keys = (out: string) => [...out.matchAll(/<button type="button" class="admin__press key-off">([^<]+)</g)].map((match) => match[1]);

const alert = (fields: Partial<Alert>): Alert => ({
  id: "a1", at: kst(15, 18), kind: "feedDown", message: "T1 v Gen.G game 1: the live feed is down.", names: ["game-1"], open: true, ...fields,
});

describe("the admin section (#398)", () => {
  test("the Sim tab shows the sim's date in the admin's own time, and its keys", () => {
    const state = { sim: true, now: kst(16, 0), gamesLeft: true, weekLeft: false, playing: false, replaying: 0, start: null } as const;
    const out = html(page(state));
    expect(out).toContain('data-screen="admin"');
    expect(text(page(state))).toContain("Sim date: Fri 15 Jan 3:00pm");
    expect(out).not.toContain("KST");
    expect(keys(out)).toEqual([WORDS.nextDay, WORDS.weekEnd, WORDS.playToEnd, WORDS.wipe]);
  });

  test("the keys are greyed out once no game is left", () => {
    const out = html(page({ sim: true, now: kst(16, 0), gamesLeft: false, weekLeft: false, playing: false, replaying: 0, start: null }));
    expect(out.match(/disabled=""/g)).toHaveLength(3);
    expect(out).toContain(WORDS.noGamesLeft);
  });

  test("the keys are greyed out until the day's replays are final, saying how many are left", () => {
    const out = html(page({ sim: true, now: kst(16, 0), gamesLeft: true, weekLeft: false, playing: false, replaying: 2, start: null }));
    expect(out.match(/disabled=""/g)).toHaveLength(3);
    expect(out).toContain(WORDS.replaying(2));
    expect(WORDS.replaying(1)).toBe("1 game replaying");
  });

  test("with no game left, a price move that failed keeps the keys on to run it again (#768)", () => {
    const out = html(page({ sim: true, now: kst(16, 0), gamesLeft: false, weekLeft: true, playing: false, replaying: 0, start: null }));
    expect(out).not.toContain('disabled=""');
    expect(out).not.toContain(WORDS.noGamesLeft);
  });

  test("a loaded run waits for Start, with its plan's test managers filled in, and nothing plays before it (#768)", () => {
    const waiting = { sim: true, now: kst(16, 0), gamesLeft: true, weekLeft: false, playing: false, replaying: 0, start: 1000 } as const;
    const out = html(page(waiting));
    expect(keys(out)).toEqual([WORDS.start, WORDS.wipe]);
    expect(out).toContain('value="1000"');
    expect(keys(html(page({ ...waiting, playing: true })))).toEqual([]);
  });

  test("Wipe can be pressed with replays still playing or no game left, and says what goes before it does (#768)", () => {
    const state = { sim: true, now: kst(16, 0), gamesLeft: false, weekLeft: false, playing: false, replaying: 0, start: null } as const;
    expect(keys(html(page(state)))).toEqual([WORDS.wipe]);
    expect(keys(html(page({ ...state, gamesLeft: true, replaying: 2 })))).toEqual([WORDS.wipe]);
    expectInOrder(html(<WipeSheet onClose={noop} onWipe={noop} />), [WORDS.wipeTitle, WORDS.wipeLine, WORDS.wipe]);
  });

  test("the keys are greyed out while the last press is still playing (#768)", () => {
    const out = html(page({ sim: true, now: kst(16, 0), gamesLeft: true, weekLeft: false, playing: true, replaying: 0, start: null }));
    expect(out.match(/disabled=""/g)).toHaveLength(4);
    expect(out).toContain(WORDS.pressing);
  });

  test("the real site, a sim whose clock isn't started, and a failed read say so", () => {
    expect(text(page({ sim: false }))).toContain(WORDS.notSim);
    expect(text(page({ sim: true, now: null }))).toContain(WORDS.notStarted);
    expect(text(page(new Error("Server down")))).toContain("Server down");
  });

  test("Alerts lists each alert with its moment in the admin's own time, kind and names, or says there are none", () => {
    const out = text(page({ sim: false }, [alert({})], "Alerts"));
    expect(out).toContain("Fri 15 Jan 9:00am");
    expect(out).not.toContain("KST");
    expect(out).toContain(WORDS.kind.feedDown);
    expect(out).toContain("T1 v Gen.G game 1: the live feed is down.");
    expect(out).toContain("game-1");
    expect(text(page({ sim: false }, [], "Alerts"))).toContain(WORDS.noAlerts);
  });

  test("an open alert has a Close key; a closed one says so", () => {
    const open = html(page({ sim: false }, [alert({})], "Alerts"));
    expect(open).toContain(`>${WORDS.close}</button>`);
    const closed = html(page({ sim: false }, [alert({ open: false })], "Alerts"));
    expect(closed).not.toContain(`>${WORDS.close}</button>`);
    expect(closed).toContain(WORDS.closedAlert);
  });

  test("Report shows open alerts by kind, the mismatches and the prices", () => {
    const report: SeasonReport = {
      season: "LCK 2027",
      year: 2027,
      seasons: [
        { year: 2027, sim: false },
        { year: 2026, sim: true },
      ],
      openAlerts: { ...NO_ALERTS, feedDown: 1, pointsMismatch: 2 },
      siteAlerts: { ...NO_ALERTS, pageError: 4 },
      mismatches: 3,
      prices: {
        roles: [{ role: "mid", start: { dearest: { name: "Faker", won: 18_500_000 }, cheapest: { name: "Zeka", won: 15_000_000 } }, end: null }],
        weeks: [{ gameweek: 2, rises: 3, falls: 1 }],
        risers: [{ name: "Faker", won: 400_000 }],
        fallers: [],
      },
    };
    const out = text(page({ sim: false }, [], "Report", report));
    expect(out).toContain("LCK 2027");
    // The season picker opens on the season reported, and offers the sim (spec/15-beta-testing.md:112-113; DA-122).
    const markup = html(page({ sim: false }, [], "Report", report));
    expect(markup).toContain(`aria-label="${WORDS.seasonPicker}"`);
    expect(markup).toContain('<option value="2027" selected="">2027</option><option value="2026">2026 (sim)</option>');
    expect(out).toContain(`${WORDS.kind.feedDown} 1 · ${WORDS.kind.noLaneOpponent} 0 · ${WORDS.kind.pointsMismatch} 2 · ${WORDS.kind.pageError} 0`);
    expect(out).toContain(`${WORDS.siteAlerts}: ${WORDS.kind.feedDown} 0 · `);
    expect(out).toContain(`${WORDS.kind.pageError} 4`);
    expect(out).toContain(`${WORDS.mismatches}: 3`);
    expect(out).toContain("Faker ₩18.5m, Zeka ₩15.0m");
    expect(out).toContain("Week 2: 3 up, 1 down");
    expect(out).toContain(`${WORDS.risers}: Faker ₩0.4m`);
    expect(out).toContain(`${WORDS.fallers}: ${WORDS.none}`);
  });

  test("shut, it says why, offers each open sign-in, and names an account that isn't an admin (#617)", () => {
    const signedOut = text(<Shut line={WORDS.refused({ rule: "signedOut" })} providers={["google", "discord"]} />);
    expect(signedOut).toContain("Sign in as an admin.");
    expect(signedOut).toContain("Sign in with Google");
    expect(signedOut).toContain("Sign in with Discord");
    expect(text(<Shut line={WORDS.refused({ rule: "notAdmin", account: "k57abc" })} />)).toContain("add k57abc to ADMIN_ACCOUNTS");
  });
});

/** A Convex client stand-in: each query's read is `reads[its name]` (a thrown Error when it is one), and every read is counted. */
function fakeConvex(reads: Record<string, unknown>) {
  const counted = { reads: 0 };
  const client = {
    watchQuery: (query: Parameters<typeof getFunctionName>[0]) => ({
      localQueryResult: () => {
        counted.reads += 1;
        const read = reads[getFunctionName(query)];
        if (read instanceof Error) throw read;
        return read;
      },
      onUpdate: () => () => {},
      journal: () => undefined,
    }),
    mutation: () => Promise.reject(new Error("unpressed")),
  } as unknown as ConvexReactClient;
  return { client, counted };
}

/**
 * `Opened` rendered twice with nothing changed, as the browser does once a subscription starts: its hooks
 * run inside this one component, whose render-phase update re-runs them with their state kept.
 */
function RenderedTwice() {
  const [pass, setPass] = useState(1);
  if (pass === 1) setPass(2);
  return Opened({ onRefused: () => {} });
}

const opened = (client: ConvexReactClient) => (
  <ConvexProvider client={client}>
    <RenderedTwice />
  </ConvexProvider>
);

// spec/14-following.md, Lines: none is sent before Craig approves it.
describe("the cheer lines", () => {
  const line: CheerLine = { id: "c1", kind: "cheer", text: "WE BELIEVE.", trigger: "any", weight: 1, approved: false };

  test("each shows its kind, when it fits and its text; one waiting has Approve, one approved says so", () => {
    const out = page(undefined, [], "Lines", undefined, [line, { ...line, id: "p1", kind: "jeer", text: "EXPLAIN.", trigger: "no_transfer", approved: true }]);
    expectInOrder(text(out), ["1 of 2 approved", "WE BELIEVE.", "Approve", "no_transfer", "EXPLAIN.", "Approved"]);
    expect(html(out).match(/aria-label="Approve [^"]+"/g)).toEqual(['aria-label="Approve WE BELIEVE."']);
  });

  test("with none stored it says so and still offers the drafts", () => {
    expectInOrder(text(page(undefined, [], "Lines")), [WORDS.loadDrafts, WORDS.noLines]);
  });
});

// spec/15-beta-testing.md:97: the admin section holds the Sim page and the alert list (#575: it crashed on "Too many re-renders").
describe("the admin section, opened through useQueries (#575)", () => {
  test("an admin sees every tab, reading each query once", () => {
    const { client, counted } = fakeConvex({
      "admin/sim:simState": { sim: true, now: kst(16, 0), gamesLeft: true, weekLeft: false, playing: false, replaying: 0, start: null },
      "admin/alerts:alertList": [],
      "admin/seasonReport:seasonReport": undefined,
      "following/lineStore:adminLines": [],
      "admin/topUps:topUps": undefined,
      "world/streams:streamList": [],
    });
    const out = text(opened(client));
    for (const tab of TABS) expect(out).toContain(TAB_NAMES[tab]);
    expect(out).toContain(WORDS.simDate);
    expect(counted.reads).toBe(12);
  });

  test("an account that isn't an admin renders once, not in a loop", () => {
    const wrong = new ConvexError<AdminRefusal>({ rule: "notAdmin", account: "manager" });
    const { client, counted } = fakeConvex({
      "admin/sim:simState": wrong,
      "admin/alerts:alertList": wrong,
      "admin/seasonReport:seasonReport": wrong,
      "following/lineStore:adminLines": wrong,
      "admin/topUps:topUps": wrong,
      "world/streams:streamList": [],
    });
    expect(() => html(opened(client))).not.toThrow();
    expect(counted.reads).toBe(12);
  });
});

describe("a press's line", () => {
  test("names the day played, its series and any deadline passed", () => {
    expect(playedLine({ to: kst(16, 0), series: 2, deadlines: [1] }, ZONE)).toBe("Fri 15 Jan: 2 series played, Week 1 deadline passed");
    expect(playedLine({ to: kst(17, 0), series: 1, deadlines: [] }, ZONE)).toBe("Sat 16 Jan: 1 series played");
    expect(playedLine({ to: kst(18, 0), series: 9, deadlines: [2, 3] }, ZONE)).toBe("Sun 17 Jan: 9 series played, Week 2, Week 3 deadlines passed");
    expect(playedLine({ to: null, series: 0, deadlines: [] }, ZONE)).toBe(WORDS.noGamesLeft);
  });

  test("says when a second press was ignored (DA-073)", () => {
    expect(playedLine({ ignored: true }, ZONE)).toBe("Ignored: another press had already played that day.");
  });

  test("a moment is written in the admin's own zone, with no label", () => {
    expect(simMoment(kst(15, 17), ZONE)).toBe("Fri 15 Jan 8:00am");
    expect(simMoment(kst(15, 17), "Asia/Seoul")).toBe("Fri 15 Jan 5:00pm");
    expect(simMoment(kst(15, 17), ZONE, false)).toBe("Fri 15 Jan");
  });
});

describe("a sign-in that fails", () => {
  test("is handed back to say, never swallowed", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    const refused = new Error("the provider said no");
    expect(await signInError(() => Promise.reject(refused), "google")).toBe(refused);
    expect(logged).toHaveBeenCalledOnce();
    logged.mockRestore();
    expect(await signInError(() => Promise.resolve(), "google")).toBeUndefined();
  });

  test("shows its error over the sign-in keys, which stay", () => {
    const shut = text(<Shut line={WORDS.refused({ rule: "signedOut" })} providers={["google"]} failed={new Error("the provider said no")} />);
    expectInOrder(shut, [WORDS.failed, "the provider said no", "Sign in with Google"]);
  });
});
