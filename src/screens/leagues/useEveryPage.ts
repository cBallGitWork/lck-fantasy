import { useQueries, type PaginatedQueryArgs, type PaginatedQueryItem, type PaginatedQueryReference } from "convex/react";
import { getFunctionName, type PaginationResult } from "convex/server";
import { useMemo, useState } from "react";
import { OFF_TABLE_PAGE } from "../../../convex/leagues/tables";

/** Each page's cursor, the first's null, of the list `of` names. */
interface Asked {
  of: string;
  cursors: readonly (string | null)[];
}

const FIRST: Asked["cursors"] = [null];

/**
 * A paged list read to its end, a page at a time, so no call asks for more reads than Convex allows (#1169); undefined
 * till every page is in, and while skipped. Convex's own `usePaginatedQuery` marks its reads anew each time a page is
 * drawn from nothing, so a page held till its answers come (src/app/hold.ts) never had them, and was held to the limit.
 */
export function useEveryPage<Query extends PaginatedQueryReference>(query: Query, args: PaginatedQueryArgs<Query> | "skip"): PaginatedQueryItem<Query>[] | undefined {
  const of = `${getFunctionName(query)} ${JSON.stringify(args)}`;
  const [asked, ask] = useState<Asked>({ of, cursors: FIRST });
  const cursors = asked.of === of ? asked.cursors : FIRST;
  const queries = useMemo(
    () => (args === "skip" ? {} : Object.fromEntries(cursors.map((cursor, page) => [page, { query, args: { ...args, paginationOpts: { numItems: OFF_TABLE_PAGE, cursor } } }]))),
    // `of` is `query` and `args`, which a draw makes anew.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [of, cursors],
  );
  const reads: Record<string, PaginationResult<PaginatedQueryItem<Query>> | Error | undefined> = useQueries(queries);
  if (args === "skip") return undefined;

  const items: PaginatedQueryItem<Query>[] = [];
  for (let page = 0; page < cursors.length; page++) {
    const read = reads[page];
    if (read === undefined) return undefined;
    if (read instanceof Error) throw read;
    items.push(...read.page);
    if (read.isDone) return items;
    // The next page starts where this one ends, which moves as managers join.
    if (cursors[page + 1] !== read.continueCursor) {
      ask({ of, cursors: [...cursors.slice(0, page + 1), read.continueCursor] });
      return undefined;
    }
  }
  return undefined;
}
