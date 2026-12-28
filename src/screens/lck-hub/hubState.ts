import { HUB_SEARCH } from "../../paths";
import type { HubTab, LckHubData } from "./types";
import { HUB_TABS } from "./words";

/** What the manager has chosen on the page: a tab, a stage, the week on Fixtures and Results, a team. */
export interface HubState {
  tab: HubTab;
  stage: number;
  fixturesWeek: number;
  resultsWeek: number;
  team: string;
}

export type WeekTab = "Fixtures" | "Results";

export type HubAction =
  | { type: "tab"; tab: HubTab }
  | { type: "stage"; stage: number }
  | { type: "week"; tab: WeekTab; step: -1 | 1 }
  | { type: "team"; team: string };

/** Each stage opens on its own weeks, Fixtures on this week (the first of its `weeksOf`). `stage` comes from the page's own stage list, so `s` is always there; the fallback only keeps the types honest. */
function atStage(data: LckHubData, stage: number) {
  const s = data.stages[stage];
  return { stage, fixturesWeek: 0, resultsWeek: s?.openResults ?? 0 };
}

/** The page as it opens: the given tab, the stage being played, the first team. */
export function startHub(data: LckHubData, tab: HubTab = "Fixtures"): HubState {
  const team = data.teams[0]?.team;
  if (!team) throw new Error("The LCK hub needs at least one team");
  return { tab, team, ...atStage(data, data.openStage) };
}

/** The hub's view as its address's search (`HUB_SEARCH`), kept as the manager moves, so Back from a card it opened comes back to it.
 *  Fixtures and Results keep the week's own number, not its place in the list, so a link to Week 4 stays Week 4 as the weeks turn.
 *  A place past the list's end, which the page's own steps never reach, writes an empty week, unlogged: `hubFromSearch` opens that tab's default week for it. */
export function hubSearch(data: LckHubData, state: HubState): Record<string, string | number> {
  const weekNumber = (tab: WeekTab, at: number) => weeksOf(data, state, tab)[at]?.week ?? "";
  const shown = { ...state, fixturesWeek: weekNumber("Fixtures", state.fixturesWeek), resultsWeek: weekNumber("Results", state.resultsWeek) };
  return Object.fromEntries(Object.entries(HUB_SEARCH).map(([key, name]) => [name, shown[key as keyof HubState]]));
}

/**
 * The hub as an address's search left it: each value the page's own, else as the page opens (`startHub`, on `tab`).
 * An address with a tab, stage, week or team the page doesn't have opens that part's default view, unlogged:
 * a stale or hand-typed address is the manager's, not an error. A week is its number, so a Fixtures week now past opens this week.
 */
export function hubFromSearch(data: LckHubData, search: Record<string, unknown>, tab?: HubTab): HubState {
  const read = (key: keyof typeof HUB_SEARCH) => search[HUB_SEARCH[key]];
  const at = (value: unknown, length: number) => {
    const n = typeof value === "string" ? Number(value) : value;
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n < length ? n : undefined;
  };
  const kept = HUB_TABS.find((t) => t === read("tab"));
  let state = startHub(data, kept ?? tab);
  const stage = at(read("stage"), data.stages.length);
  if (stage !== undefined) state = { ...state, ...atStage(data, stage) };
  const team = data.teams.find((t) => t.team === read("team"))?.team;
  if (team) state = { ...state, team };
  const placeOf = (tab: WeekTab, value: unknown) => {
    const place = weeksOf(data, state, tab).findIndex(({ week }) => String(week) === String(value));
    return place === -1 ? undefined : place;
  };
  const fixturesWeek = placeOf("Fixtures", read("fixturesWeek"));
  const resultsWeek = placeOf("Results", read("resultsWeek"));
  return { ...state, ...(fixturesWeek === undefined ? {} : { fixturesWeek }), ...(resultsWeek === undefined ? {} : { resultsWeek }) };
}

/** The weeks a tab steps through, in the chosen stage (always one of the page's own, as in `atStage`): Fixtures from this week on, Results all. */
export function weeksOf(data: LckHubData, state: HubState, tab: WeekTab) {
  const stage = data.stages[state.stage];
  return (tab === "Fixtures" ? stage?.fixtures.slice(stage.thisWeek) : stage?.results) ?? [];
}

export function nextHub(data: LckHubData, state: HubState, action: HubAction): HubState {
  switch (action.type) {
    case "tab":
      return { ...state, tab: action.tab };
    case "stage":
      return { ...state, ...atStage(data, action.stage) };
    case "team":
      return { ...state, team: action.team };
    case "week": {
      const key = action.tab === "Fixtures" ? "fixturesWeek" : "resultsWeek";
      const last = weeksOf(data, state, action.tab).length - 1;
      return { ...state, [key]: Math.max(0, Math.min(last, state[key] + action.step)) };
    }
  }
}
