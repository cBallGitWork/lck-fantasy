// @vitest-environment node
// A league's table past one page: every rank can be reached, by page 1's `⋯`, the pager's keys and Find me (#1211; spec/08, The Leagues page).
import { describe, expect, test, vi } from "vitest";
import type { ReactElement } from "react";
import { html, noop } from "../../testing/render";
import { Stepped } from "../../testing/steps";
import { pageKeys } from "./Pager";
import { PAGE_CUT } from "./server";
import { Standings } from "./Standings";
import type { StandingRow } from "./types";
import { useTablePages, type AskedPage } from "./useTablePages";
import { WORDS } from "./words";

/** Haru's Pub League of 200, hers 14th. */
const SIZE = 200;
const HERS = 14;
const row = (rank: number): StandingRow => ({ rank, move: null, team: `Team ${rank}`, country: "South Korea", managerId: `m${rank}`, week: 0, total: 1_000 - rank, mine: rank === HERS, chase: null });
const ranks = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => row(first + i));
const pages = Math.ceil(SIZE / PAGE_CUT.pageSize);

describe("page 1 of a league of 200, yours 14th", () => {
  const cut = { runs: [ranks(1, 5), ranks(12, 16)], pages };
  const standings = (props: Partial<Parameters<typeof Standings>[0]>) => <Standings table={cut} week={3} deadlinePassed={false} tiered={false} {...props} />;

  test("its `⋯` is a key that opens the page whole", () => {
    const onWhole = vi.fn();
    expect(html(standings({ onWhole }))).toContain(`aria-label="${WORDS.wholePage}"`);
    const gap = (Standings({ table: cut, week: 3, deadlinePassed: false, tiered: false, onWhole }) as ReactElement<{ gap: ReactElement<{ onClick: () => void }> }>).props.gap;
    gap.props.onClick();
    expect(onWhole).toHaveBeenCalledOnce();
  });

  test("with nothing to open, the `⋯` stays plain", () => {
    expect(html(standings({}))).not.toContain(WORDS.wholePage);
  });

  test("whole, as the maker removes, 30th has its Remove key", () => {
    const whole = { runs: [ranks(1, PAGE_CUT.pageSize)], pages };
    const markup = html(standings({ table: whole, removing: { onPick: noop } }));
    expect(markup).toContain('aria-label="Remove Team 30"');
    expect(markup.match(/aria-label="Remove [^"]+"/g)).toHaveLength(PAGE_CUT.pageSize - 1);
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
  /** What the page asks after each step, the table holding `last` pages. */
  const asks = (removing: boolean, steps: ((pages: ReturnType<typeof useTablePages>) => void)[]) => {
    const seen: AskedPage[] = [];
    let pages: ReturnType<typeof useTablePages>;
    const usePage = () => {
      pages = useTablePages("pub", removing);
      return null;
    };
    html(<Stepped draw={usePage} steps={steps.flatMap((step) => [() => step(pages), () => seen.push(pages.asked)])} />);
    return seen;
  };

  test("page 1 opens cut; its `⋯` opens it whole, and a page key turns back to the cut", () => {
    expect(asks(false, [noop, (p) => p.openWhole(), (p) => p.turn(2), (p) => p.turn(1)])).toEqual([
      { page: 1, whole: false },
      { page: 1, whole: true },
      { page: 2, whole: false },
      { page: 1, whole: false },
    ]);
  });

  test("while the maker removes a manager, page 1 comes whole", () => {
    expect(asks(true, [noop])).toEqual([{ page: 1, whole: true }]);
  });

  test("page 2 of a table dropped from 51 to 50 asks for page 1", () => {
    expect(asks(false, [(p) => p.turn(2), (p) => p.fit(2), (p) => p.fit(1)])).toEqual([
      { page: 2, whole: false },
      { page: 2, whole: false },
      { page: 1, whole: false },
    ]);
  });
});
