// @vitest-environment node
// Each player's effective ownership, and who to root for before and during the series (spec/12,
// Series page; Craig, 9 Dec 2026).
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { html, plain } from "../../testing/render";
import { MINUS } from "../../parts";
import { Ownership, rootFor } from "./Board";
import { SERIES_VIEWS } from "./fixtures";
import { SeriesNext } from "./SeriesPage";
import { StatsBoard } from "./StatsBoard";
import type { Person } from "./types";
import { WORDS } from "./words";

const account = SAMPLE_MANAGER.teamName;

/** A person at an effective ownership, with your stake in him. */
const at = (eoPct: number, stake?: number): Person => ({ id: "x", name: "X", hangul: "X", eoPct, stake });

/** The name cell's ownership line for `name`, as text. */
const ownershipOf = (out: string, name: string) => {
  const cell = out.split('class="series__name"').find((piece) => piece.includes(`<b>${name}</b>`)) ?? "";
  return plain(/<small class="series__eo[^"]*">.*?<\/small>/.exec(cell)?.[0] ?? "");
};

describe("who to root for", () => {
  test("your stake minus his effective ownership: Chovy started at 40% is +0.6, Faker you don't have at 40% is −0.4", () => {
    expect(rootFor(1, 40)).toBe(0.6);
    expect(rootFor(0, 40)).toBe(-0.4);
  });

  test("a Captain counts 1.5 and both Captains under Double Captain 2", () => {
    expect(rootFor(1.5, 46)).toBe(1.04);
    expect(rootFor(2, 50)).toBe(1.5);
  });

  test("a signed figure, green for and red against, explained by its hover", () => {
    const forHim = html(<Ownership person={at(40, 1)} root />);
    expect(plain(forHim)).toBe("EO 40%+0.6");
    expect(forHim).toContain("series__root--for");
    expect(forHim).toContain(WORDS.rootForHint);
    const against = html(<Ownership person={at(40, 0)} root />);
    expect(plain(against)).toBe(`EO 40%${MINUS}0.4`);
    expect(against).toContain("series__root--against");
  });

  test("with no team, or once the series is final, his effective ownership alone", () => {
    expect(plain(html(<Ownership person={at(40)} root />))).toBe("EO 40%");
    expect(plain(html(<Ownership person={at(40, 1)} root={false} />))).toBe("EO 40%");
  });
});

describe("on the Series page", () => {
  test("before it starts, each player shows his EO and who to root for", () => {
    const out = html(<SeriesNext series={SERIES_VIEWS.next.series} account={account} />);
    // Zeus is one of your starters, at 31%; Kanavi isn't yours, at 11%.
    expect(ownershipOf(out, "Zeus")).toBe("EO 31%+0.69");
    expect(ownershipOf(out, "Kanavi")).toBe(`EO 11%${MINUS}0.11`);
  });

  test("live, Player stats shows it too: Faker, your Captain at 46%, is +1.04", () => {
    const out = html(<StatsBoard series={SERIES_VIEWS.live.series} live />);
    expect(ownershipOf(out, "Faker")).toBe("EO 46%+1.04");
    expect(ownershipOf(out, "Doran")).toBe(`EO 18%${MINUS}0.18`);
  });

  test("once final, EO alone", () => {
    const out = html(<StatsBoard series={SERIES_VIEWS.final.series} live={false} />);
    expect(ownershipOf(out, "Faker")).toBe("EO 46%");
  });
});
