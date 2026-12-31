import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { usePageLocation } from "../../parts";
import { PATHS, TRANSFERS_SEARCH } from "../../paths";
import type { ListFilters } from "../../rift";
import { filtersFromSearch, filtersSearch } from "./list";

const FILTER_KEYS: readonly string[] = Object.values(TRANSFERS_SEARCH);

/**
 * The list's filters as Transfers' address keeps them, so a reload, Back or a pasted link opens them again (spec/12, The
 * pages), and a change, which the address takes in place of the step before, its `sell` and `buy` kept and the page left
 * where it is scrolled to. `opensOn` is how the list opens. Drawn off its route, as a test draws it, the page holds them itself.
 */
export function useFilters(opensOn: ListFilters, teams: readonly string[]): [ListFilters, (filters: ListFilters) => void] {
  const onPage = useRouterState({ select: (s) => s.matches.some((m) => m.fullPath === PATHS.transfers) });
  const search = usePageLocation((at) => at.search);
  const navigate = useNavigate();
  const [held, setHeld] = useState(opensOn);
  if (!onPage) return [held, setHeld];
  const choose = (filters: ListFilters) =>
    void navigate({
      to: PATHS.transfers,
      search: (now: Record<string, unknown>) => ({ ...Object.fromEntries(Object.entries(now).filter(([key]) => !FILTER_KEYS.includes(key))), ...filtersSearch(filters, opensOn) }),
      replace: true,
      resetScroll: false,
    });
  return [filtersFromSearch(search, opensOn, teams), choose];
}
