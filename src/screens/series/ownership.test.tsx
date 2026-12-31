// @vitest-environment node
// Each player's effective ownership, and who to root for before and during the series (spec/12,
// Series page; Craig, 9 Dec 2026).
import { describe, expect, test } from "vitest";
import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { cssFile, cssRule } from "../../testing/css";
import { html, plain } from "../../testing/render";
import { MINUS } from "../../parts";
import { Ownership, RootFor, rootFor } from "./Board";
import { SERIES_VIEWS } from "./fixtures";
import { SeriesNext } from "./SeriesPage";
import { StatsBoard } from "./StatsBoard";
import type { Person } from "./types";
import { WORDS } from "./words";

const account = SAMPLE_MANAGER.team;

/** A person at an effective ownership, with your stake in him. */
const at = (eoPct: number, stake?: number): Person => ({ id: "x", name: "X", eoPct, stake });

/** What stands with `name` on the board: his effective ownership, then who to root for, as text. */
const ownershipOf = (out: string, name: string) => {
  const who = out.split('<div class="series__who">').find((piece) => piece.includes(`>${name}</span>`)) ?? "";
  const eo = /<span class="series__eo[\s\S]*?%<\/span>/.exec(who)?.[0] ?? "";
  const root = /<span class="hint series__root[\s\S]*?<\/span><\/span>/.exec(who)?.[0] ?? "";
  return plain(eo + root);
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

  test("a signed figure, green for and red against, each on the flat chip, explained by its hover (plate.md, Rules 22)", () => {
    const forHim = html(<RootFor person={at(40, 1)} />);
    expect(plain(forHim)).toBe("+0.6");
    expect(forHim).toContain("series__root--for");
    expect(forHim).toContain(WORDS.rootForHint);
    const against = html(<RootFor person={at(40, 0)} />);
    expect(plain(against)).toBe(`${MINUS}0.4`);
    expect(against).toContain("series__root--against");
    const board = cssFile(import.meta.dirname, "board.css");
    expect(cssRule(board, ".series__root--for").trim().split(/\s*\n\s*/)).toEqual(["background: var(--chip);", "color: var(--up);"]);
    expect(cssRule(board, ".series__root--against").trim().split(/\s*\n\s*/)).toEqual(["background: var(--chip);", "color: var(--down);"]);
  });

  test("with no team there is nobody to root for, and nothing is drawn", () => {
    expect(html(<RootFor person={at(40)} />)).toBe("");
  });
});

describe("effective ownership (What binds 15)", () => {
  test("stands as the figure alone, named in full for a reader and on its hover: EO is its column's head", () => {
    const out = html(<Ownership person={at(40, 1)} />);
    expect(out).toBe('<span class="series__eo num" title="Effective ownership"><span class="unseen">Effective ownership </span>40%</span>');
  });

  test("a person with no figure yet shows none", () => {
    expect(html(<Ownership person={{ id: "x", name: "X" }} />)).toBe("");
  });
});

describe("on the Series page", () => {
  test("before it starts, each player shows his effective ownership and who to root for", () => {
    const out = html(<SeriesNext series={SERIES_VIEWS.next.series} account={account} />);
    // Zeus is one of your starters, at 31%; Kanavi isn't yours, at 11%.
    expect(ownershipOf(out, "Zeus")).toBe("Effective ownership 31%+0.69");
    expect(ownershipOf(out, "Kanavi")).toBe(`Effective ownership 11%${MINUS}0.11`);
    // A narrow window has no head over it, so each figure has its word (Craig, 31 Dec 2026).
    expect(out.match(/<span class="series__for"><small class="series__sub-word">Root for<\/small> <span class="hint series__root num/g)).toHaveLength(12);
  });

  test("live, Player stats shows it too: Faker, your Captain at 46%, is +1.04", () => {
    const out = html(<StatsBoard series={SERIES_VIEWS.live.series} live />);
    expect(ownershipOf(out, "Faker")).toBe("Effective ownership 46%+1.04");
    expect(ownershipOf(out, "Doran")).toBe(`Effective ownership 18%${MINUS}0.18`);
  });

  test("once final, his effective ownership alone", () => {
    const out = html(<StatsBoard series={SERIES_VIEWS.final.series} live={false} />);
    expect(ownershipOf(out, "Faker")).toBe("Effective ownership 46%");
  });
});
