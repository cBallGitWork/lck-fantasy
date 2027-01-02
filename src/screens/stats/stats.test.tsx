// @vitest-environment node
import type { ChangeEvent } from "react";
import { describe, expect, test } from "vitest";
import { ROSTERS } from "../../fixtures/rosters";
import { FAKER_SEASON, KKOMA_SEASON } from "../../fixtures/t1Season";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { NONE, sum } from "../../parts";
import { expectInOrder, html, noop, plain, text } from "../../testing/render";
import { given, Stepped, type Step } from "../../testing/steps";
import { CaptainsTab } from "./CaptainsTab";
import { CAPTAINS_WEEK3, SEASON_COACHES, SEASON_PLAYERS, SPANS, STATS_BY_SPAN, STATS_DUE, statsRows } from "./fixtures";
import { CAPTAINS, listRows, nextView, pageLabel, pageRows, priceChoices, START_VIEW, statsFromSearch, statsSearch, type StatsView } from "./stats";
import { Find, StatsList, StatsPage, toggled } from "./StatsPage";

const page = (view: Partial<StatsView>, rows = SEASON_PLAYERS) => (
  <StatsPage account={SAMPLE_MANAGER.team} view={{ ...START_VIEW, ...view }} rows={rows} spans={SPANS} due={STATS_DUE} captains={CAPTAINS_WEEK3} onChange={() => {}} />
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
const names = (out: string) => [...out.matchAll(/class="player-name__name">([^<]+)</g)].map((m) => m[1]);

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
      "Deadline",
      "Wed 20 Jan 7:45am",
      "9h 45m",
      "Players",
      "Coaches",
      "Price changes ›",
      "All roles",
      "Top",
      "Jungle",
      "Mid",
      "Bot",
      "Support",
      "Team",
      "All",
      "Max price",
      "Any",
      "Span",
      "Season",
      "Sort",
      "Points",
      "Totals",
      "Per game",
    ]);
    expect(out).toContain('placeholder="Find a player"');
    expect(out).toContain('data-screen="stats"');
  });

  test("lists the picture's 20 players by points, with its columns", () => {
    expect(names(out)).toEqual(PICTURE_TOTALS);
    expect(heads(out)).toEqual([
      "Rank",
      "Role",
      "Player",
      "Price",
      "Last move",
      "Points",
      "Owned",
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
    expect(out).toMatch(/aria-sort="descending"[^>]*><button[^>]*>Points</);
  });

  test("Faker's row: rank, role icon, his shirt, team's bar, code and name, price and rise, points, owned, games and lines; no form (Craig, 27 Dec 2026)", () => {
    expect(rowOf(out, "Faker")).not.toMatch(/\bForm\b|stats__form/);
    expect(cells(out, "Faker")).toEqual([
      "2",
      "",
      "T1 Faker›",
      "₩18.5m",
      "0.5",
      "55",
      "46% owned",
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
    expect(faker).toContain('aria-label="Mid"');
    expectInOrder(faker, ['class="shirt-tile shirt-tile--row stats__shirt" style="background:', 'src="/data/lck/shirts/T1.svg" alt=""', 'class="team-bar team-bar--wide"', 'class="player-name__team">T1<', 'class="player-name__name">Faker<']);
    expect(faker).toContain('class="rise stats__move"');
    expect(faker).toContain('href="/player/faker"');
    expect(faker).not.toContain("crest");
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
    const rostered = new Map(Object.values(ROSTERS).flatMap((team) => team.map((name) => [name.toLowerCase(), name])));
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

describe("the new look (approved/stats/, What binds)", () => {
  const out = html(page({}));
  const list = (view: Partial<StatsView>, open: string | null, rows = SEASON_PLAYERS) => {
    const full = { ...START_VIEW, ...view };
    return html(<StatsList view={full} rows={pageRows(listRows(rows, full), 1)} open={open} onOpen={noop} onChange={noop} />);
  };

  test("the head shows the deadline's day and time, then the countdown as its figure on the backdrop; no hangul anywhere", () => {
    const head = out.slice(out.indexOf('class="ruled-head stats__head"'), out.indexOf('class="stats__bar"'));
    expectInOrder(head, [">Stats</h1>", 'class="backdrop stats__backdrop"', '<span class="deadline-due__label stats__scene-label caps-label">Deadline</span>', '<span class="time">Wed 20 Jan 7:45am</span>']);
    expect(out).toContain('<span class="unseen">9h 45m</span><span aria-hidden="true">9<small>h</small></span><span aria-hidden="true">45<small>m</small></span>');
    expect(out).not.toMatch(/[\u3131-\uD79D]/);
  });

  test("with no deadline given, the head is the page's name alone", () => {
    const bare = html(<StatsPage account={SAMPLE_MANAGER.team} view={START_VIEW} rows={SEASON_PLAYERS} spans={SPANS} onChange={noop} />);
    expect(bare).not.toContain("stats__scene");
    expect(bare).not.toContain("Deadline");
    expect(bare).toContain(">Stats</h1>");
  });

  test("Price changes ends the tabs' row, after Coaches", () => {
    const bar = out.slice(out.indexOf('class="stats__bar"'), out.indexOf('role="tabpanel"'));
    expectInOrder(bar, ['class="tabs tabs--display" role="tablist"', ">Players<", ">Coaches<", 'href="/price-changes"']);
  });

  test("the role filter and Totals or Per game are filled strips, the chosen cell pressed; no key on the page is filled", () => {
    expect(out.match(/class="view-toggle view-toggle--filled"/g)).toHaveLength(1);
    // The one role filter Transfers has, with no Coach: coaches are a tab here.
    const strip = out.slice(out.indexOf('class="role-strip '), out.indexOf('class="stats__label">Team<'));
    expect([...strip.matchAll(/class="role-strip__cell[^"]*" aria-pressed="(true|false)">(?:<svg.*?<\/svg>)?([^<]+)</g)].map(([, on, name]) => `${name}${on === "true" ? "*" : ""}`)).toEqual(["All roles*", "Top", "Jungle", "Mid", "Bot", "Support"]);
    expect(out).toContain('aria-pressed="true">Totals<');
    expect(out).not.toContain("main-action");
  });

  test("your own players are a lifted row with the left bar, said to a reader, and no dot", () => {
    expect(rowOf(out, "Faker")).toContain('class="table__row--selected stats__row--mine"');
    expect(rowOf(out, "Doran")).not.toContain("table__row--selected");
    expect(out).not.toContain("yours-dot");
  });

  test("the sorted column is marked down the list: its head and each row's figure", () => {
    expect(out).toMatch(/<th[^>]*class="[^"]*stats__sorted[^"]*"[^>]*aria-sort="descending"/);
    expect(rowOf(out, "Chovy")).toMatch(/<td class="[^"]*stats__pts[^"]*stats__sorted[^"]*">61</);
    const byKills = list({ sort: "kills" }, null);
    expect(rowOf(byKills, "Ruler")).toMatch(/<td class="[^"]*stats__line stats__sorted[^"]*"><span[^>]*>83</);
    expect(rowOf(byKills, "Ruler")).not.toMatch(/stats__pts[^"]*stats__sorted/);
  });

  test("sorted by a figure on the phone's line under the name, the line stays whole and the figure stands again in the bar", () => {
    const byOwned = rowOf(list({ sort: "ownedPct" }, null), "Faker");
    expect(byOwned.match(/stats__big/g)).toHaveLength(1);
    expect(byOwned).toContain('<span class="stats__worded">46%</span><span class="stats__phone"> owned</span><span class="stats__big num" aria-hidden="true">46%</span>');
    expect(rowOf(list({ sort: "priceM" }, null), "Faker")).toContain('stats__price stats__sub stats__sorted">₩18.5m<span class="stats__big num" aria-hidden="true">₩18.5m</span>');
    // Points and the lines are not on that line: the cell itself is the bar's figure.
    expect(out).not.toContain("stats__big");
    expect(list({ sort: "kills" }, null)).not.toContain("stats__big");
  });

  test("a coach's list is marked, so a phone's row keeps no place for a role icon", () => {
    expect(list({ tab: "Coaches" }, null, SEASON_COACHES)).toContain('class="table table--own stats__table stats__table--coaches"');
    expect(list({}, null)).toContain('class="table table--own stats__table"');
  });

  test("a zero in a line is quiet; Points and every other figure is not", () => {
    expect(rowOf(out, "Keria")).toContain('<span class="stats__zero">0</span>');
    expect(rowOf(out, "Keria")).toMatch(/<td class="[^"]*stats__line"><span(?: class="")?>144<\/span>/);
    expect(rowOf(out, "Keria")).not.toMatch(/stats__zero">[^0]/);
  });

  test("the phone's Sort key lists every column that sorts, and holds the sorted one", () => {
    const sort = /<span class="stats__label caps-label">Sort<\/span><select[^>]*>(.*?)<\/select>/.exec(html(page({ sort: "kills" })))?.[1] ?? "";
    expect([...sort.matchAll(/<option value="([^"]+)"( selected="")?>([^<]+)</g)].map(([, value, on, label]) => `${value}:${label}${on ? "*" : ""}`)).toEqual([
      "priceM:Price",
      "points:Points",
      "ownedPct:Owned",
      "games:Games",
      "kills:K*",
      "deaths:D",
      "assists:A",
      "gd15:Gold lead at 15",
      "soloKills:Solo kills",
      "firstBlood:First blood",
      "deathless:Deathless",
      "quadra:Quadra+",
      "steals:Steals",
    ]);
  });

  test("a row's key says what it does; pressed, the row opens to Games, K / D / A as one figure, then the six lines", () => {
    const shut = list({}, null);
    expect(shut).toContain('aria-expanded="false" aria-label="Show Peyz&#x27;s figures"');
    expect(shut).not.toContain("stats__more");
    const opened = list({}, "peyz");
    expect(rowOf(opened, "Peyz")).toContain('aria-expanded="true" aria-label="Hide Peyz&#x27;s figures"');
    const more = opened.slice(opened.indexOf('class="stats__more"'), opened.indexOf(">Keria<"));
    expect([...more.matchAll(/<dt>(.*?)<\/dt><dd class="([^"]*)">(.*?)<\/dd>/g)].map(([, label, cls, figure]) => `${label} ${figure}${cls?.includes("stats__zero") ? " (quiet)" : ""}`)).toEqual([
      "Games 13",
      "K / D / A 75/15/66",
      "Gold lead at 15 8",
      "Solo kills 3",
      "First blood 2",
      "Deathless 3",
      "Quadra+ 1",
      "Steals 0 (quiet)",
    ]);
    expect(opened.match(/stats__more/g)).toHaveLength(1);
  });

  test("an opened row leads with Points when its large figure is another column's; a coach's has Series and no K / D / A", () => {
    const byKills = list({ sort: "kills" }, "peyz");
    expect(plain(byKills.slice(byKills.indexOf('class="stats__more"')))).toMatch(/^[^P]*Points52Games13K \/ D \/ A75\/15\/66/);
    const coach = list({ tab: "Coaches" }, "kkoma", SEASON_COACHES);
    const more = plain(coach.slice(coach.indexOf('class="stats__more"'), coach.indexOf(">Ryu<")));
    expect(more).toContain("Games13Series4–1First tower11Most drakes10Most barons6Most elders1Quick wins0");
    expect(more).not.toContain("K / D / A");
  });

  test("a press on the open row's key shuts it; on another row's, opens that one instead", () => {
    expect(toggled(null, "peyz")).toBe("peyz");
    expect(toggled("peyz", "peyz")).toBeNull();
    expect(toggled("peyz", "keria")).toBe("keria");
  });

  test("the pages are a strip under the list: ‹ off on the first page, the open page marked", () => {
    const pages = out.slice(out.indexOf('class="stats__pages"'));
    expect(pages).toMatch(/<button[^>]*key-off[^>]*aria-label="Previous page"[^>]*disabled=""/);
    expect(pages).toMatch(/class="stats__page num stats__page--on"[^>]*aria-label="Page 1"[^>]*aria-current="page"/);
    expect(pages).toMatch(/aria-label="Next page"(?![^>]*disabled)/);
  });
});

describe("players, per game (1440-pergame.png)", () => {
  const out = html(page({ figures: "Per game" }));

  test("divides Points and every line by games, and re-sorts", () => {
    const perGame = SEASON_PLAYERS.filter((p) => p.games > 0)
      .sort((a, b) => b.points / b.games - a.points / a.games)
      .slice(0, 20)
      .map((p) => p.name);
    expect(names(out)).toEqual(perGame);
    expect(cells(out, "Faker")).toEqual([
      "1",
      "",
      "T1 Faker›",
      "₩18.5m",
      "0.5",
      "4.2",
      "46% owned",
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

  test("an academy player with no games shows — in Points and every line, not 0.0 (spec/12, Stats)", () => {
    const academy = html(page({ figures: "Per game", search: "Smash" }));
    const [, , , , , pts, , games, ...lines] = cells(academy, "Smash");
    expect(games).toBe("0");
    expect([pts, ...lines]).toEqual(Array(10).fill(NONE));
  });
});

describe("before a player's first game (spec/09; fireteam, F14)", () => {
  const ahead = SEASON_PLAYERS.slice(0, 1).map((row) => ({ ...row, ownedPct: null, points: 0, games: 0, lines: {} }));

  test("his points are a dash, not 0, in totals too; points from a series still on are shown", () => {
    const out = html(page({}, ahead));
    expect(cells(out, ahead[0]!.name)[5]).toBe(NONE);
    expect(cells(html(page({}, [{ ...ahead[0]!, points: 3 }])), ahead[0]!.name)[5]).toBe("3");
    expect(cells(html(page({}, [{ ...ahead[0]!, games: 2 }])), ahead[0]!.name)[5]).toBe("0");
  });

  test("a phone's row still says what the dash is: — owned", () => {
    expect(html(page({}, ahead))).toMatch(/stats__worded">—<\/span><span class="stats__phone"> owned</);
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
      "Rank",
      "Coach",
      "Price",
      "Last move",
      "Points",
      "Owned",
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
    expect(cells(out, "kkOma")).toEqual(["1", "T1 kkOma›", "₩7.0m", "", "34", "24% owned", "13", "4–1", "11", "10", "6", "1", "0"]);
    expect(rowOf(out, "kkOma")).not.toContain("role-icon");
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
    expect(upTo12.every((r) => r.priceM !== null && r.priceM <= 12)).toBe(true);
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

  test("a coach whose only series was a forfeit stands by his points, above one yet to play (#1079)", () => {
    const [base] = SEASON_COACHES;
    const coach = (name: string, points: number, games: number, series: [number, number]) => ({ ...base!, id: name, name, points, games, series });
    const rows = [coach("Unplayed", 0, 0, [0, 0]), coach("Played", 1, 2, [0, 1]), coach("Forfeit", 3, 0, [1, 0]), coach("Given up", -1, 0, [0, 1])];
    expect(listRows(rows, { ...START_VIEW, tab: "Coaches" }).map((row) => row.name)).toEqual(["Forfeit", "Played", "Given up", "Unplayed"]);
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
    expect(nextView({ ...START_VIEW, sort: "ownedPct" }, { tab: "Coaches" }).sort).toBe("ownedPct");
    // Form is gone (Craig, 27 Dec 2026): an old address sorted by it opens on points.
    expect(nextView(START_VIEW, { sort: "form" }).sort).toBe("points");
  });

  test("the count beneath, and each row's rank across pages", () => {
    expect(pageLabel(104, 1)).toBe("1–20 of 104");
    expect(pageLabel(45, 3)).toBe("41–45 of 45");
    expect(pageLabel(0, 1)).toBe("");
    expect(pageRows(listRows(SEASON_PLAYERS, START_VIEW), 2)[0]?.rank).toBe(21);
  });
});

describe("the Captains tab (1440-captains.png; spec/08)", () => {
  const markup = html(page({ tab: CAPTAINS }));

  test("a row a tier, Challenger to Iron: its Captain, his share as a bar in the tier's colour, then its buff and share, a dash where none was played", () => {
    expectInOrder(plain(markup), ["Week 3", "Tier", "Most captained", "Top buff", "Challenger", "GEN Chovy", "61%", "Double Captain", "9%", "Iron", "T1 Faker", "58%", "—"]);
    expect(markup).toContain('class="stats__share-bar tier-ink--challenger"><i style="width:61%">');
    expect(markup.match(/stats__share-bar/g)).toHaveLength(10);
  });

  test("your tier's row is marked", () => {
    expect(markup).toMatch(/class="table__row--selected stats__cap-mine"><td[^>]*><span class="tier-tag stats__tier"><svg class="tier-crest tier-ink--emerald/);
  });

  test("a tier nobody held keeps its row, with a dash for Captain and buff and no bar (Craig, 28 Nov 2026)", () => {
    const picks = CAPTAINS_WEEK3.picks.map((p) => (p.tier === "challenger" ? { ...p, captain: null, buff: null } : p));
    const empty = html(<CaptainsTab captains={{ ...CAPTAINS_WEEK3, picks }} />);
    expectInOrder(plain(empty), ["Top buff", "Challenger", "—", "—", "Grandmaster", "GEN Chovy", "54%"]);
    expect(empty.match(/stats__share-bar/g)).toHaveLength(9);
  });
});
