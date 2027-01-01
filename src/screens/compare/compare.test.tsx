// @vitest-environment node
import { describe, expect, test } from "vitest";
import { isRedirect } from "@tanstack/react-router";
import { expectInOrder, html, htmlAt, htmlOn, noop, plain, routerAt, text } from "../../testing/render";
import { given } from "../../testing/steps";
import { BARE_COMPARE, COMPARE_WITH_SEARCH, compareGo, PATHS, pathTo } from "../../paths";
import { sum, teamColour } from "../../parts";
import { better, searchGroups } from "./rules";
import { CHOVY, COMPARE_PLAYERS, FAKER, KKOMA, RYU, SEARCH_ROWS, type ComparePlayer } from "./fixtures";
import { CompareHead, CompareSheet } from "./Head";
import { HeadToHead } from "./HeadToHead";
import { PickSecond } from "./PickSecond";
import { ComparePage, secondFromSearch, toStatsWithNoPlayer } from ".";

/** Each figure in quiet ink, the lower of its pair, in order. */
const quieted = (out: string) => [...out.matchAll(/<span class="num compare__lower[^"]*">([^<]*)/g)].map((m) => m[1]);
/** Each figure a screen reader is told is the higher, in order. */
const saidHigher = (out: string) => [...out.matchAll(/<span class="num(?: compare__higher)?">([^<]*)<span class="unseen">, the higher</g)].map((m) => m[1]);
/** The sheet's pinned top row, on a phone. */
const pinnedRow = (out: string) => out.slice(out.indexOf('class="modal__top"'), out.indexOf('class="compare"'));
/** What stands in the sheet under that row. */
const sheet = (out: string) => out.slice(out.indexOf('class="compare"'));

describe("Faker v Chovy", () => {
  const markup = html(<ComparePage onClose={noop} />);
  const out = plain(`<${sheet(markup)}`);

  test("is the compare screen, a wide sheet named for both, with a Close key", () => {
    expect(markup).toContain('data-screen="compare"');
    expect(markup).toMatch(/class="modal__box modal__box--full modal__box--wide" role="dialog" aria-modal="true" aria-label="T1 Faker v GEN Chovy"/);
    expect(plain(pinnedRow(markup))).toContain("Close");
  });

  test("marks no top bar item current: it opens from several pages (UI-239)", () => {
    expect(markup).not.toContain("top-bar__item--on");
  });

  test("faces each other across their Seasons, each with team, role, name, price and move, Change under Chovy's price", () => {
    expectInOrder(out, ["T1", "Mid", "Faker", "₩18.5m", "₩0.5m", "Season", "55", "2nd of 10 mids", "v", "61", "1st of 10 mids", "GEN", "Mid", "Chovy", "₩17.5m", "₩0.5m", "Change", "Owned"]);
  });

  test("a shirt on his team's tile stands for each player: no portrait, and no hangul in the page's words", () => {
    expect(markup.match(/class="shirt-tile shirt-tile--face/g)).toHaveLength(2);
    expect(plain(markup)).not.toMatch(/portrait|\p{Script=Hangul}/u);
  });

  test("a phone's pinned top row holds both names with their teams, Change, then Close", () => {
    expectInOrder(plain(pinnedRow(markup)), ["T1", "Faker", "v", "GEN", "Chovy", "Change", "Close"]);
  });

  test("a price that fell is a fall, in the league's money; one that held has no chip", () => {
    const head = (moveM: number | undefined) => html(<CompareHead left={{ ...FAKER, moveM }} right={null} />);
    expect(head(-0.2)).toMatch(/<span class="fall compare__move" role="img" aria-label="down ₩0.2m">₩0.2m</);
    expect(head(undefined)).not.toMatch(/compare__move/);
  });

  test("holds the board's first rows in the picture's order, with no Price row and no Form (Craig, 27 Dec 2026)", () => {
    expect(out).not.toMatch(/\bForm\b/);
    expectInOrder(out, [
      "46%", "Owned", "41%",
      "W2 08/01", "W", "11", "BFX", "W3 13/01", "W", "12", "HLE", "W3 16/01", "5", "DK", "Last 3",
      "W2 09/01", "W", "9", "KRX", "W3 13/01", "W", "14", "KT", "W3 16/01", "W", "8", "HLE",
      "W4 20/01", "KT", "W4 23/01", "GEN", "W5 28/01", "BRO", "Next 3", "W4 21/01", "BRO", "W4 23/01", "T1", "W5 27/01", "DNS",
      "Total",
    ]);
    expect(out).not.toContain("Price");
  });

  test("the next series is marked on both sides, the two after it quiet, and the one where the two meet has no mark of its own", () => {
    expect([...markup.matchAll(/class="compare__series compare__series--(\w+)"/g)].map((m) => m[1])).toEqual(["first", "later", "later", "first", "later", "later"]);
  });

  test("each played series says who won it, green or red, and one being played says nothing yet", () => {
    const last3 = (results: string) => [...results.matchAll(/class="(result-square[^"]*)">(\w)</g)].map((m) => [m[2], m[1]!.includes("--won")]);
    expect(last3(markup)).toEqual(Array(5).fill(["W", true]));
    const beaten: ComparePlayer = { ...FAKER, last3: FAKER.last3.map((s) => ({ ...s, score: [1, 2], live: false })) };
    expect(last3(html(<HeadToHead left={beaten} right={{ ...CHOVY, last3: [] }} />))).toEqual(Array(3).fill(["L", false]));
  });

  test("the two teams' colours, half each, close the head", () => {
    const line = /class="team-line[^>]*><i style="background:([^"]+)"><\/i><i style="background:([^"]+)"/.exec(markup)!;
    expect(line[1]).toBe(teamColour("T1"));
    expect(line[2]).toBe(teamColour("GEN"));
  });

  test("holds each line's total, per game and points, mirrored, in the picture's order", () => {
    expectInOrder(out, [
      "Total", "Per game", "Pts", "Scoring", "Pts", "Per game", "Total",
      "64", "4.9", "+19", "Kills", "+24", "4.7", "70",
      "86", "6.6", "+16", "Assists", "+12", "4.9", "74",
      "26", "2.0", "−4", "Deaths", "−2", "0.6", "9",
      "9", "0.7", "+9", "Gold lead at 15", "+11", "0.7", "11",
      "5", "0.4", "+5", "Solo kills", "+8", "0.5", "8",
      "3", "0.2", "+3", "First blood", "+3", "0.2", "3",
      "4", "0.3", "+4", "Deathless", "+4", "0.3", "4",
      "1", "0.1", "+1", "Quadra+", "+1", "0.1", "1",
      "2", "0.2", "+2", "Steals", "0", "0.0", "0",
    ]);
  });

  test("quiets only the lower Season and line points; level lines and Price and Owned never", () => {
    expect(quieted(markup)).toEqual(["55", "+19", "+12", "−4", "+9", "+5", "0"]);
    expect(saidHigher(markup)).toEqual(["61", "+24", "+16", "−2", "+11", "+8", "+2"]);
    expect(markup).toContain('class="rise compare__move"');
  });

  test("only a line's higher points stand on the lit block, never a Season", () => {
    expect([...markup.matchAll(/class="num compare__higher">([^<]*)/g)].map((m) => m[1])).toEqual(["+24", "+16", "−2", "+11", "+8", "+2"]);
  });

  test("a level Season has no mark", () => {
    const level: ComparePlayer = { ...CHOVY, season: FAKER.season, lines: FAKER.lines };
    const both = html(<><CompareHead left={FAKER} right={level} /><HeadToHead left={FAKER} right={level} /></>);
    expect(quieted(both)).toEqual([]);
    expect(saidHigher(both)).toEqual([]);
  });

  test("a Season in three figures steps both head figures down together", () => {
    const head = (right: ComparePlayer) => html(<CompareHead left={FAKER} right={right} />);
    expect(head(CHOVY)).not.toContain("compare__score--long");
    expect(head({ ...CHOVY, season: { ...CHOVY.season, points: 104 } })).toContain("compare__score--long");
  });
});

describe("the second player not picked yet", () => {
  const page = html(<ComparePage right={null} onClose={noop} />);
  const out = plain(`<${sheet(page)}`);

  test("shows Faker alone, then the search with mids first", () => {
    expectInOrder(out, ["T1", "Mid", "Faker", "v", "Mids", "Other roles ›", "GEN", "Chovy", "21/01", "BRO", "23/01", "T1", "₩17.5m", "61", "HLE", "Zeka", "₩15.0m", "41"]);
    expectInOrder(out, ["DNS", "BuLLDoG", "₩11.0m", "36", "DK", "ShowMaker", "₩13.0m", "33"]);
    expect(page).toContain('aria-label="Compare T1 Faker"');
    expect(plain(page)).not.toMatch(/Change|Season/);
    expect(html(<ComparePage right={null} onClose={noop} />)).toContain('placeholder="Find a player"');
  });

  test("lists his role only, never himself, and no coach", () => {
    expect(out).not.toMatch(/Ruler|kkOma|Tops|Coaches/);
    expect(out.match(/Faker/g)).toHaveLength(1);
  });

  test("a search no one matches says so, for a player and for a coach", () => {
    const nobody = { rows: [], canPick: () => true, onPick: noop };
    expect(text(<PickSecond first={FAKER} {...nobody} />)).toContain("No players found");
    expect(text(<PickSecond first={KKOMA} {...nobody} />)).toContain("No coaches found");
    expect(out).not.toContain("found");
  });

  test("a row is a key only where Compare has his lines", () => {
    const markup = html(<ComparePage right={null} onClose={noop} />);
    const keys = [...markup.matchAll(/<button[^>]*class="compare__result [^>]*>.*?<\/button>/g)].map((m) => plain(m[0]));
    expect(keys).toHaveLength(1);
    expectInOrder(keys[0]!, ["GEN", "Chovy", "61"]);
  });
});

describe("kkOma v Ryu", () => {
  const out = plain(`<${sheet(html(<ComparePage left={KKOMA} right={RYU} onClose={noop} />))}`);

  test("faces each other as coaches, then the board's first rows", () => {
    expectInOrder(out, ["T1", "Coach", "kkOma", "₩7.0m", "₩0.5m", "Season", "34", "1st of 10 coaches", "v", "26", "2nd of 10 coaches", "GEN", "Coach", "Ryu", "₩7.0m", "Change"]);
    expectInOrder(out, ["Change", "24%", "Owned", "21%", "Last 3", "Next 3"]);
  });

  test("holds the coach lines, with no per-game figure on the series rows", () => {
    expectInOrder(out, [
      "11", "0.8", "+9", "First tower", "+3", "0.3", "5",
      "10", "0.8", "+8", "Most drakes", "+3", "0.3", "4",
      "6", "0.5", "+5", "Most barons", "+2", "0.2", "3",
      "1", "0.1", "+1", "Most elders", "0", "0.0", "0",
      "0", "0.0", "0", "Quick win", "0", "0.1", "1",
      "4", "+12", "Series win", "+18", "6",
      "1", "−1", "Series loss", "0", "0",
    ]);
    expect(out).toContain("4+12Series win+18, the higher6");
  });

  test("searching from a coach lists coaches only, with no Other roles", () => {
    const pick = text(<ComparePage left={KKOMA} right={null} onClose={noop} />);
    expectInOrder(pick, ["Coaches", "Ryu", "Homme", "Ssong", "cvMax", "Score", "Joker"]);
    expect(pick).not.toMatch(/Mids|Chovy|Other roles/);
    expect(html(<ComparePage left={KKOMA} right={null} onClose={noop} />)).toContain('placeholder="Find a coach"');
  });
});

/** Where Compare's guard sends a player id: the redirect's path, or undefined when Compare opens. */
function sentTo(id: string | undefined): unknown {
  try {
    toStatsWithNoPlayer(id);
  } catch (err) {
    return isRedirect(err) ? err.options.to : err;
  }
  return undefined;
}

describe("the route", () => {
  test("a bare /compare, with no player, goes to Stats, never a made-up comparison (spec/12, Compare)", async () => {
    expect(sentTo(undefined)).toBe(PATHS.stats);
    expect(await htmlAt(BARE_COMPARE)).not.toContain('data-screen="compare"');
  });

  test("a player Compare has no lines for is no player: Stats too", async () => {
    expect(sentTo("nobody")).toBe(PATHS.stats);
    // Only the loading layout on the way there, never Compare's sheet.
    const out = await htmlAt(pathTo(compareGo("nobody")));
    expect(out).toContain("state-loading");
    expect(out).not.toContain('role="dialog"');
  });

  test("the second player lives in the address, so a reload keeps the pair (spec/12-pages.md:234-236; UI-240)", async () => {
    const at = (withId: string) => `${pathTo(compareGo(FAKER.id))}?${COMPARE_WITH_SEARCH}=${withId}`;
    expectInOrder(plain(await htmlAt(at(CHOVY.id))), ["Faker", "v", "Chovy"]);
    expect(secondFromSearch(FAKER, { [COMPARE_WITH_SEARCH]: CHOVY.id })).toBe(CHOVY);
    // Never himself, a coach only against a coach: such an address opens as a bare one.
    expect(secondFromSearch(FAKER, { [COMPARE_WITH_SEARCH]: FAKER.id })).toBeUndefined();
    expect(secondFromSearch(FAKER, { [COMPARE_WITH_SEARCH]: KKOMA.id })).toBeUndefined();
    expectInOrder(plain(await htmlAt(at(KKOMA.id))), ["Faker", "v", "Chovy"]);
  });

  test("opens on the player whose card it came from, from both cards", async () => {
    expect(sentTo(FAKER.id)).toBeUndefined();
    expectInOrder(text(<ComparePage left={KKOMA} onClose={noop} />), ["kkOma", "v", "Ryu"]);
    expectInOrder(plain(await htmlAt(pathTo(compareGo(CHOVY.id)))), ["Chovy", "v", "Faker"]);
    expect(await htmlAt(pathTo({ to: PATHS.playerCard, params: { playerId: FAKER.id } }))).toContain(`href="${pathTo(compareGo(FAKER.id))}"`);
    expect(await htmlAt(pathTo({ to: PATHS.coachCard, params: { coachId: KKOMA.id } }))).toContain(`href="${pathTo(compareGo(KKOMA.id))}"`);
  });
});

/** Compare's Close and Esc, on a router whose history is `entries`, Compare the last. */
function closeCompare(entries: string[]) {
  const router = routerAt(...entries);
  let close = () => {};
  const Compare = () => {
    const page = ComparePage({});
    close = given(page, CompareSheet).onClose;
    return page;
  };
  htmlOn(router, <Compare />);
  close();
  return router;
}

describe("Close goes back to the card (approved/compare/README.md)", () => {
  const card = "/player/faker?from=pickTeam";

  test("in place, so the card keeps the page that opened it and its own Close goes back there, never round to Compare", () => {
    const { history } = closeCompare(["/pick-team", card, "/compare/faker"]);
    expect(history.location.href).toBe(card);
    history.back();
    expect(history.location.pathname).toBe("/pick-team");
  });

  test("opened from a link, with no card behind it, on the first player's card in Compare's place", () => {
    const { history } = closeCompare(["/compare/faker"]);
    expect(history.location.pathname).toBe("/player/faker");
    expect(history.canGoBack()).toBe(false);
  });
});

describe("the rules", () => {
  test("the search lists every player of his role, with no cap; typing narrows it (spec/12, Compare)", () => {
    const mids = SEARCH_ROWS.filter((r) => r.role === "mid" && r.name !== FAKER.name).map((r) => r.name);
    const out = text(<ComparePage right={null} onClose={noop} />);
    for (const name of mids) expect(out).toContain(name);
    expect(searchGroups(SEARCH_ROWS, FAKER, "", false).flatMap((g) => g.rows.map((r) => r.name)).sort()).toEqual([...mids].sort());
    expect(searchGroups(SEARCH_ROWS, FAKER, "cho", false).flatMap((g) => g.rows.map((r) => r.name))).toEqual([CHOVY.name]);
  });

  test("the higher number is better, and level is unmarked", () => {
    expect(better(-4, -2)).toBe("right");
    expect(better(22, 24)).toBe("right");
    expect(better(16, 12)).toBe("left");
    expect(better(3, 3)).toBeNull();
  });

  test("Other roles lists his role first, then the rest in the broadcast's order", () => {
    expect(searchGroups(SEARCH_ROWS, FAKER, "", true).map((g) => g.role)).toEqual(["mid", "top", "jng", "bot", "sup"]);
  });

  test("a typed name searches every role he can be compared with", () => {
    const found = searchGroups(SEARCH_ROWS, FAKER, "ru", false).flatMap((g) => g.rows.map((r) => r.name));
    expect(found).toEqual(["Ruler"]);
    expect(searchGroups(SEARCH_ROWS, KKOMA, "ru", false)).toEqual([]);
  });

  test("each side's season is the sum of its line points", () => {
    for (const p of Object.values(COMPARE_PLAYERS)) expect(sum(p.lines.map((l) => l.points ?? 0)), p.name).toBe(p.season.points);
    expect(Object.keys(COMPARE_PLAYERS)).toEqual([FAKER.name, CHOVY.name, KKOMA.name, RYU.name]);
  });
});
