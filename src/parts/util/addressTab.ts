import { useNavigate, useSearch } from "@tanstack/react-router";
import { TAB_SEARCH } from "../../paths";

/** The tab `search` names, if it is one of `tabs`; else `opensOn`. A stale or hand-typed tab is the manager's, not an error. */
export function tabFromSearch<T extends string>(search: Record<string, unknown>, tabs: readonly T[], opensOn: T): T {
  return tabs.find((tab) => tab === search[TAB_SEARCH]) ?? opensOn;
}

/**
 * A page's tab as its address keeps it (`?tab=Events`), so a reload, Back or a pasted link opens the same tab (spec/12,
 * The pages; Craig, 10 Dec 2026), and a choice, which the address takes in place of the one before, its other keys kept
 * and the page left where it is scrolled to.
 */
export function useAddressTab<T extends string>(tabs: readonly T[], opensOn: T): [T, (tab: T) => void] {
  const search: Record<string, unknown> = useSearch({ strict: false, shouldThrow: false }) ?? {};
  const navigate = useNavigate();
  const choose = (tab: T) => void navigate({ to: ".", search: (now: Record<string, unknown>) => ({ ...now, [TAB_SEARCH]: tab }), replace: true, resetScroll: false });
  return [tabFromSearch(search, tabs, opensOn), choose];
}
