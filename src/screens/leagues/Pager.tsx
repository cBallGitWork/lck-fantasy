import { count, cx } from "../../parts";
import { WORDS } from "./words";

/** Pages shown together round the open one, as the picture's `1 2 3 ⋯ 1,063` on page 1. */
const NEAR_PAGES = 3;

/** A key on the pager: a page, or `⋯` for the pages between. */
export type PageKey = number | "gap";

/**
 * The pager's keys on page `page` of `pages` (#1211): page 1, the last, and three together round the open one, a `⋯`
 * between where pages are skipped, so every page is a key's press from the next. On page 1, `1 2 3 ⋯ 1,063` as the
 * picture draws it; on page 9 of 20, `1 ⋯ 8 9 10 ⋯ 20`. A `⋯` would stand for one page alone, so that page is shown.
 */
export function pageKeys(pages: number, page: number): PageKey[] {
  const from = Math.max(1, Math.min(page - 1, pages - NEAR_PAGES + 1));
  const to = Math.min(pages, from + NEAR_PAGES - 1);
  const shown = [...new Set([1, ...Array.from({ length: to - from + 1 }, (_, i) => from + i), pages])];
  return shown.flatMap((n, i): PageKey[] => {
    const before = shown[i - 1];
    if (before === undefined || n - before === 1) return [n];
    return n - before === 2 ? [n - 1, n] : ["gap", n];
  });
}

/** The table's pages and Find me, which turns to the page holding your row and brings the row into view. */
export function Pager({ pages, page, onPage, onFindMe }: { pages: number; page: number; onPage: (page: number) => void; onFindMe: () => void }) {
  return (
    <nav className="leagues__pager" aria-label={WORDS.pages}>
      {pageKeys(pages, page).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} className="leagues__page leagues__page--gap">
            ⋯
          </span>
        ) : (
          <button key={n} type="button" className={cx("leagues__page", n === page && "leagues__page--on")} aria-current={n === page ? "page" : undefined} onClick={() => onPage(n)}>
            {count(n)}
          </button>
        ),
      )}
      <button type="button" className="leagues__page" onClick={onFindMe}>
        {WORDS.findMe}
      </button>
    </nav>
  );
}
