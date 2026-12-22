// @vitest-environment node
import { describe, expect, test } from "vitest";
import { createMemoryHistory, isRedirect, RouterContextProvider } from "@tanstack/react-router";
import { renderToStaticMarkup } from "react-dom/server";
import { makeRouter } from "../../app/router";
import { expectInOrder, html, htmlAt, noop, plain, text } from "../../testing/render";
import { given } from "../../testing/steps";
import { BARE_COMPARE, COMPARE_WITH_SEARCH, compareGo, PATHS, pathTo } from "../../paths";
import { sum } from "../../parts";
import { better, searchGroups } from "./rules";
import { CompareSheet } from "./HeadToHead";
import { CHOVY, COMPARE_PLAYERS, FAKER, KKOMA, RYU, SEARCH_ROWS } from "./fixtures";
import { PickSecond } from "./PickSecond";
import { ComparePage, secondFromSearch, toStatsWithNoPlayer } from ".";

/** The text of each bold (better) cell, in order. */
const bold = (out: string) => [...out.matchAll(/compare__better">([^<]*)/g)].map((m) => m[1]);

describe("Faker v Chovy", () => {
  const out = text(<ComparePage onClose={noop} />);
  const markup = html(<ComparePage onClose={noop} />);

  test("is the compare screen, a card with ✕", () => {
    expect(markup).toContain('data-screen="compare"');
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-label="Close"');
  });

  test("marks no top bar item current: it opens from several pages (UI-239)", () => {
    expect(markup).not.toContain("top-bar__item--on");
  });

  test("faces each other across a v, Change › under Chovy", () => {
    expectInOrder(out, ["portrait", "Mid · T1", "Faker", "이상혁", "v", "portrait", "Mid · GEN", "Chovy", "정지훈", "Change ›"]);
  });

  test("holds the top table in the picture's order", () => {
    expectInOrder(out, [
      "55", "2nd of 10 mids", "Season", "61", "1st of 10 mids",
      "18.3", "Form", "20.3",
      "₩18.5m", "0.5", "Price", "₩17.5m", "0.5",
      "46%", "Owned", "41%",
      "Week 2 · Fri", "11", "v BFX", "Week 3 · Wed", "12", "v HLE", "Week 3 · Sat", "5", "v DK", "Last 3",
      "Week 2 · Sat", "9", "v KRX", "Week 3 · Wed", "14", "v KT", "Week 3 · Sat", "8", "v HLE",
      "Week 4 · Wed", "v KT", "Week 4 · Sat", "v GEN", "Week 5 · Thu", "v BRO", "Next 3", "Week 4 · Thu", "v BRO", "Week 4 · Sat", "v T1", "Week 5 · Wed", "v DNS",
    ]);
  });

  test("holds each line's total, per game and points, mirrored, in the picture's order", () => {
    expectInOrder(out, [
      "Total", "Per game", "Pts", "Pts", "Per game", "Total",
      "64", "4.9", "+19", "Kills", "+24", "4.7", "70",
      "86", "6.6", "+16", "Assists", "+12", "4.9", "74",
      "26", "2.0", "−4", "Deaths", "−2", "0.6", "9",
      "9", "0.7", "+9", "Gold lead at 15", "+11", "0.7", "11",
      "5", "0.4", "+5", "Solo kills", "+8", "0.5", "8",
      "3", "0.2", "+3", "First bloods", "+3", "0.2", "3",
      "4", "0.3", "+4", "Deathless", "+4", "0.3", "4",
      "1", "0.1", "+1", "Quadra kills", "+1", "0.1", "1",
      "2", "0.2", "+2", "Steals", "0", "0.0", "0",
    ]);
  });

  test("marks only Season, Form and the better line points; level lines and Price and Owned never", () => {
    expect(bold(markup)).toEqual(["61", "20.3", "+24", "+16", "−2", "+11", "+8", "+2"]);
    expect(markup).toContain('class="rise compare__move"');
  });
});

describe("the second player not picked yet", () => {
  const out = text(<ComparePage right={null} onClose={noop} />);

  test("shows Faker alone, then the search with mids first", () => {
    expectInOrder(out, ["Mid · T1", "Faker", "이상혁", "v", "Mids", "GEN", "Chovy", "₩17.5m", "61", "HLE", "Zeka", "₩15.0m", "41"]);
    expectInOrder(out, ["DNS", "BuLLDoG", "₩11.0m", "36", "DK", "ShowMaker", "₩13.0m", "33", "All mids · Other roles ›"]);
    expect(out).not.toContain("Change ›");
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
    expect(markup.match(/role="button"/g)).toHaveLength(1);
    expect(markup).toMatch(/role="button"[^>]*><td class="quiet"><i class="team-bar"[^>]*><\/i>GEN<\/td><td class="compare__result-name">Chovy/);
  });
});

describe("kkOma v Ryu", () => {
  const out = text(<ComparePage left={KKOMA} right={RYU} onClose={noop} />);

  test("faces each other as coaches, then the top table", () => {
    expectInOrder(out, ["Coach · T1", "kkOma", "김정균", "v", "Coach · GEN", "Ryu", "류상욱", "Change ›"]);
    expectInOrder(out, ["34", "1st of 10 coaches", "Season", "26", "2nd of 10 coaches", "11.3", "Form", "8.7", "₩7.0m", "0.5", "Price", "₩7.0m", "24%", "Owned", "21%"]);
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
    expect(out).toContain("4+12Series win+186");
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
    expect(await htmlAt(pathTo(compareGo("nobody")))).not.toContain('data-screen="compare"');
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

/** Compare's ✕ and Esc, on a router whose history is `entries`, Compare the last. */
function closeCompare(entries: string[]) {
  const router = makeRouter(createMemoryHistory({ initialEntries: entries, initialIndex: entries.length - 1 }));
  let close = () => {};
  const Compare = () => {
    const page = ComparePage({});
    close = given(page, CompareSheet).onClose;
    return page;
  };
  renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <Compare />
    </RouterContextProvider>,
  );
  close();
  return router;
}

describe("✕ closes back to the card (approved/compare/README.md)", () => {
  const card = "/player/faker?from=pickTeam";

  test("in place, so the card keeps the page that opened it and its own ✕ goes back there, never round to Compare", () => {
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
    for (const p of Object.values(COMPARE_PLAYERS)) expect(sum(p.lines.map((l) => l.points)), p.name).toBe(p.season.points);
    expect(Object.keys(COMPARE_PLAYERS)).toEqual([FAKER.name, CHOVY.name, KKOMA.name, RYU.name]);
  });
});
