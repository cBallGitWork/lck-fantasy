// @vitest-environment node
import { describe, expect, test } from "vitest";
import { DEV_STATES } from "../../app/devStates";
import { MADE_UP_MANAGER_NAMES } from "../../fixtures/managers";
import { expectInOrder, htmlAt, plain, text } from "../../testing/render";
import { TableBody } from "./LeagueTable";
import type { LeagueView, StandingRow } from "./types";
import { chaseText, WORDS } from "./words";

const noop = () => undefined;

describe("the page", () => {
  test("LG-039: /leagues, as Leagues in the top bar, opens Overall on its Season tab, its name and your rank in the head, your leagues on the right (spec/08-leagues.md:156, :158)", async () => {
    const out = await htmlAt("/leagues");
    expect(out).toContain('data-screen="leagues"');
    expectInOrder(plain(out), ["Leagues", "Overall", "Rank 48,211", "Overall", "Season", "Unkillable FC", "Your leagues", "Overall · Emerald I", "48,211", "6,904", "of 712,480", "Create a league", "Join a league"]);
    expect(out).toMatch(/leagues__list-row--on[^>]*>.*?Overall/);
    expect(out).toMatch(/aria-pressed="true"[^>]*>Season</);
  });

  test("opening a private league puts its name and your rank in the page's head, with no hangul under the title", async () => {
    const out = await htmlAt("/leagues/pub-league");
    expect(out).toMatch(/<b class="leagues__open-name"><bdi>Pub League<\/bdi><\/b><b class="leagues__figure display-face num"><span class="unseen">Rank <\/span>2nd<\/b>/);
    expect(plain(out)).not.toMatch(/[\uac00-\ud7a3]/);
  });

  test("an address naming no league leaves the head with the page's name alone", async () => {
    const out = await htmlAt("/leagues/nobody");
    expect(out).not.toContain("leagues__open-name");
    expect(out).not.toContain("leagues__figure");
  });

  test("a league in the list opens its table", async () => {
    expect(await htmlAt("/leagues/flol-discord")).toContain("FLOL-22XB");
    expect(await htmlAt("/leagues/overall")).toContain("Unkillable FC");
  });

  test("LG-813: an address naming no league says so, never another league's table under it (plate.md, States: Empty)", async () => {
    const out = await htmlAt("/leagues/nobody");
    expectInOrder(plain(out), ["Leagues", WORDS.noSuchLeague, "Your leagues", "Pub League"]);
    expect(plain(out)).not.toMatch(/PUB-7K2Q|Unkillable FC/);
    expect(out).not.toContain("leagues__list-row--on");
  });

  test("an address that is a word every object holds is no league either: it says so, never a blank page", async () => {
    for (const id of ["constructor", "toString", "__proto__"]) expect(plain(await htmlAt(`/leagues/${id}`)), id).toContain(WORDS.noSuchLeague);
  });

  test("spec/08: a league's link opens Join a league with its code in, and joins nobody until Join is pressed", async () => {
    const out = await htmlAt("/leagues/join/gank-4tq1");
    expectInOrder(plain(out), ["Join a league", "Code or link", "Back", "Join"]);
    expect(out).toContain('value="GANK-4TQ1"');
    expect(plain(out)).not.toContain("Gank Squad");
  });

  test("spec/08: no manager's own name is drawn, only his team's: not in a row, a head, a sheet, a key's name or a hover, on any league or picture state", async () => {
    const states = DEV_STATES.filter((s) => s.page === "leagues").map((s) => s.url);
    expect(states.length).toBeGreaterThan(0);
    expect(MADE_UP_MANAGER_NAMES).toContain("Priya Shah");
    for (const url of ["/leagues", "/leagues/pub-league", "/leagues/flol-discord", ...states]) {
      const out = await htmlAt(url);
      expect(out, url).toContain('data-screen="leagues"');
      expect(MADE_UP_MANAGER_NAMES.filter((name) => out.includes(name)), url).toEqual([]);
    }
  });

  test("a row opens that manager's team", async () => {
    expect(await htmlAt("/leagues/pub-league")).toContain('href="/manager/tom-reid"');
  });

  test("a table with no made-up data says so, never loads forever", async () => {
    const out = await htmlAt("/leagues/united-kingdom");
    expect(out).toContain("No table yet");
    expect(out).not.toContain("Loading");
  });

  test("unranked.html: before gameweek 1 is final, Overall has no table, only when Week 1 starts (spec/08)", async () => {
    const out = plain(await htmlAt("/leagues/overall?state=unranked"));
    expectInOrder(out, ["Overall", "Season", "No table yet", "Week 1 starts Wed 30 Dec", "Overall · Unranked"]);
    expect(out).not.toContain("Legend");
    expect(out).not.toContain("Find me");
  });

  test("soon.html: a league with no table yet shows who is in it and when it starts, with no tabs and no manager's own name (Craig, 1 Jan 2027)", async () => {
    const out = await htmlAt("/leagues?state=soon");
    expectInOrder(plain(out), ["Office Rift", "LCK 2027", "8 managers", "Week 4 starts Wed 20 Jan 7:45am", "Team", "Supports", "Baron Steal FC", "T1", "Bang Bang Bot", "GEN"]);
    expect(plain(out)).not.toMatch(/No table yet|from Week 4|Min Seo/);
    expect(out).not.toContain("leagues__which");
    expect(out.match(/leagues__mine/g)).toHaveLength(1);
    expect(out).toContain('href="/manager/');
  });

  test("LG-812: a league you're not in opens by its address, its table and nothing to join it with; your list marks none (spec/08-leagues.md:73)", async () => {
    const out = await htmlAt("/leagues/gank-squad");
    expectInOrder(plain(out), ["Leagues", "Gank Squad", "LCK 2027 · from Week 2", "No table yet", "Your leagues", "Pub League"]);
    expect(plain(out)).not.toMatch(/GANK-4TQ1|Copy link|Leave|No such league/);
    expect(out).not.toContain("leagues__list-row--on");
  });

  test("LG-819: a league deleted as you view it says so, and gives way to your leagues (spec/08-leagues.md:77)", async () => {
    for (const at of ["/leagues?state=deleted", "/leagues/sunday-scrims"]) {
      const out = await htmlAt(at);
      expectInOrder(plain(out), ["Overall", "Unkillable FC", "Your leagues"]);
      expect(out, at).toContain(`<div class="toast" aria-hidden="true">${WORDS.leagueDeleted}</div>`);
      expect(plain(out), at).not.toContain(WORDS.noSuchLeague);
    }
  });
});

describe("under a country or team league's name", () => {
  test("the season stands on its Season tab, as under every league's (spec/08-leagues.md:199)", async () => {
    expectInOrder(plain(await htmlAt("/leagues/united-kingdom")), ["Leagues", "United KingdomLCK 2027Season", "Your leagues"]);
  });
});

describe("words", () => {
  test("the chase tag reads points to the rank above, or the lead when 1st", () => {
    expect(chaseText({ kind: "chasing", points: 16, rank: 1 })).toBe("16 pts to 1st");
    expect(chaseText({ kind: "chasing", points: 1, rank: 2 })).toBe("1 pt to 2nd");
    expect(chaseText({ kind: "clear", points: 16 })).toBe("+16 clear");
  });
});

test("two teams on the same total: a link under the table opens the rule on ties; none where every total differs (spec/08, Tables)", () => {
  const league = { name: "Office", kind: "private", role: "member", code: "", week: 1, deadlinePassed: true } as unknown as LeagueView;
  const row = (rank: number, total: number) => ({ rank, move: 0, team: `Team ${rank}`, country: "GB", managerId: String(rank), week: total, total, mine: false }) as unknown as StandingRow;
  const body = (...totals: number[]) => text(<TableBody league={league} table={{ rows: totals.map((total, i) => row(i + 1, total)), pages: 1 }} onRetry={noop} page={1} onPage={noop} onFindMe={noop} />);
  expect(body(76, 76, 68)).toContain(WORDS.ties);
  expect(body(76, 75, 68)).not.toContain(WORDS.ties);
});
