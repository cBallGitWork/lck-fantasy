// @vitest-environment node
// A league's table past one page: every rank can be reached, by the pager's keys and Find me (#1211; spec/08, The Leagues page).
import { describe, expect, test } from "vitest";
import { html, noop } from "../../testing/render";
import { Stepped } from "../../testing/steps";
import { pageKeys } from "./Pager";
import { PAGE_SIZE } from "./server";
import { Standings } from "./Standings";
import type { StandingRow } from "./types";
import { useTablePages } from "./useTablePages";

/** Haru's Pub League of 200, hers 14th. */
const SIZE = 200;
const HERS = 14;
const row = (rank: number): StandingRow => ({ rank, move: null, team: `Team ${rank}`, country: "South Korea", managerId: `m${rank}`, week: 0, total: 1_000 - rank, mine: rank === HERS, chase: null });
const ranks = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => row(first + i));
const pages = Math.ceil(SIZE / PAGE_SIZE);

describe("page 1 of a league of 200, yours 14th", () => {
  const standings = (props: Partial<Parameters<typeof Standings>[0]> = {}) => <Standings table={{ rows: ranks(1, PAGE_SIZE), pages }} week={3} deadlinePassed={false} tiered={false} {...props} />;

  test("every rank from 1st to 50th has its row and its link, with nothing between them", () => {
    const markup = html(standings());
    expect(markup.match(/<tr/g)).toHaveLength(PAGE_SIZE + 1);
    expect([...markup.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map(([, name]) => name)).toEqual(ranks(1, PAGE_SIZE).map((r) => r.team));
  });

  test("as the maker removes, 30th has its Remove key", () => {
    const markup = html(standings({ removing: { onPick: noop } }));
    expect(markup).toContain('aria-label="Remove Team 30"');
    expect(markup.match(/aria-label="Remove [^"]+"/g)).toHaveLength(PAGE_SIZE - 1);
  });
});

describe("the pager's keys", () => {
  const numbers = (keys: ReturnType<typeof pageKeys>) => keys.filter((key): key is number => key !== "gap");

  test("page 1 reads 1 2 3 ⋯ last, as the picture draws it", () => {
    expect(pageKeys(1_063, 1)).toEqual([1, 2, 3, "gap", 1_063]);
  });

  test("from page 9 of 20, the pages either side", () => {
    expect(pageKeys(20, 9)).toEqual([1, "gap", 8, 9, 10, "gap", 20]);
  });

  test("on the last page, the two before it", () => {
    expect(pageKeys(20, 20)).toEqual([1, "gap", 18, 19, 20]);
  });

  test("a `⋯` never stands for one page alone", () => {
    expect(pageKeys(5, 1)).toEqual([1, 2, 3, 4, 5]);
    expect(pageKeys(20, 4)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
  });

  test.each([2, 4, 5, 20, 143])("every page of %i can be reached from page 1 by pressing keys", (total) => {
    const reached = new Set([1]);
    const waiting = [1];
    for (let page = waiting.pop(); page !== undefined; page = waiting.pop())
      for (const next of numbers(pageKeys(total, page)))
        if (!reached.has(next)) {
          reached.add(next);
          waiting.push(next);
        }
    expect(reached.size).toBe(total);
  });
});

describe("the page asked of the server", () => {
  /** The page asked after each step. */
  const asks = (steps: ((pages: ReturnType<typeof useTablePages>) => void)[]) => {
    const seen: number[] = [];
    let pages: ReturnType<typeof useTablePages>;
    const usePage = () => {
      pages = useTablePages("pub");
      return null;
    };
    html(<Stepped draw={usePage} steps={steps.flatMap((step) => [() => step(pages), () => seen.push(pages.page)])} />);
    return seen;
  };

  test("a table opens on page 1, turns to the page pressed, and starts again on page 1", () => {
    expect(asks([noop, (p) => p.turn(2), (p) => p.turn(1), (p) => p.turn(3), (p) => p.reset("pub")])).toEqual([1, 2, 1, 3, 1]);
  });

  test("page 2 of a table dropped from 51 to 50 asks for page 1", () => {
    expect(asks([(p) => p.turn(2), (p) => p.fit(2), (p) => p.fit(1)])).toEqual([2, 2, 1]);
  });
});
