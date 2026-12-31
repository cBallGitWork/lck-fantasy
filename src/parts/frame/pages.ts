import { useRouterState } from "@tanstack/react-router";
import { PATHS, RULES_HASH, screenAt, type ScreenKey } from "../../paths";
import type { TopBarItem } from "./TopBar";

/** Each page's folder (`src/screens/<screen>`) and its top bar item, for a page drawn before its own script or answers are here. */
export const PAGES: Record<ScreenKey, { screen: string; active?: TopBarItem }> = {
  home: { screen: "home", active: "home" },
  pickTeam: { screen: "pick-team", active: "pickTeam" },
  createTeam: { screen: "pick-team-signed-out" },
  invite: { screen: "pick-team-signed-out" },
  transfers: { screen: "transfers", active: "transfers" },
  points: { screen: "points", active: "points" },
  pointsWeek: { screen: "points", active: "points" },
  leagues: { screen: "leagues", active: "leagues" },
  league: { screen: "leagues", active: "leagues" },
  leagueJoin: { screen: "leagues", active: "leagues" },
  stats: { screen: "stats", active: "stats" },
  live: { screen: "live", active: "live" },
  series: { screen: "series", active: "hub" },
  compare: { screen: "compare" },
  priceChanges: { screen: "price-changes", active: "stats" },
  priceChangesWeek: { screen: "price-changes", active: "stats" },
  settings: { screen: "settings" },
  hub: { screen: "lck-hub", active: "hub" },
  playerCard: { screen: "player-card" },
  coachCard: { screen: "coach-card" },
  profile: { screen: "profile" },
  following: { screen: "following" },
  privacy: { screen: "legal" },
  terms: { screen: "legal" },
  help: { screen: "help" },
  admin: { screen: "admin", active: "admin" },
};

/** The page the tab's title names: the route drawn, or before there is one the address opened. None at an address that is no page's. */
export function useScreenHere(): ScreenKey | undefined {
  return useRouterState({
    select: ({ matches, location }) => {
      const routeId = matches.at(-1)?.routeId;
      return routeId === undefined ? screenAt(location.pathname) : (Object.keys(PATHS) as ScreenKey[]).find((key) => PATHS[key] === routeId);
    },
  });
}

/** The top bar item a link just followed leads to, while its page is on the way; none for a page the bar doesn't hold. */
export function useItemOnTheWay(): TopBarItem | undefined {
  return useRouterState({
    select: ({ status, location }) => {
      const page = status === "pending" ? screenAt(location.pathname) : undefined;
      return page === "help" && location.hash === RULES_HASH ? "rules" : page && PAGES[page].active;
    },
  });
}
