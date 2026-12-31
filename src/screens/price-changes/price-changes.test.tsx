// @vitest-environment node
import { describe, expect, test } from "vitest";
import { SIGNED_IN, STATS_PLAYERS } from "../../fixtures/week3";
import { RIOT_NOTICE } from "../../parts";
import { PATHS } from "../../paths";
import { expectInOrder, html, htmlAt, plain, text } from "../../testing/render";
import { PRICE_WEEKS, WEEK3_PRICES, WEEK4_PRICES } from "./fixtures";
import { biggestFirst, cardOf, PriceChangesPage } from "./PriceChangesPage";
import { weekNav, weekOf } from "./PriceWeeks";
import type { PriceMove } from "./types";
import { WORDS } from "./words";

const WEEK3 = { to: PATHS.priceChangesWeek, params: { week: "3" } } as const;
const WEEK4 = { to: PATHS.priceChangesWeek, params: { week: "4" } } as const;
/** Week 4 drawn with no week before it. */
const WEEK4_PAGE = html(<PriceChangesPage account={SIGNED_IN} week={WEEK4_PRICES} />);

describe("Week 4 prices", () => {
  const out = text(<PriceChangesPage account={SIGNED_IN} week={WEEK4_PRICES} prev={WEEK3} />);

  test("shows the head, then when the prices were set, then Rises before Falls", () => {
    expectInOrder(out, ["Price changes", "Changed Wed 13 Jan 7:45am", "‹", "Week 4 prices", "›", "Rises", "Falls"]);
  });

  test("lists each move: team, name and role, was, now, owned", () => {
    const rises = out.slice(out.indexOf("Rises"), out.indexOf("Falls"));
    const falls = out.slice(out.indexOf("Falls"), out.indexOf(RIOT_NOTICE));
    expect(rises).toContain("PlayerWasNowOwnedDK LucidJungle · 5% owned₩8.7m0.3₩9.0m5%T1 FakerMid · 46% owned₩18.3m0.2₩18.5m46%");
    expect(rises.endsWith("KRX HypeBot · 1% owned₩5.4m0.1₩5.5m1%")).toBe(true);
    expect(falls).toContain("PlayerWasNowOwnedHLE GumayusiBot · 26% owned₩15.7m0.2₩15.5m26%");
    expect(falls.endsWith("BRO EdgarCoach · 1% owned₩4.6m0.1₩4.5m1%")).toBe(true);
    // The biggest move leads, then the most owned: Lucid's ₩0.3m, then the ₩0.2m moves from Faker (46%) to BuLLDoG.
    expectInOrder(rises, ["Lucid", "Faker", "Chovy", "Peyz", "Siwoo", "BuLLDoG", "Kingen", "Ssong", "Hype"]);
    expectInOrder(falls, ["Gumayusi", "Doran", "ShowMaker", "Aiming", "DuDu", "Clear", "DanDy", "Edgar"]);
  });

  test("a row draws the shirt on its team's tile, then his team's bar, code and name, never the name bare", () => {
    expect(WEEK4_PAGE.match(/shirt-tile--row/g)).toHaveLength(WEEK4_PRICES.rises.length + WEEK4_PRICES.falls.length);
    expect(WEEK4_PAGE).toMatch(/<a[^>]*href="\/player\/faker"[^>]*><span class="player-name"><i class="team-bar[^>]*><\/i><span[^>]*>T1<\/span> <span[^>]*>Faker<\/span>/);
  });

  test("puts each move on its chip between Was and Now, ▲ or ▼ and how far, said up or down (plate.md, never colour alone)", () => {
    expect(WEEK4_PAGE.match(/<span class="rise price-changes__chip" role="img" aria-label="up /g)).toHaveLength(WEEK4_PRICES.rises.length);
    expect(WEEK4_PAGE.match(/<span class="fall price-changes__chip" role="img" aria-label="down /g)).toHaveLength(WEEK4_PRICES.falls.length);
    expect(WEEK4_PAGE).toMatch(/₩18\.3m<\/td><td[^>]*><span class="rise[^>]*aria-label="up 0\.2">0\.2<\/span><\/td><td[^>]*>₩18\.5m/);
  });

  test("marks your own players' rows as yours: barred and lifted, and said to a screen reader", () => {
    expect(WEEK4_PAGE.match(/<tr class="price-changes__mine">/g)).toHaveLength(2);
    expect(WEEK4_PAGE.match(/aria-label="Your player"/g)).toHaveLength(2);
    expect(WEEK4_PRICES.rises.filter((row) => row.mine).map((row) => row.name)).toEqual(["Faker", "Siwoo"]);
  });

  test("agrees with the Stats picture on every player it lists", () => {
    const shared = [...WEEK4_PRICES.rises, ...WEEK4_PRICES.falls].flatMap((row) => {
      const stats = STATS_PLAYERS.find((player) => player.name === row.name);
      return stats ? [{ row, stats }] : [];
    });
    expect(shared.map(({ row }) => row.name)).toEqual(["Faker", "Chovy", "Peyz", "Siwoo", "BuLLDoG", "Ssong", "Gumayusi", "Aiming", "ShowMaker", "Doran"]);
    for (const { row, stats } of shared) {
      expect([row.nowM, row.ownedPct, Math.sign(row.nowM - row.wasM)]).toEqual([stats.priceM, stats.ownedPct, stats.move]);
    }
  });
});

describe("biggest move first (spec/12)", () => {
  const row = (name: string, wasM: number, nowM: number, ownedPct: number): PriceMove => ({
    id: name.toLowerCase(),
    name,
    team: "T1",
    role: "mid",
    wasM,
    nowM,
    ownedPct,
    mine: false,
  });

  test("rows given shuffled come out biggest move first, the most owned first on a tie", () => {
    const rises = [row("Small", 8.0, 8.5, 60), row("Big", 10.0, 11.0, 5), row("TieLow", 9.0, 9.5, 10), row("TieHigh", 7.0, 7.5, 30)];
    expect(biggestFirst(rises).map((r) => r.name)).toEqual(["Big", "Small", "TieHigh", "TieLow"]);
  });

  test("a fall's size is how far it fell, so the biggest drop leads Falls", () => {
    const falls = [row("Dip", 9.0, 8.5, 50), row("Drop", 12.0, 11.0, 2)];
    expect(biggestFirst(falls).map((r) => r.name)).toEqual(["Drop", "Dip"]);
    const page = text(<PriceChangesPage account={SIGNED_IN} week={{ week: 4, rises: [], falls }} />);
    expectInOrder(page, ["Falls", "Drop", "Dip"]);
  });
});

describe("controls", () => {
  test("a name opens the player's card, or the coach's", () => {
    expect(WEEK4_PAGE).toContain('href="/player/faker"');
    expect(WEEK4_PAGE).toContain('href="/coach/ssong"');
    expect(cardOf(WEEK4_PRICES.falls.at(-1)!)).toEqual({ to: "/coach/$coachId", params: { coachId: "edgar" } });
  });

  test("‹ and › link to a week's address only where there is one; the other is a disabled key", () => {
    const latest = html(<PriceChangesPage account={SIGNED_IN} week={WEEK4_PRICES} prev={WEEK3} />);
    expect(latest).toMatch(/<a[^>]*href="\/price-changes\/3"[^>]*>‹<\/a>/);
    expect(latest).toContain('<button type="button" class="week-arrow key-off" aria-label="Next week" disabled="">');
  });

  test("stepping goes to the week's address and stops at the first and the latest week", () => {
    expect(weekNav(4, PRICE_WEEKS).prev).toEqual(WEEK3);
    expect(weekNav(3, PRICE_WEEKS).next).toEqual(WEEK4);
    expect(weekNav(4, PRICE_WEEKS).next).toBeUndefined();
    expect(weekNav(3, PRICE_WEEKS).prev).toBeUndefined();
  });

  test("a week with no prices between two is stepped over: ‹ from Week 4 goes to Week 2", () => {
    const gapped = new Map([2, 4].map((week) => [week, { week, rises: [], falls: [] }]));
    expect(weekNav(4, gapped).prev).toEqual({ to: PATHS.priceChangesWeek, params: { week: "2" } });
    expect(weekNav(2, gapped).next).toEqual(WEEK4);
  });

  test("How prices move › shows only once it has somewhere to go", () => {
    expect(text(<PriceChangesPage account={SIGNED_IN} week={WEEK4_PRICES} />)).not.toContain("How prices move");
    expect(text(<PriceChangesPage account={SIGNED_IN} week={WEEK4_PRICES} howPricesMove={{ to: "/stats" }} />)).toContain("Changed Wed 13 Jan 7:45amHow prices move ›");
  });
});

describe("each week has its own address (spec/12)", () => {
  test("bare /price-changes is the latest week, /price-changes/3 is Week 3, any other is none", () => {
    expect(weekOf(undefined, PRICE_WEEKS)).toBe(4);
    expect(weekOf("3", PRICE_WEEKS)).toBe(3);
    for (const bad of ["2", "5", "03x", "three", ""]) expect(weekOf(bad, PRICE_WEEKS)).toBeUndefined();
  });

  test("/price-changes/3 opens Week 3, its › going to /price-changes/4", async () => {
    const page = await htmlAt("/price-changes/3");
    expect(plain(page)).toContain("Week 3 prices");
    expect(page).toMatch(/<a[^>]*href="\/price-changes\/4"[^>]*>›<\/a>/);
  });

  test("bare /price-changes opens Week 4; a week with no prices says so", async () => {
    expect(plain(await htmlAt("/price-changes"))).toContain("Week 4 prices");
    expect(await htmlAt("/price-changes/9")).toContain(WORDS.noWeek);
  });
});

describe("before the first move", () => {
  test("both lists read No moves yet", () => {
    const out = text(<PriceChangesPage account={SIGNED_IN} week={WEEK3_PRICES} next={WEEK4} />);
    expect(out).toContain(`Week 3 prices›${WORDS.rises}${WORDS.noMoves}${WORDS.falls}${WORDS.noMoves}`);
    expect(out).not.toContain("Changed ");
  });
});

test("equal moves go by most owned at any price, not by a decimal's rounding (spec/12, Price changes)", () => {
  const rise = (id: string, wasM: number, nowM: number, ownedPct: number) => ({ ...WEEK4_PRICES.rises[0]!, id, wasM, nowM, ownedPct });
  const rises = [rise("owned5", 5, 5.2, 5), rise("owned30", 11, 11.2, 30), rise("owned60", 18, 18.2, 60)];
  expect(biggestFirst(rises).map((row) => row.id)).toEqual(["owned60", "owned30", "owned5"]);
});
