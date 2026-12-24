// @vitest-environment node
import type { ChangeEvent } from "react";
import { describe, expect, test } from "vitest";
import { ROSTERS } from "../../fixtures/rosters";
import { FAKER_SEASON, KKOMA_SEASON } from "../../fixtures/t1Season";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { NONE, sum } from "../../parts";
import { expectInOrder, html, noop, plain, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { SEASON_COACHES, SEASON_PLAYERS, SPANS, STATS_BY_SPAN, statsRows } from "./fixtures";
import { listRows, nextView, pageLabel, pageRows, priceChoices, START_VIEW, statsFromSearch, statsSearch, type StatsView } from "./stats";
import { Find, StatsPage } from "./StatsPage";

const page = (view: Partial<StatsView>, rows = SEASON_PLAYERS) => (
  <StatsPage account={SAMPLE_MANAGER.teamName} view={{ ...START_VIEW, ...view }} rows={rows} spans={SPANS} onChange={() => {}} />
);

/** The first page of names, in order, at the preview's moment (stats.html's frame; the points are every page's). */
const PICTURE_TOTALS = [
  "Chovy",
  "Faker",
  "Peyz",
  "Keria",
  "Ruler",
  "Doran",
  "Zeus",
  "Canyon",
  "Oner",
  "Gumayusi",
  "Zeka",
  "Kiin",
  "BuLLDoG",
  "Duro",
  "ShowMaker",
  "Kanavi",
  "Aiming",
  "Pyosik",
  "Cuzz",
  "Clozer",
];

/** Each row's name, in the order the page shows them. */
const names = (out: string) => [...out.matchAll(/class="stats__name hover-line hit-target"[^>]*>([^<]+)</g)].map((m) => m[1]);

/** The text of each head cell, in order. */
const heads = (out: string) => [...out.matchAll(/<th[^>]*>(.*?)<\/th>/g)].map((m) => plain(m[1] ?? ""));

/** The markup of the named player's row. */
const rowOf = (out: string, name: string) => out.split("<tr").find((r) => r.includes(`>${name}<`)) ?? "";

/** The text of each cell in the row of the named player. */
const cells = (out: string, name: string) => [...rowOf(out, name).matchAll(/<td[^>]*>(.*?)<\/td>/g)].map((m) => plain(m[1] ?? ""));

describe("players, totals (1440.png)", () => {
  const out = html(page({}));

  test("holds the head, tabs and controls in the picture's order", () => {
    expectInOrder(text(page({})), [
      "Stats",
      "통계",
      "Price changes ›",
      "Players",
      "Coaches",
      "All",
      "Top",
      "Jungle",
      "Mid",
      "Bot",
      "Support",
      "Team",
      "All",
      "Max price",
      "Any",
      "Weeks",
      "Season",
      "Totals",
      "Per game",
    ]);
    expect(out).toContain('placeholder="Find a player"');
    expect(out).toContain('data-screen="stats"');
  });

  test("lists the picture's 20 players by points, with its columns", () => {
    expect(names(out)).toEqual(PICTURE_TOTALS);
    expect(heads(out)).toEqual([
      "Player",
      "Price",
      "",
      "Form",
      "Owned",
      "Pts",
      "Games",
      "K",
      "D",
      "A",
      "Gold lead at 15",
      "Solo kills",
      "First blood",
      "Deathless",
      "Quadra+",
      "Steals",
    ]);
    expect(out).toMatch(/aria-sort="descending"[^>]*><button[^>]*>Pts</);
  });

  test("Faker's row: rank, team, dot, price and rise, form, owned, Pts, games and lines", () => {
    expect(cells(out, "Faker")).toEqual([
      "2FakerT1",
      "₩18.5m",
      "0.5",
      "18.3",
      "46%",
      "55",
      "13",
      "64",
      "26",
      "86",
      "9",
      "5",
      "3",
      "4",
      "1",
      "2",
    ]);
    const faker = rowOf(out, "Faker");
    expect(faker).toContain('aria-label="Your player"');
    expect(faker).toContain('class="rise stats__move"');
    expect(faker).toContain('href="/player/faker"');
    const doran = rowOf(out, "Doran");
    expect(doran).toContain('class="fall stats__move"');
    expect(doran).not.toContain("Your player");
  });

  test("Faker's and kkOma's season lines are their cards'", () => {
    const total = (season: typeof FAKER_SEASON, line: string) => season.lines.find((l) => l.line === line)?.total;
    const faker = SEASON_PLAYERS.find((p) => p.name === "Faker")?.lines;
    expect([faker?.kills, faker?.deaths, faker?.assists]).toEqual([total(FAKER_SEASON, "Kills"), total(FAKER_SEASON, "Deaths"), total(FAKER_SEASON, "Assists")]);
    expect(SEASON_COACHES.find((c) => c.name === "kkOma")?.lines.drakes).toBe(total(KKOMA_SEASON, "Most drakes"));
  });

  test("each rostered name is spelt as the roster spells it: ucal, not Ucal", () => {
    const rostered = new Map(Object.values(ROSTERS).flatMap((team) => team.map(([name]) => [name.toLowerCase(), name])));
    for (const { name } of [...SEASON_PLAYERS, ...SEASON_COACHES]) {
      const spelling = rostered.get(name.toLowerCase());
      if (spelling) expect(name).toBe(spelling);
    }
    expect(rostered.get("ucal")).toBe("ucal");
  });

  test("pages beneath: 20 rows a page", () => {
    const total = SEASON_PLAYERS.length;
    expect(text(page({}))).toContain(`1–20 of ${total}`);
    expect(out).toMatch(/aria-label="Page 3"/);
    expect(names(html(page({ page: 2 })))[0]).toBe(listRows(SEASON_PLAYERS, START_VIEW)[20]?.name);
  });
});

describe("players, per game (1440-pergame.png)", () => {
  const out = html(page({ figures: "Per game" }));

  test("divides Pts and every line by games, and re-sorts", () => {
    const perGame = SEASON_PLAYERS.filter((p) => p.games > 0)
      .sort((a, b) => b.points / b.games - a.points / a.games)
      .slice(0, 20)
      .map((p) => p.name);
    expect(names(out)).toEqual(perGame);
    expect(cells(out, "Faker")).toEqual([
      "1FakerT1",
      "₩18.5m",
      "0.5",
      "18.3",
      "46%",
      "4.2",
      "13",
      "4.9",
      "2.0",
      "6.6",
      "0.7",
      "0.4",
      "0.2",
      "0.3",
      "0.1",
      "0.2",
    ]);
    expect(out).toContain('aria-pressed="true">Per game<');
  });

  test("an academy player with no games shows — in Pts and every line, not 0.0 (spec/12, Stats)", () => {
    const academy = html(page({ figures: "Per game", search: "Smash" }));
    const [, , , , , pts, games, ...lines] = cells(academy, "Smash");
    expect(games).toBe("0");
    expect([pts, ...lines]).toEqual(Array(10).fill(NONE));
  });
});

describe("filters that match no one (spec/12, Stats)", () => {
  test("show No players in place of the table", () => {
    const out = html(page({ search: "nobody" }));
    expect(text(page({ search: "nobody" }))).toContain("No players");
    expect(out).not.toContain("<table");
    expect(out).not.toContain("stats__foot");
  });

  test("on Coaches, No coaches", () => {
    expect(text(page({ tab: "Coaches", search: "nobody" }, SEASON_COACHES))).toContain("No coaches");
  });
});

describe("coaches (1440-coaches.png)", () => {
  const out = html(page({ tab: "Coaches" }, SEASON_COACHES));

  test("the same frame with the coach lines, no role filter, ten coaches", () => {
    expect(heads(out)).toEqual([
      "Coach",
      "Price",
      "",
      "Form",
      "Owned",
      "Pts",
      "Games",
      "Series",
      "First tower",
      "Most drakes",
      "Most barons",
      "Most elders",
      "Quick wins",
    ]);
    expect(names(out)).toEqual(["kkOma", "Ryu", "Homme", "Ssong", "cvMax", "Score", "Joker", "DanDy", "Edgar", "Mowgli"]);
    expect(out).not.toContain(">Jungle<");
    expect(out).toContain('placeholder="Find a coach"');
    expect(cells(out, "kkOma")).toEqual(["1kkOmaT1", "₩7.0m", "", "11.3", "24%", "34", "13", "4–1", "11", "10", "6", "1", "0"]);
    expect(out).toContain('href="/coach/kkoma"');
  });
});

describe("the controls work on the list", () => {
  const list = (view: Partial<StatsView>, rows = SEASON_PLAYERS) => listRows(rows, { ...START_VIEW, ...view }).map((r) => r.name);

  test("role, team, max price and search filter", () => {
    expect(list({ role: "mid" }).slice(0, 3)).toEqual(["Chovy", "Faker", "Zeka"]);
    expect(list({ team: "T1" }).slice(0, 5)).toEqual(["Faker", "Peyz", "Keria", "Doran", "Oner"]);
    const upTo12 = listRows(SEASON_PLAYERS, { ...START_VIEW, maxPrice: 12 });
    expect(upTo12.length).toBeGreaterThan(0);
    expect(upTo12.every((r) => r.priceM <= 12)).toBe(true);
    expect(list({ search: "  fAk " })).toEqual(["Faker"]);
    expect(list({ search: "ucal" })).toEqual(["ucal"]);
    expect(priceChoices(SEASON_PLAYERS)[0]).toBe(18.5);
  });

  test("a column sorts highest first; academy players stay last", () => {
    expect(list({ sort: "kills" }).slice(0, 2)).toEqual(["Ruler", "Peyz"]);
    const last = list({ sort: "deaths" }).slice(-4);
    expect(last).toEqual(["Smash", "Guwon", "Sajin", "Sylvie"]);
  });

  test("span shows one week, its games adding up to the season", () => {
    const weeks = SPANS.slice(1).map((s) => STATS_BY_SPAN[s.value]?.players.find((p) => p.name === "Faker"));
    const season = SEASON_PLAYERS.find((p) => p.name === "Faker");
    expect(sum(weeks.map((w) => w?.games ?? 0))).toBe(season?.games);
    expect(sum(weeks.map((w) => w?.points ?? 0))).toBe(season?.points);
    // Week 3 so far: T1 v HLE's three games; T1 v DK, live, counts its points so far but no games yet.
    expect(weeks[2]?.games).toBe(3);
    const coach = STATS_BY_SPAN["week-3"]?.coaches.find((c) => c.name === "kkOma");
    expect(coach?.series).toEqual([1, 0]);
  });

  test("the search shows each letter as it is typed, before the address holds it, so the cursor stays mid-word", () => {
    const address = { search: "fker" };
    const type =
      (search: string): Step =>
      (box) =>
        given(box, "input").onChange?.({ target: { value: search } } as ChangeEvent<HTMLInputElement>);
    const addressIs = (search: string): Step => () => void (address.search = search);
    const shown = (...steps: Step[]) => {
      address.search = "fker";
      return /value="([^"]*)"/.exec(html(<Stepped draw={() => Find({ label: "Find a player", search: address.search, onSearch: noop })} steps={steps} />))?.[1];
    };
    expect(shown(type("faker"))).toBe("faker");
    // The address catches up a letter behind him, then again.
    expect(shown(type("fake"), type("faker"), addressIs("fake"))).toBe("faker");
    // Once it has caught up, Back or a link that changes it changes the box too.
    expect(shown(type("faker"), addressIs("faker"), addressIs("zeus"))).toBe("zeus");
  });

  test("a tab change drops Max price, whose box lists only the new tab's prices; a link that names both keeps it", () => {
    const players = nextView(START_VIEW, { maxPrice: 14.7 });
    expect(nextView(players, { tab: "Coaches" }).maxPrice).toBeNull();
    expect(nextView(players, { team: "T1" }).maxPrice).toBe(14.7);
    const coaches = nextView(nextView(START_VIEW, { tab: "Coaches" }), { maxPrice: 7 });
    expect(statsFromSearch(statsSearch(coaches), [START_VIEW.span], statsRows)).toEqual(coaches);
  });

  test("Coaches sorts by series won, highest first (spec/12, Stats: any column sorts); Players has no such column", () => {
    const won = listRows(SEASON_COACHES, { ...START_VIEW, tab: "Coaches", sort: "series" }).map((r) => r.series?.[0] ?? 0);
    expect(won).toEqual([...won].sort((a, b) => b - a));
    expect(won[0]).toBeGreaterThan(won.at(-1) ?? 0);
    expect(nextView({ ...START_VIEW, tab: "Coaches" }, { sort: "series" }).sort).toBe("series");
    expect(nextView({ ...START_VIEW, tab: "Coaches", sort: "series" }, { tab: "Players" }).sort).toBe("points");
    const out = html(page({ tab: "Coaches", sort: "series" }, SEASON_COACHES));
    expect(out).toMatch(/aria-sort="descending"[^>]*><button[^>]*>Series</);
  });

  test("a change starts at page 1; a tab without the sorted column sorts by points", () => {
    expect(nextView({ ...START_VIEW, page: 3 }, { team: "GEN" }).page).toBe(1);
    expect(nextView({ ...START_VIEW, page: 1 }, { page: 2 }).page).toBe(2);
    expect(nextView({ ...START_VIEW, sort: "kills" }, { tab: "Coaches" }).sort).toBe("points");
    expect(nextView({ ...START_VIEW, sort: "form" }, { tab: "Coaches" }).sort).toBe("form");
  });

  test("the count beneath, and each row's rank across pages", () => {
    expect(pageLabel(104, 1)).toBe("1–20 of 104");
    expect(pageLabel(45, 3)).toBe("41–45 of 45");
    expect(pageLabel(0, 1)).toBe("");
    expect(pageRows(listRows(SEASON_PLAYERS, START_VIEW), 2)[0]?.rank).toBe(21);
  });
});
