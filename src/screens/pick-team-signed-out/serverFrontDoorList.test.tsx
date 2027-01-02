// @vitest-environment node
// The front door's list on a deployment, with a squad kept in this browser (spec/09, Picking as a guest).
import { afterRender, ANEW, browser, FULL, open, reads, SAVE_OFF, server } from "./serverFrontDoor";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PATHS } from "../../paths";
import { browserZone, momentIn, teamFull } from "../../parts";
import { MS_PER_MINUTE } from "../../../shared/time";
import { expectInOrder, plain, routerAt } from "../../testing/render";
import { STATS } from "../../testing/serverWeek";
import { COMPETITION_ID, PLAYERS, RULES } from "./fixtures";
import { keepGuestSquad, readGuestSquad } from "./guestSquad";
import { autoFilled, EMPTY_SQUAD, pickOf, removeAt, stillListed, unpicked } from "./pick";
import { WORDS } from "./words";

// A tester on the old page (24 Dec 2026): a deadline with no date or countdown.
describe("the head's deadline on the server", () => {
  const LEFT = (9 * 60 + 45) * MS_PER_MINUTE;

  test("it shows the deadline's day and time, and counts down by the sim's clock on the sim", () => {
    const read = reads(PLAYERS);
    server.frontDoor = { ...read, simNow: read.deadline - LEFT };
    const { markup } = open();
    expectInOrder(plain(markup), ["Pick your squad", "Split 1 Week 4", "Deadline", momentIn(read.deadline, browserZone()), "9h 45m"]);
    expect(momentIn(read.deadline, "Europe/London")).toBe("Wed 20 Jan 7:45am");
  });

  test("on the real site it counts down by the real time", () => {
    const read = reads(PLAYERS);
    const clock = vi.spyOn(Date, "now").mockReturnValue(read.deadline - LEFT - MS_PER_MINUTE);
    expect(plain(open().markup)).toContain("9h 46m");
    clock.mockRestore();
  });
});

describe("the week's series on the server (What binds 7 and 11)", () => {
  test("a team's opponents show with their days, in the order played, the same in the list and on a picked row", () => {
    keepGuestSquad(browser, COMPETITION_ID, EMPTY_SQUAD);
    expect(plain(open().markup)).toMatch(/T1 Faker[^+]*? 20\/01 v KT · 23\/01 v HLE/);
    const keria = PLAYERS.find((p) => p.name === "Keria")!;
    keepGuestSquad(browser, COMPETITION_ID, { starters: [{ slot: "support", pick: pickOf(keria) }], bench: [] });
    expectInOrder(plain(open().markup), ["T1 Keria", "20/01 v KT", "23/01 v HLE"]);
  });

  test("the page waits for them, so a row doesn't change as they come", () => {
    server.schedule = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
  });
});

describe("each one's season on the server (#678)", () => {
  test("the list shows Stats' points and Owned %, a dash where none, and sorts by Points", () => {
    keepGuestSquad(browser, COMPETITION_ID, EMPTY_SQUAD);
    server.stats = STATS;
    expectInOrder(plain(open().markup), ["Season", "T1 Faker ₩", "Season 21", "40% owned", "— — —"]);
  });

  test("the page waits for them, so the list's first sort is set from its points", () => {
    server.stats = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
  });
});

describe("a kept squad against the server's list (spec/09, Picking as a guest; #695)", () => {
  test("everyone still listed: all nine come back, and Save team is on", () => {
    const { markup } = open();
    expect(plain(markup)).toContain("Picked 9 / 9");
    expect(markup).not.toMatch(SAVE_OFF);
  });

  test("AC-824: a player who has left comes back as an empty slot, the rest kept, and Save team is off until it is filled", () => {
    const gone = FULL.starters.find((s) => s.slot === "mid")!.pick;
    server.frontDoor = reads(PLAYERS.filter((p) => pickOf(p).id !== gone.id));
    const { markup } = open();
    expect(plain(markup)).toContain("Picked 8 / 9");
    expect(markup).toMatch(SAVE_OFF);
    expect(markup).not.toMatch(new RegExp(`disabled="">${WORDS.autoFill}`));
  });

  test("a kept player who has changed team counts for his team now, so Save team sends what the server lists", () => {
    const mid = FULL.starters.find((s) => s.slot === "mid")!.pick;
    const moved = PLAYERS.map((p) => (pickOf(p).id === mid.id ? { ...p, team: "NEW" } : p));
    expect(stillListed(FULL, moved).starters.find((s) => s.slot === "mid")!.pick).toEqual({ ...mid, teamId: "NEW" });
    expect(stillListed(FULL, moved).bench).toEqual(FULL.bench);
  });

  // spec/01, The coach: he is kept even over the cap, and the next confirm is refused until it is back within it.
  describe("kept players who have moved to one team put it over the cap", () => {
    const cap = RULES.squad.teamCap!;
    const movers = new Set(FULL.starters.filter((s) => s.slot !== "coach").slice(0, cap + 1).map((s) => s.pick.id));
    const moved = PLAYERS.map((p) => (movers.has(pickOf(p).id) ? { ...p, team: "NEW" } : p));

    test("Save team is off, saying why, as the server would refuse it", () => {
      server.frontDoor = reads(moved);
      const { markup } = open();
      expectInOrder(plain(markup), ["Picked 9 / 9", "Team cap", `NEW ${cap + 1} / ${cap}`, teamFull(cap, "NEW")]);
      expect(markup).toMatch(SAVE_OFF);
    });

    test("Auto-fill leaves the squad as it was, never whole and over the cap", () => {
      const short = stillListed({ ...FULL, bench: [] }, moved);
      expect(autoFilled(short, moved, RULES, () => 0.5)).toEqual(short);
    });
  });

  test("while the players load, nobody is taken for gone: the kept squad stays whole", () => {
    server.frontDoor = undefined;
    expect(open().markup).toContain(`aria-label="${WORDS.loading}"`);
    afterRender();
    expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: FULL });
  });
});

// #1203: Buy on a card opened from this page's list comes back here for anyone with no team to transfer him into.
describe("back from a card's Buy (spec/12, The player card, Buttons, by where it opened)", () => {
  const WHO = {
    "signed out": () => open(false, routerAt(at)),
    "signed in with no team": () => ((server.hasTeam = false), open(true, routerAt(at))),
    "owing a new split's nine": () => ((server.hasTeam = true), (server.week = ANEW), open(true, routerAt(at))),
  };
  let at = "";
  /** A row's own markup: his name's link to its `</li>`. */
  const rowOf = (markup: string, id: string) => markup.split("<li ").find((row) => row.includes(`href="/${id}?`))!;

  describe.each([
    { slot: "mid", role: "Mid", card: "player" },
    { slot: "coach", role: "Coach", card: "coach" },
  ] as const)("for a $card with his place empty", ({ slot, role, card }) => {
    const kept = removeAt(FULL, slot);
    const him = unpicked(kept, PLAYERS).find((p) => p.role === slot)!;
    const id = `${card}/${pickOf(him).id.toLowerCase()}`;
    beforeEach(() => {
      keepGuestSquad(browser, COMPETITION_ID, kept);
      at = `${PATHS.createTeam}?buy=${pickOf(him).id.toLowerCase()}`;
    });

    test.each(Object.keys(WHO) as (keyof typeof WHO)[])("%s: the list is on his role with his row framed, the kept squad untouched", (who) => {
      const { markup, navigate } = WHO[who]();
      afterRender();
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(markup).toMatch(new RegExp(`role-strip__cell--on" aria-pressed="true">(?:(?!</button>).)*</svg>${role}<`));
      expect(rowOf(markup, id)).toMatch(/^class="player-table__row player-table__row--shown"/);
      expect(markup.match(/player-table__row--shown/g)).toHaveLength(1);
      expect(plain(markup)).toContain("Picked 8 / 9");
      expect(readGuestSquad(browser, COMPETITION_ID)).toEqual({ kept: "squad", squad: kept });
    });
  });

  test("one already picked, or named by nobody, frames no row and leaves the list on every role", () => {
    const picked = PLAYERS.find((p) => !unpicked(FULL, PLAYERS).includes(p))!;
    for (const buying of [pickOf(picked).id.toLowerCase(), "nobody"]) {
      at = `${PATHS.createTeam}?buy=${buying}`;
      const { markup } = open(false, routerAt(at));
      expect(markup).not.toContain("player-table__row--shown");
      expect(markup).toMatch(/role-strip__cell--on" aria-pressed="true">All roles</);
    }
  });

  // #1286: a later card's ✕ steps back to this page's place in history, which must no longer hold the Buy.
  test("his Buy is used once: the address drops it in place, unscrolled, so a later card's ✕ comes back to no frame and every role", () => {
    const kept = removeAt(FULL, "mid");
    const him = unpicked(kept, PLAYERS).find((p) => p.role === "mid")!;
    keepGuestSquad(browser, COMPETITION_ID, kept);
    const { navigate } = open(false, routerAt(`${PATHS.createTeam}?buy=${pickOf(him).id.toLowerCase()}`));
    afterRender();
    expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: ".", replace: true, resetScroll: false }));
    const [{ search }] = navigate.mock.calls[0] as [{ search: (now: Record<string, unknown>) => Record<string, unknown> }];
    expect(search({ buy: "chovy", state: "part" })).toEqual({ state: "part" });
    // Back on the address it left, his place still empty.
    const { markup, navigate: again } = open(false, routerAt(PATHS.createTeam));
    afterRender();
    expect(again).not.toHaveBeenCalled();
    expect(markup).not.toContain("player-table__row--shown");
    expect(markup).toMatch(/role-strip__cell--on" aria-pressed="true">All roles</);
  });
});
