import { useRouterState, type AnyRouter } from "@tanstack/react-router";

/** An address without its last slash. */
const bare = (path: string) => path.replace(/\/$/, "");

/**
 * The address of the page drawn. The router's own `location` is already the next page's while this one is held for it
 * (src/app/hold.ts), so a page that reads its search or hash there would change as it is left. A change on the page itself shows at once.
 */
export const usePageLocation = <T>(select: (location: { search: Record<string, unknown>; hash: string }) => T): T =>
  useRouterState<AnyRouter, unknown>({
    select: ({ location, resolvedLocation, matches }) => {
      const here = bare(location.pathname) === bare(matches.at(-1)?.pathname ?? location.pathname);
      return select(here ? location : (resolvedLocation ?? location));
    },
  }) as T;
