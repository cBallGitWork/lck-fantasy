// @vitest-environment node
import { describe, expect, test } from "vitest";
import { expectInOrder, html, noop, plain } from "../../testing/render";
import { LEAGUE_LIST, NEW_LEAGUE, NEW_LEAGUE_TABLES, NEW_TABLE, PRIVATE_LEAGUE_CAP } from "./fixtures";
import { makeLeague, privateCount } from "./forms";
import { LeagueList } from "./LeagueList";
import { AT_CAP, UNRANKED } from "./stateFixtures";

const PRIVATES = { count: 2, cap: PRIVATE_LEAGUE_CAP };

describe("your leagues (the side list)", () => {
  const list = (leagues = LEAGUE_LIST, privates = PRIVATES) => html(<LeagueList leagues={leagues} openId="pub-league" privates={privates} onCreate={noop} onJoin={noop} />);

  test("Overall with your tier, `Overall · Emerald I`, then your country and team; each with its mark: the tier's crest, the flag, the team's crest; a private league has none", () => {
    const markup = list();
    expectInOrder(plain(markup), ["Your leagues", "General", "Overall · Emerald I", "48,211", "of 712,480", "United Kingdom", "T1 supporters", "Private", "Pub League", "2", "12 managers", "Flol Discord"]);
    expectInOrder(markup, ['class="tier-crest tier-ink--emerald leagues__mark-crest', 'class="flag', "T1 crest", "Pub League"]);
    expect(markup).toMatch(/<span class="leagues__list-mark"><\/span><span class="leagues__list-name"><bdi>Pub League/);
  });

  describe("from the season's second split, your rank in it has its own row under Overall's (spec/08)", () => {
    const withSplit = (open: boolean, openId = "overall") =>
      html(<LeagueList leagues={LEAGUE_LIST} openId={openId} split={{ name: "Split 2", rank: 31_406, move: 2118, size: 712_480, open, onOpen: noop, onSeason: noop }} privates={PRIVATES} onCreate={noop} onJoin={noop} />);

    test("after Overall's and before your country's", () => {
      expectInOrder(plain(withSplit(false)), ["Overall · Emerald I", "48,211", "Overall · Split 2", "31,406", "2,118", "of 712,480", "United Kingdom"]);
      expect(plain(list())).not.toContain("Split 2");
    });

    test("only one of the two is marked open", () => {
      expect(withSplit(true).match(/leagues__list-row--on/g)).toHaveLength(1);
      expect(withSplit(true)).toMatch(/<button[^>]*leagues__list-row--on/);
      expect(withSplit(false).match(/leagues__list-row--on/g)).toHaveLength(1);
      expect(withSplit(false)).not.toMatch(/<button[^>]*leagues__list-row--on/);
    });
  });

  test("Create a league and Join a league are both outlined keys, neither filled", () => {
    const markup = list();
    expect(markup.match(/<button[^>]*class="[^"]*outlined-key[^"]*"[^>]*>(Create a league|Join a league)<\/button>/g)).toHaveLength(2);
    expect(markup).not.toContain("main-action");
  });

  test("the open league's row carries no arrow; every other row ends with one", () => {
    const markup = list();
    expect(markup).not.toMatch(/leagues__list-row--on[^>]*>(?:(?!<\/a>).)*leagues__list-go/);
    expect(markup.match(/leagues__list-go/g)).toHaveLength(LEAGUE_LIST.length - 1);
  });

  test("LG-141: Overall's tier carries its hover, as Home's does (spec/12-pages.md:411)", () => {
    expect(list()).toMatch(/class="hint">Emerald I<span class="hint__line" role="tooltip"[^>]*>Overall rank as a LoL tier</);
  });

  test("LG-159: a private league's rank is a plain number, as every rank (spec/12-pages.md:140): Pub League 3, not 3rd", () => {
    const third = LEAGUE_LIST.map((l) => (l.id === "pub-league" ? { ...l, rank: 3 } : l));
    const markup = list(third);
    expectInOrder(markup, ["Pub League", '<b class="leagues__list-rank num">3</b>', "12 managers"]);
    expect(plain(markup)).not.toContain("3rd");
  });

  test("a new league, its maker alone, reads 1 manager", () => {
    const made = makeLeague(NEW_LEAGUE.name, 3, NEW_LEAGUE.code, NEW_TABLE, { tables: NEW_LEAGUE_TABLES });
    const markup = list([...LEAGUE_LIST, made.summary]);
    expectInOrder(markup, ["Office Rift", '<b class="leagues__list-rank num">1</b>', "1 manager", "Create a league"]);
    expect(plain(markup)).not.toContain("1 managers");
  });

  test("spec/08: a new league scoring from next week has no rank in the list, as its table has none yet", () => {
    const made = makeLeague(NEW_LEAGUE.name, 4, NEW_LEAGUE.code, NEW_TABLE, { startsOn: { week: 4, starts: "20 Jan" } });
    const markup = list([...LEAGUE_LIST, made.summary]);
    expectInOrder(plain(markup), ["Office Rift", "1 manager", "Create a league"]);
    expect(markup.slice(markup.indexOf("Office Rift"))).not.toContain('<b class="leagues__list-rank num">1</b>');
  });

  test("cap.html: at 25 private leagues, Create and Join are off, the count and the reason under them, and the private leagues scroll in place", () => {
    const capped = { count: privateCount(AT_CAP), cap: PRIVATE_LEAGUE_CAP };
    expect(capped.count).toBe(25);
    const markup = list(AT_CAP.list, capped);
    expectInOrder(plain(markup), ["Pub League", "School Run", "Office Rift", "Create a league", "Join a league", "Private leagues: 25 of 25", "25 leagues already"]);
    expect(markup.match(/<button[^>]*disabled=""[^>]*>(Create a league|Join a league)<\/button>/g)).toHaveLength(2);
    expect(markup).toMatch(/<div class="leagues__list-scroll">(<a [^>]*leagues__list-row[^]*?<\/a>){25}<\/div>/);
  });

  test("below the cap, no count line under the keys", () => {
    expect(plain(list())).not.toContain("Private leagues:");
  });

  test("none.html: no private league yet reads None yet", () => {
    expect(plain(list(LEAGUE_LIST.filter((l) => l.kind === "general")))).toContain("None yet");
  });

  test("unranked.html: Overall's grey ring and `Overall · Unranked`, with no rank in any league (spec/08)", () => {
    const markup = list(UNRANKED.list);
    expect(plain(markup)).toContain("Overall · Unranked");
    expect(markup).toContain('class="tier-crest tier-crest--unranked');
    expect(plain(markup)).not.toMatch(/48,211|of 712,480|2nd|14th/);
  });
});
