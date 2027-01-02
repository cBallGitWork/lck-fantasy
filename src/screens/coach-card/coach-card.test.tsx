// @vitest-environment node
import { describe, expect, test, vi } from "vitest";
import { ROSTERS } from "../../fixtures/rosters";
import { T1_FIXTURES, T1_PLAYED } from "../../fixtures/t1Season";
import { LIVE_SERIES_ID, playerId } from "../../fixtures/week3";
import { PATHS } from "../../paths";
import { ROLE_KEYS } from "../../rift";
import { expectInOrder, html, htmlAt, noop, plain, text } from "../../testing/render";
import { given } from "../../testing/steps";
import { CoachCard } from "./CoachCard";
import { EMPTY_TAB, TABS, WORDS } from "./words";
import { FROM_PICK_TEAM, FROM_POINTS, WEEK4_BEFORE_SERIES } from "./fixtures";
import { CoachCardPage, FIRST_TAB, TRANSFER_OUT } from "./index";
import type { CoachCardData, CoachFrom, CoachTab } from "./types";

const card = (data: CoachCardData, from: CoachFrom, tab: CoachTab) => <CoachCard data={data} transfer={from === "pickTeam" ? { mine: true, onTransfer: noop } : undefined} initialTab={tab} />;

describe("the page", () => {
  test("is the coach-card screen: the card over the page, opened on the picture's tab", () => {
    const out = html(<CoachCardPage data={FROM_PICK_TEAM} from="pickTeam" onClose={noop} />);
    expect(out).toContain('data-screen="coach-card"');
    expect(out).toContain('role="dialog"');
    expect(out).toMatch(/aria-current="page"[^>]*>Pick Team/);
    expect(out).toMatch(/aria-selected="true"[^>]*>History</);
    expect(FIRST_TAB).toEqual({ pickTeam: "History", points: "This week", createTeam: "History" });
    expect(out).toMatch(/<div class="modal__box modal__box--full" role="dialog" aria-modal="true" aria-label="T1 kkOma">/);
  });

  test("shows no hangul: his name is his team's bar, code and name (plate.md, Never 1 and Rules 4; UI-353)", () => {
    const out = html(card(FROM_PICK_TEAM, "pickTeam", "History"));
    expect(out).not.toMatch(/[\u3131-\u318E\uAC00-\uD7A3]/);
    expect(out).toMatch(/<h1 class="short-card__name"><i class="team-bar team-bar--wide"[^>]*><\/i><span class="short-card__team">T1<\/span> <span class="short-card__handle">kkOma<\/span>/);
  });

  test("a season of one game reads 1 game", () => {
    const one = { ...FROM_PICK_TEAM, season: { ...FROM_PICK_TEAM.season, games: 1 } };
    expect(text(card(one, "pickTeam", "History"))).toContain("Season 1 game");
  });

  test("Sell opens Transfers with the coach sold, his slot picked for the list to fill", async () => {
    // His slot is the dashed empty slot, `Put back` under it (spec/12, A sold player's slot), the list on coaches.
    expect(TRANSFER_OUT).toBe("/transfers?sell=coach");
    const sold = await htmlAt(TRANSFER_OUT);
    expect(sold).toContain('aria-label="Put back kkOma"');
    expect(sold).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*<\/svg>Coach</);
    const unsold = await htmlAt(PATHS.transfers);
    expect(unsold).not.toContain("squad-table__row--sold");
    // Nothing confirmed yet at the preview's moment: no confirm line.
    expect(plain(unsold)).not.toContain("Siwoo ₩11.5m → Kingen ₩6.5m");
    expect(await htmlAt("/transfers?sell=nobody")).not.toContain("squad-table__row--sold");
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
    const coaches = Object.values(ROSTERS).map((roster) => roster[ROLE_KEYS.length] ?? "");
    for (const name of coaches) expect(plain(await htmlAt(`/coach/${playerId(name)}`)), name).not.toContain(WORDS.noSuchCoach);
  });
});

test("each series in Fixtures and History opens its page (spec/12, Series page: opened from every series row anywhere)", () => {
  /** The series the tab's own rows open, without the strip's above it. */
  const opened = (data: CoachCardData, tab: CoachTab) => [...html(card(data, "points", tab)).split('role="tabpanel"')[1]!.matchAll(/href="\/series\/([^"]+)"/g)].map((m) => m[1]);
  expect(opened(FROM_POINTS, "Fixtures")).toEqual(T1_FIXTURES.map((s) => s.id));
  expect(opened(FROM_POINTS, "History")).toEqual([...[...T1_PLAYED].reverse().map((s) => s.id), LIVE_SERIES_ID]);
  expect(opened(FROM_POINTS, "This week")).toEqual(["w3-wed-1", LIVE_SERIES_ID]);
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

/** The head, then the strip and the tabs; and the rail, after the open tab. */
const HEAD = ["T1", "kkOma", "Coach", "Kim Jeong-gyun", "₩7.0m", "₩0.5m", "Season", "1st", "Among 10 coaches", "34"];
const STRIP = ["Last 3 series", "W2 · Fri", "BFX", "8", "pts", "W3 · Wed", "HLE", "8", "pts", "W3 · Sat", "DK", "2", "pts", "Live", "Next 3 series", "W4 · Wed", "KT", "Best of 3", "W4 · Sat", "GEN", "W5 · Thu", "BRO"];
const RAIL = [
  "Owned", "24%", "1st", "Transfers this week", "In", "310", "Out", "95",
  "Season", "13 games", "Total", "Per game", "Pts",
  "First tower", "11", "0.8", "+9",
  "Most drakes", "10", "0.8", "+8",
  "Most barons", "6", "0.5", "+5",
  "Most elders", "1", "0.1", "+1",
  "Quick win", "0", "0.0", "0",
  "Series win", "4", "+12",
  "Series loss", "1", "−1",
];
/** The open tab's own words, between the tabs and the rail. */
const tabOf = (data: CoachCardData, from: CoachFrom, tab: CoachTab) => {
  const out = text(card(data, from, tab));
  return out.slice(out.indexOf("Roster") + "Roster".length, out.indexOf("Owned24%"));
};

describe("History, from Pick Team (1440.png)", () => {
  const screen = card(FROM_PICK_TEAM, "pickTeam", "History");

  test("holds the picture's content in its order: every series this season, oldest first, one being played tagged Live", () => {
    expectInOrder(text(screen), [
      ...HEAD,
      "Sell",
      "Compare ›",
      ...STRIP,
      ...TABS,
      "LCK Cup 2027",
      "Series", "Result", "Games", "Pts",
      "Week 1", "₩6.5m", "9",
      "Wed", "GEN", "L 1–2", "3", "2",
      "Sat", "NS", "W 2–0", "2", "7",
      "Week 2", "₩6.5m", "15",
      "Wed", "DNS", "W 2–0", "2", "7",
      "Fri", "BFX", "W 2–1", "3", "8",
      "Week 3", "₩7.0m", "10",
      "Wed", "HLE", "W 2–1", "3", "8",
      "Sat", "DK", "1–0", "Live", "2", "2",
      "Past seasons", "LCK, scored by Flol",
      "Season", "Games", "Per game", "Pts",
      "LCK 2026", "98", "2.9", "284",
      "LCK 2025", "104", "3.1", "322",
      ...RAIL,
    ]);
  });

  test("shows no form (Craig, 27 Dec 2026)", () => {
    expect(text(screen)).not.toMatch(/\bForm\b/);
  });

  test("has no K D A: a coach has none (What binds 5)", () => {
    expect(text(screen)).not.toContain("K D A");
  });

  test("a series line has no per game (What binds 7)", () => {
    expect(text(screen)).toContain("Series win4+12Series loss1−1");
  });

  test("the live series is never a result, and Live shows on the strip and in its row alone", () => {
    expect(text(screen)).not.toContain("W 1–0");
    expect(html(screen).match(/tag--live/g)).toHaveLength(2);
  });

  test("marks the price's rise and links Compare, him first", () => {
    const out = html(screen);
    expect(out).toMatch(/<span class="rise short-card__move" role="img" aria-label="[^"]*">₩0\.5m<\/span>/);
    expect(out).toContain('href="/compare/kkoma"');
  });
});

describe("This week, from Points (1440-week.png)", () => {
  const screen = card(FROM_POINTS, "points", "This week");

  test("holds the week's band, then each series, its games and its own row, in order", () => {
    expectInOrder(text(screen), [
      ...HEAD,
      "Compare ›",
      ...TABS,
      "Week 3", "10",
      "Wed", "HLE", "W 2–1", "8",
      "Game", "Scored", "Pts",
      "G1", "W", "First tower · Most drakes", "2",
      "G2", "L", "—", "0",
      "G3", "W", "First tower · Most drakes · Most barons", "3",
      "Series win", "+3",
      "Sat", "DK", "1–0", "2",
      "G1", "W", "First tower · Most barons", "2",
      "G2", "14:20", "0",
      "+3 if won, −1 if lost", "—",
      ...RAIL,
    ]);
  });

  test("offers Compare only, and draws the game that doesn't count in quiet ink", () => {
    expect(text(screen)).not.toContain("Sell");
    expect(html(screen).match(/card-week__dropped/g)).toHaveLength(1);
  });

  test("each game's W or L and the finished series' are on their squares, the live game's and series' none (What binds 4)", () => {
    const week = html(screen).split('class="card-week"')[1]!;
    expect([...week.matchAll(/class="result-square[^"]*">([WL])</g)].map((m) => m[1])).toEqual(["W", "W", "L", "W", "W"]);
    expect(week).toMatch(/card-week__dropped"><td[^>]*>G2<\/td><td[^>]*><span class="result-square">L</);
  });

  test("says Live once, on the strip, and never Final", () => {
    expect(html(screen).match(/tag--live/g)).toHaveLength(1);
    expect(text(screen)).not.toContain("Final");
  });

  test("a lost series ends with Series loss −1", () => {
    const [won] = FROM_POINTS.week?.series ?? [];
    if (won?.state !== "final") throw new Error("Week 3's first T1 series is final");
    const week = { ...FROM_POINTS.week!, series: [{ ...won, score: [1, 2] as [number, number], result: -1 }] };
    expect(tabOf({ ...FROM_POINTS, week }, "points", "This week")).toContain("Series loss−1");
    // Level, it is nobody's yet (#1079).
    const level = tabOf({ ...FROM_POINTS, week: { ...week, series: [{ ...won, score: [1, 1] as [number, number] }] } }, "points", "This week");
    expect(level).not.toContain("Series loss");
    expect(level).toContain("+3 if won, −1 if lost");
  });
});

describe("This week before his team's first series (spec/12, The coach card), Week 4, a later moment", () => {
  const before = { ...FROM_PICK_TEAM, week: WEEK4_BEFORE_SERIES };

  test("lists the week's series with opponent and time, points as —; no games, score or series row yet", () => {
    expect(tabOf(before, "pickTeam", "This week")).toBe("Week 4 —Wed 20 Janv  KT10:30am—Sat 23 Janv  GEN8:00am—");
  });

  test("fills in as played: a started series shows its games and its own row, the next still —", () => {
    const week = WEEK4_BEFORE_SERIES;
    const [first, second] = week.series;
    if (!first || !second) throw new Error("Week 4 has two T1 series");
    const game = { game: 1, result: "W" as const, lines: ["First tower"], points: 1, counts: true };
    const started = { id: first.id, day: first.day, opponent: first.opponent, state: "live" as const, score: [1, 0] as [number, number], games: [game], points: 1 };
    const live = tabOf({ ...before, week: { ...week, series: [started, second], total: 1 } }, "pickTeam", "This week");
    expect(live).toBe("Week 4 1Wed 20 Janv  KT1–01GameScoredPtsG1WFirst tower1+3 if won, −1 if lost—Sat 23 Janv  GEN8:00am—");
  });
});

describe("Roster (1440-roster.png)", () => {
  const screen = card(FROM_PICK_TEAM, "pickTeam", "Roster");

  test("lists the team's players in role order with team and name, price, owned and points", () => {
    expect(tabOf(FROM_PICK_TEAM, "pickTeam", "Roster")).toBe(
      "PlayerPriceOwnedPts TopT1 Doran₩12.5m18%45 JungleT1 Oner₩14.0m22%43 MidT1 Faker₩18.5m46%55 BotT1 Peyz₩15.0m33%52 SupportT1 Keria₩12.0m47%52",
    );
  });

  test("marks yours, and each name opens his player card", () => {
    const out = html(screen);
    expect(out.match(/aria-label="Your player"/g)).toHaveLength(1);
    expect(out).toMatch(/<tr class="coach-card__mine">(?:(?!<\/tr>).)*Faker/);
    for (const name of ["doran", "oner", "faker", "peyz", "keria"]) expect(out).toContain(`href="/player/${name}"`);
  });
});

describe("Fixtures, the player card's", () => {
  test("lists T1's every series to come, the strip's 3 first, each week's number once, and your time alone", () => {
    expect(tabOf(FROM_PICK_TEAM, "pickTeam", "Fixtures")).toBe("WeekSeriesYour time4Wed 20 Janv  KT · Best of 310:30amSat 23 Janv  GEN · Best of 38:00am5Thu 28 Janv  BRO · Best of 38:00amSun 31 Janv  KRX · Best of 310:30am6Wed 3 Febv  DK · Best of 38:00amSat 6 Febv  HLE · Best of 310:30am");
  });
});

describe("the keys follow where the card opened and whose coach he is, as the player card's (spec/12; Craig, 1 Dec 2026, on #585; #1068)", () => {
  const acts = async (path: string) => {
    const markup = await htmlAt(path);
    return plain(markup.slice(markup.indexOf('class="full-card__acts"'), markup.indexOf('class="full-card__body"')));
  };

  test("from Pick Team, Stats, the hub or any other page: Sell for your coach", async () => {
    for (const path of ["/coach/kkoma?from=pickTeam", "/coach/kkoma", "/coach/t1", "/coach/kkoma?from=stats"]) {
      const keys = await acts(path);
      expectInOrder(keys, [WORDS.transferOut, "Compare ›"]);
      expect(keys, path).not.toContain(WORDS.transferIn);
    }
  });

  test("from any other page: Buy for a coach who isn't yours", async () => {
    for (const path of ["/coach/ryu", "/coach/gen"]) {
      const keys = await acts(path);
      expectInOrder(keys, [WORDS.transferIn, "Compare ›"]);
      expect(keys, path).not.toContain(WORDS.transferOut);
    }
  });

  test("from Points: Compare alone, yours or not", async () => {
    for (const path of ["/coach/kkoma?from=points", "/coach/ryu?from=points"]) {
      const keys = await acts(path);
      expect(keys).toContain("Compare ›");
      for (const key of [WORDS.transferOut, WORDS.transferIn]) expect(keys, path).not.toContain(key);
    }
  });

  test("Sell goes to Transfers with your coach sold; Buy with that one picked, the list on coaches and nobody sold", async () => {
    const goesTo = (props: { id: string; mine: boolean }) => {
      const onGo = vi.fn();
      const page = CoachCardPage({ data: FROM_PICK_TEAM, onClose: noop, onGo, ...props });
      given(page, CoachCard).transfer?.onTransfer();
      return onGo.mock.lastCall?.[0] as string;
    };
    expect(goesTo({ id: "t1", mine: true })).toBe(TRANSFER_OUT);
    expect(goesTo({ id: "ryu", mine: false })).toBe("/transfers?buy=ryu");
    const buying = await htmlAt("/transfers?buy=ryu");
    expect(buying).toMatch(/aria-pressed="true"[^>]*>(?:(?!<\/button>).)*<\/svg>Coach</);
    expect(buying).toContain('href="/coach/ryu"');
    expect(buying).not.toContain('aria-label="Put back');
  });

  test("from Pick your squad: Buy back there for him, never Sell, the last split's coach too, and no top-bar page lit (#1203)", async () => {
    for (const path of ["/coach/ryu?from=createTeam", "/coach/kkoma?from=createTeam"]) {
      const keys = await acts(path);
      expectInOrder(keys, [WORDS.transferIn, "Compare ›"]);
      expect(keys, path).not.toContain(WORDS.transferOut);
    }
    const onGo = vi.fn();
    const page = CoachCardPage({ data: FROM_PICK_TEAM, id: "t1", from: "createTeam", mine: true, onClose: noop, onGo });
    given(page, CoachCard).transfer?.onTransfer();
    expect(onGo).toHaveBeenCalledWith("/create-team?buy=t1");
    expect(html(page)).not.toMatch(/top-bar__item--on/);
  });
});

test("the week's transfers in and out show once the game is live, never before (spec/12-pages.md:301-302)", () => {
  expectInOrder(text(card(FROM_POINTS, "points", "History")), ["Transfers this week", "In", "310", "Out", "95"]);
  expect(text(card({ ...FROM_POINTS, transfers: undefined }, "points", "History"))).not.toContain("Transfers this week");
});

test("a news line shows under the head, as on the player card", () => {
  const out = text(card({ ...FROM_PICK_TEAM, news: "Out for Wednesday's series" }, "pickTeam", "History"));
  expectInOrder(out, [...HEAD, "Out for Wednesday's series", "Sell"]);
});
