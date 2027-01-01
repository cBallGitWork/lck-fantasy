// @vitest-environment node
import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { COPY, copyText, firstClick, MainAction, type CopyResult } from "../../parts";
import { expectInOrder, html, noop, plain, text } from "../../testing/render";
import { given, Stepped } from "../../testing/steps";
import { CopyKeyFace } from "./CopyKey";
import { EARLY_SELF, JOINABLE, LEAGUE_NAME_MAX, MY_LEAGUES_NOW, NEW_LEAGUE, NEW_LEAGUE_TABLES, NEW_TABLE, PRIVATE_LEAGUE_CAP, REMOVED_FROM, SCORING_WEEKS } from "./fixtures";
import { ELSEWHERE } from "./otherLeagues";
import { codeOf, freeCode, joinBoxCode, joinLine, joinOutcome, makeLeague, nameReason, privateCount, removeManager, renameLeague, withLeague, withoutLeague, type OpenForm } from "./forms";
import { CreatedSheet, CreateSheet, DeleteSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import type { ScoringWeek } from "./types";
import { useSheet } from "./useSheet";
import { joinPausedTill, otherRegionCode, WORDS } from "./words";

const MINE = MY_LEAGUES_NOW;
const TWO_OF_CAP = { count: privateCount(MINE), cap: PRIVATE_LEAGUE_CAP };
const AT_CAP = { count: PRIVATE_LEAGUE_CAP, cap: PRIVATE_LEAGUE_CAP };
const OFFICE_RIFT = makeLeague(NEW_LEAGUE.name, SCORING_WEEKS[0].week, NEW_LEAGUE.code, NEW_TABLE, { tables: NEW_LEAGUE_TABLES });
const resolves = () => Promise.resolve(true);

const disabledKey = (out: string, label: string) => new RegExp(`<button[^>]*disabled=""[^>]*>${label}</button>`).test(out);

describe("each sheet holds its picture's content in order", () => {
  test("create.html: name with its count, the week scoring starts, Back, Create, the private count", () => {
    const sheet = <CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={TWO_OF_CAP} initialName={NEW_LEAGUE.name} onCreate={resolves} onClose={noop} />;
    expectInOrder(text(sheet), ["✕", "Create a league", "Name", "11 / 30", "Counts from", "Week 3 · Wed 13 Jan", "Back", "Create", "Private leagues: 2 of 25"]);
    expect(html(sheet)).toContain('value="Office Rift"');
    expect(html(sheet)).toContain('maxLength="30"');
  });

  test("create.html: this week is chosen first, and later weeks follow", () => {
    expectInOrder(html(<CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={TWO_OF_CAP} onCreate={resolves} onClose={noop} />), [
      '<option value="3" selected="">Week 3',
      "Week 4 · Wed 20 Jan",
      "Week 5 · Wed 27 Jan",
    ]);
  });

  test("spec/08: a sheet left open as a week passes sends the week its box shows, the list's first (#1216)", () => {
    const onCreate = vi.fn(resolves);
    const [passed, next, later] = SCORING_WEEKS as [ScoringWeek, ScoringWeek, ScoringWeek];
    let draws = 0;
    const sheet = () => CreateSheet({ weeks: draws++ === 0 ? [passed, next] : [next, later], nameMax: LEAGUE_NAME_MAX, privates: TWO_OF_CAP, initialName: NEW_LEAGUE.name, onCreate, onClose: noop });
    const page = html(<Stepped draw={sheet} steps={[noop, (drawn) => given(drawn, MainAction).onClick?.()]} />);
    expect(page).toContain(`<option value="${next.week}" selected="">`);
    expect(onCreate).toHaveBeenCalledWith(NEW_LEAGUE.name, next.week);
  });

  test("create.html: Create waits for a name", () => {
    const empty = html(<CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={TWO_OF_CAP} onCreate={resolves} onClose={noop} />);
    expect(empty).toContain("No name");
    expect(disabledKey(empty, "Create")).toBe(true);
  });

  test("spec/08: at the cap, Create and Join refuse and say why", () => {
    const create = html(<CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={AT_CAP} initialName="Full" onCreate={resolves} onClose={noop} />);
    expect(create).toContain("25 leagues already");
    expect(disabledKey(create, "Create")).toBe(true);
    const join = html(<JoinSheet privates={AT_CAP} initialCode="GANK-4TQ1" onJoin={resolves} onClose={noop} />);
    expect(join).toContain("25 leagues already");
    expect(disabledKey(join, "Join")).toBe(true);
  });

  test("Create and Join are forms, so Enter in their box, or a phone's Go, sends them (tests/browser.test.ts)", () => {
    expect(html(<CreateSheet weeks={SCORING_WEEKS} nameMax={LEAGUE_NAME_MAX} privates={TWO_OF_CAP} onCreate={resolves} onClose={noop} />)).toContain("<form>");
    expect(html(<JoinSheet privates={TWO_OF_CAP} onJoin={resolves} onClose={noop} />)).toContain("<form>");
  });

  test("created.html: the name, its first week, the code with Copy code and Copy link, then Open league", () => {
    const sheet = <CreatedSheet league={OFFICE_RIFT.view} onCopyCode={resolves} onCopyLink={resolves} onClose={noop} />;
    expectInOrder(text(sheet), ["Office Rift", "Counts from Week 3", "OFF-9R3D", "Copy code", "Copy link", "Open league"]);
    expect(html(sheet)).toContain('href="/leagues/off-9r3d"');
  });

  test("join.html: a code or link, Back, Join, the private count", () => {
    const sheet = <JoinSheet privates={TWO_OF_CAP} initialCode="GANK-4TQ1" onJoin={resolves} onClose={noop} />;
    expectInOrder(text(sheet), ["Join a league", "Code or link", "Back", "Join", "Private leagues: 2 of 25"]);
    expect(html(sheet)).toContain('value="GANK-4TQ1"');
  });

  test("join-bad.html: a code that finds nothing says the spec's line under the field, after the warning mark, the field edged", () => {
    const sheet = html(<JoinSheet privates={TWO_OF_CAP} initialCode="NOPE" error={WORDS.noSuchCode} onJoin={resolves} onClose={noop} />);
    expect(plain(sheet)).toContain("No league with that code");
    expect(sheet).toContain("field__box--error");
    expect(sheet).toMatch(/<p [^>]*class="field__error"><svg class="warn-mark"/);
  });

  test("leave.html: the league, your rank of its size, Back, Leave on a red edge", () => {
    const sheet = <LeaveSheet name="Flol Discord" rank={14} size={86} onLeave={noop} onClose={noop} />;
    expectInOrder(text(sheet), ["Leave Flol Discord?", "14th of 86", "Back", "Leave"]);
    expect(html(sheet)).toContain('class="outlined-key key-outlined outlined-key--ends"');
  });

  test("remove.html: the team, that they can't rejoin, Back, Remove on a red edge (spec/08)", () => {
    const sheet = <RemoveSheet team="Zeus Juice" onRemove={noop} onClose={noop} />;
    expectInOrder(text(sheet), ["Remove Zeus Juice?", "They can't rejoin.", "Back", "Remove"]);
    expect(html(sheet)).toContain('class="outlined-key key-outlined outlined-key--ends"');
  });

  test("delete.html: the league, its size and first week, Back, Delete league on a red edge, never gold", () => {
    const sheet = <DeleteSheet name="Pub League" size={12} scoringFrom={1} onDelete={noop} onClose={noop} />;
    expectInOrder(text(sheet), ["Delete Pub League?", "12 managers · scoring from Week 1", "Back", "Delete league"]);
    expect(html(sheet)).toContain('class="outlined-key key-outlined outlined-key--ends"');
    expect(html(sheet)).not.toContain("main-action");
    expect(text(<DeleteSheet name="Office Rift" size={1} scoringFrom={3} onDelete={noop} onClose={noop} />)).toContain("1 manager · scoring from Week 3");
  });
});

describe("what the forms do to the leagues", () => {
  test("the private count counts only private leagues", () => {
    expect(privateCount(MINE)).toBe(2);
  });

  test("spec/08: a new league scoring from a later week has no table and no rank yet, in the list and its table alike", () => {
    const startsOn = { week: 15, starts: "11 Aug" };
    const made = makeLeague("Office Rift", 15, "OFF-9R3D", NEW_TABLE, { startsOn, members: [EARLY_SELF] });
    expect(made.summary).toEqual({ id: "off-9r3d", name: "Office Rift", kind: "private", mark: { kind: "group" }, rank: null, move: null, size: 1 });
    expect(made.view).toMatchObject({ id: "off-9r3d", code: "OFF-9R3D", scoringFrom: 15, role: "maker", tables: {}, startsOn, members: [EARLY_SELF] });
  });

  test("a new league scoring from this week has its maker first of one, on its Season and Split 1 tables", () => {
    expect(OFFICE_RIFT.summary.rank).toBe(1);
    for (const tab of ["Season", "Split 1"]) {
      const rows = OFFICE_RIFT.view.tables[tab]?.rows ?? [];
      expect(rows.map((r) => [r.rank, r.mine])).toEqual([[1, true]]);
    }
    expect(OFFICE_RIFT.view.startsOn).toBeUndefined();
  });

  test("spec/09: a name of spaces alone is no name, for Create and Rename alike", () => {
    expect(nameReason("")).toBe("No name");
    expect(nameReason("   ")).toBe("No name");
    expect(nameReason(" Office Rift ")).toBeUndefined();
  });

  test("a league made or joined joins the list's end and opens its own table", () => {
    const after = withLeague(MINE, OFFICE_RIFT);
    expect(after.list.map((l) => l.name).slice(-2)).toEqual(["Flol Discord", "Office Rift"]);
    expect(after.views["off-9r3d"]?.name).toBe("Office Rift");
  });

  test("a second league made gets a code of its own", () => {
    expect(freeCode(NEW_LEAGUE.code, MINE)).toBe("OFF-9R3D");
    expect(freeCode(NEW_LEAGUE.code, withLeague(MINE, OFFICE_RIFT))).toBe("OFF-9R3D-2");
  });

  test("leaving or deleting drops only that league, from the list and its table", () => {
    const after = withoutLeague(MINE, "pub-league");
    expect(after.list.map((l) => l.id)).toEqual(["overall", "united-kingdom", "t1-supporters", "flol-discord"]);
    expect("pub-league" in after.views).toBe(false);
    expect("flol-discord" in after.views).toBe(true);
  });

  test("renaming changes only that league's name, in the list and its table", () => {
    const after = renameLeague(MINE, "pub-league", "Pub Quiz");
    expect(after.list.filter((l) => l.kind === "private").map((l) => l.name)).toEqual(["Pub Quiz", "Flol Discord"]);
    expect(after.views["pub-league"]?.name).toBe("Pub Quiz");
    expect(after.views["flol-discord"]?.name).toBe("Flol Discord");
  });

  test("removing a manager drops their row from the league's tables, the league one smaller", () => {
    const after = removeManager(MINE, "pub-league", "priya-shah");
    const rows = after.views["pub-league"]?.tables.Season?.rows ?? [];
    expect(rows.map((r) => r.managerId)).not.toContain("priya-shah");
    expect(rows).toHaveLength(11);
    expect(after.list.find((l) => l.id === "pub-league")?.size).toBe(11);
  });
});

describe("copying a code or link", () => {
  afterEach(() => vi.unstubAllGlobals());

  test("says it copied once the clipboard holds it, so the key can read Copied", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyText("Copy code", "OFF-9R3D")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("OFF-9R3D");
  });

  test("says it didn't where there is no clipboard or it refuses, and logs why", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(noop);
    vi.stubGlobal("navigator", {});
    expect(await copyText("Copy code", "OFF-9R3D")).toBe(false);
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error("denied")) } });
    expect(await copyText("Copy link", "x")).toBe(false);
    expect(logged).toHaveBeenCalledTimes(2);
    logged.mockRestore();
  });

  test("LG-830: a refused copy says so beside the key, after the warning mark (plate.md, States: Error)", () => {
    const face = (result: CopyResult) => html(<CopyKeyFace result={result} onPress={noop}>{COPY.link}</CopyKeyFace>);
    expectInOrder(plain(face("failed")), [COPY.link, COPY.failed]);
    expect(face("failed")).toMatch(/role="alert"><svg class="warn-mark"/);
    expect(plain(face("copied"))).toBe(COPY.copied);
    expect(plain(face(null))).toBe(COPY.link);
  });
});

describe("the sheet over the page", () => {
  test("closes as the page moves to another league, and stays open while it doesn't", () => {
    const seen: OpenForm[] = [];
    let page: { sheet: ReturnType<typeof useSheet>; moveTo: (league: string) => void };
    const usePage = () => {
      const [league, moveTo] = useState("pub-league");
      page = { sheet: useSheet(league, null), moveTo };
      return null;
    };
    const look = () => seen.push(page.sheet.form);
    html(<Stepped draw={usePage} steps={[() => page.sheet.open({ kind: "join" }), look, () => page.moveTo("flol-discord"), look]} />);
    expect(seen).toEqual([{ kind: "join" }, null]);
  });

  test("#1054: opened before any league is open, it stays open as one opens, and closes as the page then moves", () => {
    const seen: OpenForm[] = [];
    let page: { sheet: ReturnType<typeof useSheet>; moveTo: (league: string) => void };
    const usePage = () => {
      const [league, moveTo] = useState<string>();
      page = { sheet: useSheet(league, { kind: "join" }), moveTo };
      return null;
    };
    const look = () => seen.push(page.sheet.form);
    html(<Stepped draw={usePage} steps={[look, () => page.moveTo("overall"), look, () => page.moveTo("pub-league"), look]} />);
    expect(seen).toEqual([{ kind: "join" }, { kind: "join" }, null]);
  });
});

describe("a sheet's dim", () => {
  test("closes on a click, but not on a double-click's second, which lands on the sheet the first opened", () => {
    const closes = (detail: number) => {
      const onClose = vi.fn();
      firstClick(onClose)({ detail });
      return onClose.mock.calls.length === 1;
    };
    expect(closes(1)).toBe(true);
    expect(closes(0)).toBe(true);
    expect(closes(2)).toBe(false);
  });
});

describe("Join's three outcomes (spec/08, Private leagues)", () => {
  const join = (code: string) => joinOutcome(MINE, JOINABLE, REMOVED_FROM, ELSEWHERE, code);
  const noCode = (code: string) => ({ kind: "refused", refused: { rule: "noCode", code } });

  test("a code finds its league typed in any case, or inside a link, to join", () => {
    expect(codeOf(" gank-4tq1 ")).toBe("GANK-4TQ1");
    const found = join("https://example.test/join/gank-4tq1");
    expect(found.kind === "join" && found.entry.view.name).toBe("Gank Squad");
  });

  test("LG-809: a pasted link with a trailing /, a ?query or a #part still names its code (spec/08-leagues.md:48)", () => {
    const link = "https://example.test/leagues/join/gank-4tq1";
    for (const pasted of [`${link}/`, `${link}?utm_source=x`, `${link}#x`, `${link}/?utm_source=x#x`, ` ${link} `]) {
      expect(codeOf(pasted), pasted).toBe("GANK-4TQ1");
      const found = join(pasted);
      expect(found.kind === "join" && found.entry.view.name, pasted).toBe("Gank Squad");
    }
  });

  test("a code no league has finds nothing", () => {
    expect(join("NOPE-0000")).toEqual(noCode("NOPE-0000"));
    expect(join("ZZZZ-9999")).toEqual(noCode("ZZZZ-9999"));
  });

  test("the Join box opens empty, so Join joins nothing the manager didn't type; a link fills its code in", () => {
    expect(joinBoxCode()).toBe("");
    expect(joinBoxCode("gank-4tq1")).toBe("GANK-4TQ1");
    expect(joinBoxCode(undefined, "GANK-4TQ9")).toBe("GANK-4TQ9");
    const empty = html(<JoinSheet privates={TWO_OF_CAP} initialCode={joinBoxCode()} onJoin={resolves} onClose={noop} />);
    expect(empty).toContain("No code");
    expect(disabledKey(empty, "Join")).toBe(true);
  });

  test("a removed manager's code finds nothing either, so the ban isn't announced", () => {
    expect(join("DRGN-5PX3")).toEqual(noCode("DRGN-5PX3"));
  });

  test("a code for a league the manager is in opens its table, with no error", () => {
    expect(join("pub-7k2q")).toEqual({ kind: "open", id: "pub-league" });
  });

  test("LG-088: a code for another region's league names that region, not No league with that code (spec/08-leagues.md:88)", () => {
    expect(join("knpe-8wq4")).toEqual({ kind: "refused", refused: { rule: "otherRegion", competition: "LEC" } });
    expect(joinLine({ rule: "otherRegion", competition: "LEC" }, "UTC")).toBe(otherRegionCode("LEC"));
    expect(joinLine({ rule: "noCode", code: "NOPE-0000" }, "UTC")).toBe(WORDS.noSuchCode);
  });

  test("LG-808: Join paused after too many wrong codes says when it opens again, in the manager's zone (spec/08-leagues.md:86)", () => {
    expect(joinLine({ rule: "joinPaused", retryAt: Date.UTC(2027, 0, 13, 15, 40) }, "Europe/London")).toBe(joinPausedTill("Wed 13 Jan 3:40pm"));
  });
});
