// @vitest-environment node
import { describe, expect, test } from "vitest";
import { managerIdOf, MANAGERS, MINJI_WEEK3 } from "../../fixtures/managers";
import { MY_OVERALL, MY_SEASON_TOTAL } from "../../fixtures/myLeagues";
import { SAMPLE_MANAGER, MY_WEEK3, SEASON } from "../../fixtures/week3";
import { expectInOrder, html, noop, plain, text } from "../../testing/render";
import { COMPETITION, LEAGUE_NAME_MAX, LEAGUES, tablePageOf } from "./fixtures";
import { adminItems, LeagueTable, type LeagueActions, type TableProps } from "./LeagueTable";
import { OverallTable } from "./OverallTable";
import { pageWithMe } from "./server";
import { BEFORE_DEADLINE } from "./stateFixtures";
import { tableKey, type LeagueView } from "./types";

const ACTIONS: LeagueActions = { onCopyLink: () => Promise.resolve(true), onRename: noop, onRemove: noop, onDelete: noop, onLeave: noop };

/** A league's table props on its opening tab, from the fixture. */
function tableProps(league: LeagueView): TableProps {
  const group = league.kind === "overall" ? league.openGroup : undefined;
  return {
    competition: COMPETITION,
    tab: league.openTab,
    onTab: noop,
    table: league.tables[tableKey(COMPETITION, league.openTab, group)],
    onRetry: noop,
    page: 1,
    onPage: noop,
    onFindMe: noop,
  };
}

function privateLeague(id: string) {
  const league = LEAGUES[id];
  if (league?.kind !== "private") throw new Error(`${id} is not a private league in the fixture`);
  return league;
}

function overallOf(league: LeagueView | undefined) {
  if (league?.kind !== "overall") throw new Error("overall is not Overall in the fixture");
  return league;
}

describe("a league you made (league.html)", () => {
  const league = privateLeague("pub-league");
  const table = (props: Partial<Parameters<typeof LeagueTable>[0]> = {}) => (
    <LeagueTable league={league} nameMax={LEAGUE_NAME_MAX} actions={ACTIONS} {...tableProps(league)} {...props} />
  );
  const out = text(table());

  test("LG-048: heads with the name, the season and the week it counts from, the code, Copy link and Admin on one line, then the tabs, then the table head (spec/08-leagues.md:200)", () => {
    expectInOrder(out, ["Pub League", `${SEASON} · from Week 1`, "PUB-7K2Q", "Copy link", "Admin ▾", "Season", "Split 1", "Split 2", "Rank", "Team", "Captain", "Week 3", "Total"]);
    expect(out).not.toContain("Leave");
    expect(html(table())).toContain(`<h2 class="leagues__league-name display-face"><bdi>Pub League</bdi></h2><span class="leagues__league-sub">${SEASON} · from Week 1</span>`);
    // A split's tab names the split before the week.
    expect(text(table({ tab: "Split 1", table: league.tables["Split 1"] }))).toContain(`Pub League${SEASON} · Split 1 · from Week 1PUB-7K2Q`);
  });

  test("LG-807: a name with a right-to-left override is isolated, so the scoring week after it reads as written (spec/08-leagues.md:134)", () => {
    const flipped = { ...league, name: "Pub ‮League" };
    expect(html(table({ league: flipped }))).toContain(`<h2 class="leagues__league-name display-face"><bdi>Pub ‮League</bdi></h2><span class="leagues__league-sub">${SEASON} · from Week 1</span>`);
  });

  test("lists all 12 rows in rank order, each Captain as his team's bar and code then his name, your row with its chase tag", () => {
    expectInOrder(out, [
      `1st—${MANAGERS.minji.team}GEN Ruler92314`,
      `2nd1${SAMPLE_MANAGER.team}12 pts to 1stT1 Faker94302`,
      "Peanut Butter Gank",
      "Gank PlankT1 Faker55223",
    ]);
  });

  test("a table with no split column takes two-line rows on a narrow window, while removing a manager too", () => {
    expect([html(table()), html(table({ startMode: "removing" }))].map((markup) => markup.includes("leagues__table--lines"))).toEqual([true, true]);
  });

  test("Copy link and Admin are quiet keys beside the code, not outlined ones", () => {
    const markup = html(table());
    expectInOrder(markup, ['class="leagues__quiet quiet-box key-bare"', "Copy link", "leagues__quiet", "Admin ▾"]);
    expect(markup).not.toContain("outlined-key");
  });

  test("ranks 1 to 3 are the podium's squares, gold, silver and bronze; 4th on is the place alone", () => {
    const markup = html(table());
    expectInOrder(markup, ["leagues__pod leagues__pod--1", "leagues__pod leagues__pod--2", "leagues__pod leagues__pod--3"]);
    expect(markup).not.toContain("leagues__pod--4");
  });

  test("each manager's country flag leads the Team cell, and the Captain column has none (spec/16, Flags)", () => {
    const markup = html(table());
    const flag = (country: string) => `class="flag leagues__flag" role="img" aria-label="${country}" title="${country}"`;
    expectInOrder(markup, [flag(MANAGERS.minji.country), MANAGERS.minji.team, flag(SAMPLE_MANAGER.country), SAMPLE_MANAGER.team, flag("Nigeria"), "Gank Plank"]);
    expect(markup.match(/class="flag /g)).toHaveLength(12);
  });

  test("is the Table part's: your row alone marked as yours, and each row's one link is its team's name, `›` its sign", () => {
    const markup = html(table());
    expect(markup.match(/<tr class="table__row--opens leagues__mine">/g)).toHaveLength(1);
    expect(markup).toMatch(/<tr class="table__row--opens leagues__mine">(?:(?!<\/tr>)[^])*Baron Steal FC/);
    const mine = markup.match(/<tr class="[^"]*leagues__mine">.*?<\/tr>/)?.[0] ?? "";
    expect(mine.match(/<a [^>]*>.*?<\/a>/g)?.map(plain)).toEqual([SAMPLE_MANAGER.team]);
    expect(mine).toMatch(/<a [^>]*href="\/manager\/[^"]+"[^>]*>/);
    expect(mine).toContain('<td class="table__go leagues__go"><span aria-hidden="true">›</span></td>');
  });

  test("your week is Points' Week 3 so far, your total the season's, Minji's her profile's", () => {
    const rows = league.tables.Season?.rows ?? [];
    expect(rows.find((r) => r.mine)).toMatchObject({ week: MY_WEEK3.liveTotal, total: MY_SEASON_TOTAL });
    expect(rows.find((r) => r.managerId === managerIdOf(MANAGERS.minji.name))).toMatchObject({ week: MINJI_WEEK3.points, total: MINJI_WEEK3.total });
  });

  test("has no pager on a one-page table", () => {
    expect(out).not.toContain("Find me");
  });

  test("the Admin menu holds Rename, Remove a manager, then Delete league… set apart", () => {
    const items = adminItems(ACTIONS, noop);
    expect(items.map((i) => i.label)).toEqual(["Rename", "Remove a manager", "Delete league…"]);
    expect(items.map((i) => i.apart ?? false)).toEqual([false, false, true]);
  });

  test("remove-pick.html: a Remove key on every row but yours, Done in Admin's place, no › to open a row", () => {
    const markup = html(table({ startMode: "removing" }));
    expect(markup.match(/aria-label="Remove [^"]+"/g)).toHaveLength(11);
    expect(markup).not.toContain('aria-label="Remove Baron Steal FC"');
    expect(plain(markup)).toContain("Done");
    expect(plain(markup)).not.toContain("Admin");
    expect(markup).not.toMatch(/table__go|table__row--opens|<a /);
  });

  test("remove.html: the picked row filled behind the confirm", () => {
    expect(html(table({ startMode: "removing", picked: "priya-shah" }))).toMatch(/<tr class="leagues__picked">[^]*?Zeus Juice/);
  });

  test("#1055: with no table, Remove lists every member but the maker by team name; with one, a new manager not on it is under its rows", () => {
    const offTable = [{ managerId: "kim", team: "Kim", country: "South Korea" }, { managerId: "jo", team: "Jo", country: "Nigeria" }];
    const none = html(table({ startMode: "removing", table: undefined, offTable }));
    expect(none.match(/aria-label="Remove [^"]+"/g)).toEqual(['aria-label="Remove Kim"', 'aria-label="Remove Jo"']);
    expect([plain(none), plain(html(table({ table: undefined, offTable })))].map((shown) => shown.includes("No table yet"))).toEqual([false, true]);
    // With a table, Kim under its last row, picked here.
    expect(html(table({ startMode: "removing", picked: "kim", offTable: offTable.slice(0, 1) }))).toMatch(/aria-label="Remove Gank Plank"[^]*<tr class="leagues__picked">[^]*?aria-label="Remove Kim"/);
  });

  test("spec/09: Rename refuses a name of spaces alone, as Create does: Save off, No name beside it", () => {
    const markup = html(<LeagueTable league={{ ...league, name: "   " }} nameMax={LEAGUE_NAME_MAX} actions={ACTIONS} {...tableProps(league)} startMode="renaming" />);
    expect(plain(markup)).toContain("No name");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>Save<\/button>/);
  });

  test("rename.html: the name as a box with its count on the band, then Save and Back", () => {
    const markup = html(table({ startMode: "renaming" }));
    expectInOrder(plain(markup), ["10 / 30", "Save", "Back", "Season"]);
    expect(markup).toContain('value="Pub League"');
    expect(plain(markup)).not.toContain("from Week 1");
  });
});

test("a country and a team league head with the season, and the split on a split's tab (spec/08-leagues.md:199)", () => {
  const leagues = Object.values(LEAGUES).filter((league) => league.kind === "general");
  expect(leagues).toHaveLength(2);
  for (const league of leagues) {
    const on = (tab: string) => text(<LeagueTable league={league} nameMax={LEAGUE_NAME_MAX} actions={ACTIONS} {...tableProps(league)} tab={tab} />);
    expect(on(COMPETITION.seasonTab)).toContain(`${league.name}${SEASON}Season`);
    expect(on("Split 1")).toContain(`${league.name}${SEASON} · Split 1Season`);
  }
});

describe("spec/08: a split's table shows once a week of it has scored", () => {
  test("at Week 3 of Split 1, every league with a season table has its Split 1 table, the same weeks", () => {
    for (const league of Object.values(LEAGUES)) {
      const season = league.tables[COMPETITION.seasonTab];
      if (season) expect(league.tables["Split 1"], league.id).toBe(season);
    }
  });

  test("Pub League's Split 1 tab draws its table, not No table yet", () => {
    const league = privateLeague("pub-league");
    const out = text(<LeagueTable league={league} nameMax={LEAGUE_NAME_MAX} actions={ACTIONS} {...tableProps(league)} tab="Split 1" table={league.tables["Split 1"]} />);
    expect(out).not.toContain("No table yet");
    expect(out).toContain(SAMPLE_MANAGER.team);
  });
});

describe("a league you're a member of (member.html)", () => {
  const league = privateLeague("flol-discord");
  const out = text(<LeagueTable league={league} nameMax={LEAGUE_NAME_MAX} actions={ACTIONS} {...tableProps(league)} />);

  test("has Leave in place of Admin", () => {
    expectInOrder(out, ["Flol Discord", `${SEASON} · from Week 3`, "FLOL-22XB", "Copy link", "Leave", "Season"]);
    expect(out).not.toContain("Admin");
  });

  test("LG-161: a league you're not in, read by its address: its table, with no code, Copy link, Leave or Admin (spec/08-leagues.md:73)", () => {
    const visiting = { ...league, role: "visitor" as const };
    const read = text(<LeagueTable league={visiting} nameMax={LEAGUE_NAME_MAX} actions={ACTIONS} {...tableProps(visiting)} />);
    expectInOrder(read, ["Flol Discord", `${SEASON} · from Week 3`, "Season", "Canyon Diff"]);
    for (const key of ["FLOL-22XB", "Copy link", "Leave", "Admin"]) expect(read).not.toContain(key);
  });

  test("LG-044: page 1 is 1st to 50th with no gap, yours 14th among them, then the pager; page 2 is 51st to 86th", () => {
    expectInOrder(out, ["Canyon Diff", "T1 Til I Die", "Bdd Wolf", "Siwoo Sweep", SAMPLE_MANAGER.team, "2 pts to 13th", "Clid Was Here", "12Find me"]);
    const ranks = (page: number) => tablePageOf(league, COMPETITION.seasonTab, page)?.rows.map((r) => r.rank);
    expect(ranks(1)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(ranks(2)).toEqual(Array.from({ length: 36 }, (_, i) => i + 51));
  });

  test("a long table's points never rise as its ranks fall, on each page made up", () => {
    for (const [view, page] of [[league, 1], [league, 2], [LEAGUES.overall!, 1], [LEAGUES.overall!, 965]] as const) {
      const totals = tablePageOf(view, COMPETITION.seasonTab, page)!.rows.map((r) => r.total);
      expect(totals, `${view.id}, page ${page}`).toEqual([...totals].sort((a, b) => b - a));
    }
  });

  test("scoring from Week 3, every total is Week 3's alone", () => {
    const rows = league.tables.Season?.rows ?? [];
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.total).toBe(r.week);
  });
});

describe("Overall in Split 1 (overall.html's layout)", () => {
  const league = overallOf(LEAGUES.overall);
  const overall = (props: Partial<TableProps> = {}, view = league) => <OverallTable league={view} group={view.openGroup} onGroup={noop} {...tableProps(view)} {...props} />;
  /** The page your own row is on, 48,211th: the 965th. */
  const MY_PAGE = pageWithMe(MY_OVERALL.rank);
  const split1 = { tab: "Split 1", table: league.tables["Split 1"] };
  const out = text(overall(split1));

  test("LG-040: opens on its Season tab, as every table does (spec/08-leagues.md:158)", () => {
    expect(league.openTab).toBe(COMPETITION.seasonTab);
    expect(html(overall())).toMatch(/aria-pressed="true"[^>]*>Season</);
  });

  test("LG-062: Split 2 opens on your own group, Legend or Rise: 48,211th of 712,480 is Legend (spec/08-leagues.md:55)", () => {
    expect(league.openGroup).toBe("Legend");
  });

  test("on Split 1: the season and split on the band, the three tabs, then the table head", () => {
    expectInOrder(out, ["Overall", `${SEASON} · Split 1`, "Season", "Split 1", "Split 2", "Rank", "Captain", "Week 3", "Total"]);
  });

  test("hides the groups off Split 2", () => {
    expect(out).not.toContain("Legend");
  });

  test("shows 1st to 50th, yours not among them, and a pager to the last page with Find me, the page you are on current", () => {
    expectInOrder(out, ["1st—Unkillable FCT1 Faker112352", "Viper's Nest", "123⋯1,063Find me"]);
    expect(league.tables["Split 1"]?.rows.map((r) => r.rank)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(out).not.toContain(SAMPLE_MANAGER.team);
    const pager = html(overall()).match(/<nav class="leagues__pager".*?<\/nav>/)?.[0] ?? "";
    expect(pager.match(/aria-current="page"[^<]*/g)).toEqual(['aria-current="page">1']);
    expect(pager).not.toContain("aria-pressed");
  });

  test("Overall's table has no chase tag: Points shows the gap to the next tier (spec/08)", () => {
    expect(league.tables.Season?.rows.every((r) => r.chase === null)).toBe(true);
    expect(out).not.toMatch(/pts to|clear/);
  });

  test("Season and Split 1 are one table until Split 2 starts", () => {
    expect(league.tables.Season).toBe(league.tables["Split 1"]);
  });

  test("a split's table has no Tier column (spec/08: one tier for the season)", () => {
    expect(out).not.toContain("Tier");
  });

  test("the season's table has a Tier column before the team: the small crest in its tier's colour and the short name (spec/08)", () => {
    const markup = html(overall({ tab: COMPETITION.seasonTab }));
    expectInOrder(plain(markup), ["Rank", "Tier", "Team", "Captain", "Challenger", "Unkillable FC"]);
    expectInOrder(text(overall({ tab: COMPETITION.seasonTab, page: MY_PAGE, table: tablePageOf(league, COMPETITION.seasonTab, MY_PAGE) })), ["Emerald I", "Rookie Mistake", "Emerald I", `6,904Emerald I`, SAMPLE_MANAGER.team]);
    expect(markup).toContain('<span class="tier-tag leagues__tier"><svg class="tier-crest tier-ink--challenger"');
    // LG-122: a Challenger's cell reads Challenger alone; the rank is in the Rank column (spec/08-leagues.md:130).
    expect(markup).toMatch(/<span class="tier-tag leagues__tier"><svg class="tier-crest tier-ink--challenger"[^]*?<\/svg><span class="leagues__tier-name">Challenger<\/span>/);
  });

  test("LG-141: each tier in the table carries its hover, as Home's does (spec/12-pages.md:411)", () => {
    const markup = html(overall({ tab: COMPETITION.seasonTab, page: MY_PAGE, table: tablePageOf(league, COMPETITION.seasonTab, MY_PAGE) }));
    expect(markup).toMatch(/class="hint"[^>]*><span class="tier-tag leagues__tier">.*?Emerald I<\/span><\/span><span class="hint__line" role="tooltip"[^>]*>Overall rank as a LoL tier</);
  });

  test("before the deadline: no Week or Captain column, not a column of dashes (spec/08)", () => {
    const before = overallOf(BEFORE_DEADLINE.views.overall);
    const markup = plain(html(overall({}, before)));
    expectInOrder(markup, ["Rank", "Team", "Total", "Unkillable FC"]);
    expect(markup).not.toMatch(/Captain|Week \d/);
  });

  test("a table on its way: its heads and bars where the figures go, no rows yet", () => {
    const markup = html(overall({ status: "loading" }));
    expect(markup).toContain('role="status" aria-label="Table loading"');
    expect(markup.match(/leagues__skel/g)?.length).toBeGreaterThan(12);
    expect(plain(markup)).not.toContain("Unkillable FC");
  });

  test("a table that didn't load: the warning mark, its title and line, Try again", () => {
    const markup = html(overall({ status: "error" }));
    expectInOrder(plain(markup), ["Table didn't load", "Check your connection.", "Try again ›"]);
    expect(markup).toMatch(/role="alert"><svg class="warn-mark warn-mark--big"/);
  });
});

describe("Overall in Split 2, Legend (overall.html)", () => {
  const overall = overallOf(LEAGUES.overall);
  const key = tableKey(COMPETITION, COMPETITION.groupedTab, "Legend");
  const league = { ...overall, tables: { [key]: { ...overall.tables.Season!, splitColumn: COMPETITION.groupedTab } } };
  const props = { ...tableProps(league), tab: COMPETITION.groupedTab, table: league.tables[key] };

  test("a split with no table yet shows no Legend, Rise and All to choose from", () => {
    const none = text(<OverallTable league={league} group="Legend" onGroup={noop} {...props} table={undefined} />);
    expect(none).toContain("No table yet");
    expect(none).not.toMatch(/Legend|Rise/);
    expect(text(<OverallTable league={league} group="Legend" onGroup={noop} {...props} table={undefined} status="loading" />)).toContain("Legend");
  });

  test("heads with the season and split, the tabs with Legend, Rise and All at their right, and a Split 2 column", () => {
    const grouped = text(<OverallTable league={league} group="Legend" onGroup={noop} {...props} />);
    expectInOrder(grouped, ["Overall", `${SEASON} · Split 2`, "Season", "Split 1", "Split 2", "Legend", "Rise", "All", "Rank", "Captain", "Week 3", "Split 2", "Total"]);
  });
});
