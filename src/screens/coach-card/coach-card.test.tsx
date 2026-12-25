// @vitest-environment node
import { describe, expect, test } from "vitest";
import { ROSTERS } from "../../fixtures/rosters";
import { T1_FIXTURES, T1_PLAYED } from "../../fixtures/t1Season";
import { LIVE_SERIES_ID, playerId } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { ROLE_KEYS } from "../../rift";
import { expectInOrder, html, htmlAt, noop, plain, text } from "../../testing/render";
import { CoachCard } from "./CoachCard";
import { EMPTY_TAB, WORDS } from "./words";
import { FROM_PICK_TEAM, FROM_POINTS, WEEK4_BEFORE_SERIES } from "./fixtures";
import { CoachCardPage, FIRST_TAB, TRANSFER_OUT } from "./index";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";

const card = (data: CoachCardData, from: CoachFrom, tab: CoachTab) => <CoachCard data={data} from={from} tab={tab} onTab={noop} />;

describe("the page", () => {
  test("is the coach-card screen: the card over the page, opened on the picture's tab", () => {
    const out = html(<CoachCardPage data={FROM_PICK_TEAM} from="pickTeam" onClose={noop} />);
    expect(out).toContain('data-screen="coach-card"');
    expect(out).toContain('role="dialog"');
    expect(out).toMatch(/aria-current="page"[^>]*>Pick Team/);
    expect(out).toMatch(/aria-selected="true"[^>]*>History</);
    expect(FIRST_TAB).toEqual({ pickTeam: "History", points: "This week" });
    expect(out).toContain("Coach kkOma");
  });

  test("his hangul name is read as Korean (plate.md, Accessibility; UI-353)", () => {
    expect(html(card(FROM_PICK_TEAM, "pickTeam", "History"))).toContain(`lang="ko">${FROM_PICK_TEAM.head.hangul}</span>`);
  });

  test("a season of one game reads 1 game", () => {
    const one = { ...FROM_PICK_TEAM, season: { ...FROM_PICK_TEAM.season, games: 1 } };
    expect(text(card(one, "pickTeam", "History"))).toContain("Season1 game");
  });

  test("Sell opens Transfers with the coach sold, his slot picked for the list to fill", async () => {
    // His slot is the dashed empty slot, ↺ to put him back (spec/12, A sold player's slot), the list on coaches.
    expect(TRANSFER_OUT).toBe("/transfers?sell=coach");
    const sold = await htmlAt(TRANSFER_OUT);
    expect(sold).toContain('aria-label="Restore kkOma"');
    expect(sold).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*<\/svg>Coach</);
    const unsold = await htmlAt(PATHS.transfers);
    expect(unsold).not.toContain("empty-slot--sold");
    // Nothing confirmed yet at the preview's moment: no confirm line.
    expect(plain(unsold)).not.toContain("Siwoo ₩11.5m → Kingen ₩6.5m");
    expect(await htmlAt("/transfers?sell=nobody")).not.toContain("empty-slot--sold");
  });

  test("from Points, opens on This week with Points marked", () => {
    const out = html(<CoachCardPage data={FROM_POINTS} from="points" onClose={noop} />);
    expect(out).toMatch(/aria-current="page"[^>]*>Points/);
    expect(out).toMatch(/aria-selected="true"[^>]*>This week</);
  });
});

describe("the route", () => {
  test("an address naming no coach says so, never kkOma's card, as the player card (spec/12-pages.md:352-353, 446)", async () => {
    for (const id of ["nobody", "faker"]) {
      const out = await htmlAt(`/coach/${id}`);
      expectInOrder(plain(out), [WORDS.noSuchCoach, "Stats ›"]);
      expect(out, id).not.toContain("kkOma");
      expect(out, id).toMatch(new RegExp(`<h1[^>]*>${WORDS.noSuchCoach}</h1>`));
    }
  });

  test("every team's coach opens a card", async () => {
    const coaches = Object.values(ROSTERS).map((roster) => roster[ROLE_KEYS.length]?.[0] ?? "");
    for (const name of coaches) expect(plain(await htmlAt(`/coach/${playerId(name)}`)), name).not.toContain(WORDS.noSuchCoach);
  });
});

test("each series in Fixtures and History opens its page (spec/12, Series page: opened from every series row anywhere)", () => {
  /** The series the tab's own rows open, without the strip's above it. */
  const opened = (data: CoachCardData, tab: CoachTab) => [...html(card(data, "points", tab)).split('role="tabpanel"')[1]!.matchAll(/href="\/series\/([^"]+)"/g)].map((m) => m[1]);
  expect(opened(FROM_POINTS, "Fixtures")).toEqual(T1_FIXTURES.slice(3).map((s) => s.id));
  expect(opened(FROM_POINTS, "History")).toEqual([LIVE_SERIES_ID, ...T1_PLAYED.slice(2).map((s) => s.id)]);
});

describe("a tab without data", () => {
  test("shows its empty state, never a blank panel", () => {
    expect(FROM_POINTS.roster).toBeUndefined();
    expect(text(card({ ...FROM_POINTS, history: undefined }, "points", "History"))).toContain(EMPTY_TAB.History);
    expect(text(card(FROM_POINTS, "points", "Roster"))).toContain(EMPTY_TAB.Roster);
    expect(text(card({ ...FROM_PICK_TEAM, week: undefined }, "pickTeam", "This week"))).toContain(EMPTY_TAB["This week"]);
    expect(text(card(FROM_PICK_TEAM, "pickTeam", "This week"))).not.toContain(EMPTY_TAB["This week"]);
    expect(text(card(FROM_PICK_TEAM, "pickTeam", "History"))).not.toContain(EMPTY_TAB.History);
  });
});

describe("This week before his team's first series (spec/12, The coach card), Week 4, a later moment", () => {
  const before = { ...FROM_PICK_TEAM, week: WEEK4_BEFORE_SERIES };
  const out = text(card(before, "pickTeam", "This week"));

  test("lists the week's series with opponent and time, points as —", () => {
    expectInOrder(out, ["Roster", "Wed · v KT", "10:30am", "—", "Sat · v GEN", "8:00am", "—", "Week 4", "—", "Season"]);
  });

  test("shows no games, no score and no series line yet", () => {
    const tab = out.slice(out.indexOf("Roster") + "Roster".length, out.indexOf("Season13 games"));
    expect(tab).toBe("Wed · v KT 10:30am—Sat · v GEN 8:00am—Week 4—");
  });

  test("fills in as played: a started series shows its games and series line, the next still —", () => {
    const week = WEEK4_BEFORE_SERIES;
    const [first, second] = week.series;
    if (!first || !second) throw new Error("Week 4 has two T1 series");
    const game = { result: "W" as const, lines: ["First tower"], points: 1, counts: true };
    const started = { id: first.id, day: first.day, opponent: first.opponent, state: "live" as const, score: [1, 0] as [number, number], games: [game], points: 1 };
    const live = text(card({ ...before, week: { ...week, series: [started, second], total: 1 } }, "pickTeam", "This week"));
    expectInOrder(live, ["Wed · v KT 1–01", "G1WFirst tower1", "Series · +3 if won, −1 if lost—", "Sat · v GEN 8:00am—", "Week 41"]);
  });
});

describe("History mid-series (spec/12, The coach card)", () => {
  const out = text(card(FROM_POINTS, "points", "History"));
  const rows = html(card(FROM_POINTS, "points", "History")).match(/<tr[^>]*>.*?<\/tr>/g) ?? [];
  const live = rows.find((r) => r.includes("tag--live"));

  test("shows the series being played, tagged Live, with its points so far and in the week's total", () => {
    expect(live?.replace(/<[^>]+>/g, "")).toBe("3Sat · 1–0 DK Live2₩7.0m210");
    expectInOrder(out, ["Split 1 2027", "WeekSeriesGamesWeek pricePtsWeek pts", "3Sat · 1–0 DK Live", "2Wed · W 2–0 DNS", "Past seasons"]);
  });

  test("never as a result, and the strip's played series still show once", () => {
    expect(out).not.toContain("Sat · W 2–0 DK");
    expect(out).not.toContain("Wed · W 2–1 HLE");
    expect(html(card(FROM_POINTS, "points", "History")).match(/tag--live/g)).toHaveLength(2);
  });
});

describe("History, from Pick Team (1440.png)", () => {
  const out = text(card(FROM_PICK_TEAM, "pickTeam", "History"));

  test("holds the header, meta, strip, tabs, history and season in the picture's order", () => {
    expectInOrder(out, [
      "Coach · T1",
      "kkOma",
      "김정균",
      "Kim Jeong-gyun",
      "34",
      "Season · 1st of 10 coaches",
      "Sell",
      "Compare ›",
      "₩7.0m",
      "price 0.5",
      "11.3",
      "form · 1st",
      "24%",
      "owned · 1st",
      "+310 / −95 transfers this week",
      "W2 · Fri",
      "8",
      "v BFX",
      "W3 · Wed",
      "8",
      "v HLE",
      "W3 · Sat",
      "2",
      "Live",
      "v DK",
      "W4 · Wed · Bo3",
      "v KT",
      "W4 · Sat · Bo3",
      "v GEN",
      "W5 · Thu · Bo3",
      "v BRO",
      "This week",
      "Fixtures",
      "History",
      "Roster",
      "Split 1 2027",
      "WeekSeriesGamesWeek pricePtsWeek pts",
      "3Sat · 1–0 DK Live2₩7.0m210",
      "2Wed · W 2–0 DNS2₩6.5m715",
      "1Sat · W 2–0 NS2₩6.5m79",
      "Wed · L 1–2 GEN32",
      "Past seasons",
      "T1, scored by Flol",
      "LCK 2026982.9284",
      "LCK 20251043.1322",
      "Season",
      "13 games",
      "TotalPer gamePts",
      "First tower110.8+9",
      "Most drakes100.8+8",
      "Most barons60.5+5",
      "Most elders10.1+1",
      "Quick win00.00",
      "Series win4+12",
      "Series loss1−1",
    ]);
  });

  test("marks the price's rise and links Compare, him first", () => {
    const out = html(card(FROM_PICK_TEAM, "pickTeam", "History"));
    expect(out).toContain('<span class="rise" role="img" aria-label="up 0.5">0.5</span>');
    expect(out).toContain('href="/compare/kkoma"');
  });

  test("draws a rule above each new week, none above the first", () => {
    const rows = html(card(FROM_PICK_TEAM, "pickTeam", "History")).match(/<tr[^>]*>.*?<\/tr>/g) ?? [];
    const ruled = rows.filter((r) => r.includes("table__row--rule")).map((r) => r.replace(/<[^>]+>/g, ""));
    expect(ruled).toEqual(["2Wed · W 2–0 DNS2₩6.5m715", "1Sat · W 2–0 NS2₩6.5m79"]);
  });
});

describe("This week, from Points (1440-week.png): the same card as from Pick Team", () => {
  const out = text(card(FROM_POINTS, "points", "This week"));

  test("holds each series, its games, the series line and the week, in order", () => {
    expectInOrder(out, [
      "34",
      "Season · 1st of 10 coaches",
      "Compare ›",
      "₩7.0m",
      "price",
      "11.3",
      "form · 1st",
      "+310 / −95 transfers this week",
      "W3 · Sat",
      "2Live",
      "Wed · v HLE W 2–18",
      "G1WFirst tower · Most drakes2",
      "G2L—0",
      "G3WFirst tower · Most drakes · Most barons3",
      "Series win+3",
      "Sat · v DK 1–02",
      "G1WFirst tower · Most barons2",
      "G214:200",
      "Series · +3 if won, −1 if lost—",
      "Week 310",
      "Season",
      "13 games",
      "First tower110.8+9",
      "Series win4+12",
    ]);
  });

  test("offers Compare only, and strikes the game that doesn't count", () => {
    expect(out).not.toContain("Sell");
    const marked = html(card(FROM_POINTS, "points", "This week"));
    expect(marked.match(/coach-card__drop/g)).toHaveLength(1);
  });

  test("says Live once, on the strip, and never Final", () => {
    expect(html(card(FROM_POINTS, "points", "This week")).match(/tag--live/g)).toHaveLength(1);
    expect(out).not.toContain("Final");
  });
});

describe("the strip's series show once", () => {
  test("History starts after the strip's 3 played, Fixtures after its 3 to come", () => {
    const history = text(card(FROM_PICK_TEAM, "pickTeam", "History"));
    expect(history).not.toContain("Sat · W 2–0 DK");
    expect(history).not.toContain("Fri · W 2–1 BFX");
    const fixtures = text(card(FROM_PICK_TEAM, "pickTeam", "Fixtures"));
    expect(fixtures).not.toContain("T1 v KT");
    expect(fixtures).not.toContain("T1 v BRO");
  });

  test("the head names the coach once, without his job", () => {
    expect(text(card(FROM_PICK_TEAM, "pickTeam", "History"))).not.toContain("head coach");
  });
});

describe("Roster (1440-roster.png)", () => {
  test("lists the team's players with role, price, season and owned; yours marked", () => {
    const out = text(card(FROM_PICK_TEAM, "pickTeam", "Roster"));
    expectInOrder(out, [
      "RolePlayerPriceSeason ptsOwned",
      "TopDoran₩12.5m4518%",
      "JungleOner₩14.0m4322%",
      "MidFaker",
      "₩18.5m5546%",
      "BotPeyz₩15.0m5233%",
      "SupportKeria₩12.0m5247%",
      "Season",
    ]);
    expect(html(card(FROM_PICK_TEAM, "pickTeam", "Roster")).match(/aria-label="Your player"/g)).toHaveLength(1);
  });
});

describe("Fixtures (the player card's 1440-fixtures.png)", () => {
  test("lists T1's next series, each week's number once, and your time alone", () => {
    const out = text(card(FROM_PICK_TEAM, "pickTeam", "Fixtures"));
    expectInOrder(out, [
      "WeekSeriesYour time",
      "5Sun · T1 v KRX · Bo310:30am",
      "6Wed · T1 v DK · Bo38:00am",
      "Sat · T1 v HLE · Bo310:30am",
    ]);
    expect(out).not.toMatch(/KST|7:30pm|5:00pm/);
  });
});

test("Sell shows only from Pick Team; from any other page Compare alone (spec/12-pages.md:317)", async () => {
  expect(plain(await htmlAt("/coach/kkoma?from=pickTeam"))).toContain("Sell");
  const elsewhere = plain(await htmlAt("/coach/kkoma"));
  expect(elsewhere).toContain("Compare ›");
  expect(elsewhere).not.toContain("Sell");
});

test("the week's transfers in and out show once the game is live, never before (spec/12-pages.md:301-302)", () => {
  expect(text(card(FROM_POINTS, "points", "History"))).toContain("+310 / −95 transfers this week");
  const before = { ...FROM_POINTS, meta: { ...FROM_POINTS.meta, transfers: undefined } };
  expect(text(card(before, "points", "History"))).not.toContain("transfers this week");
});

test("a news line shows above the header, as on the player card", () => {
  const out = text(card({ ...FROM_PICK_TEAM, news: "Out for Wednesday's series" }, "pickTeam", "History"));
  expectInOrder(out, ["! Out for Wednesday's series", "Coach · T1"]);
});
