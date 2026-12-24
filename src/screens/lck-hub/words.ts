// The region hub's words, named once. Every word a player reads on this screen lives here; its
// name is the region's (#374), and a stage not yet started says when it starts (spec/12, LCK hub).

import { REGION } from "../../../shared/region";

export const WORDS = {
  /** The hub's name, as its tabs and a link to it say: `LCK hub`. */
  hub: `${REGION.name} hub`,
  /** The deadline's word, over its day and time in the head. */
  deadline: "Deadline",
  /** The head over each side's records in Fixtures: series won and lost. */
  record: "W–L",
  /** The stage toggle's name, for a reader. */
  stage: "Stage",
  news: "News",
  /** A headline's picture until the news feed brings its own (#116). */
  photo: "Photo",
  /** The team picker's name, for a reader. */
  team: "Team",
  /** Fixtures once a stage's last series is over, and Results before its first is. */
  noFixtures: "No fixtures left",
  noResults: "No results yet",
  /** The page with no season to show. */
  noSeries: "No series yet",
} as const;

/** A split's name in hangul: `스플릿 1`. */
export const hangulSplit = (split: number) => `스플릿 ${split}`;

/** The tabs, by the id the page's address keeps (`HUB_SEARCH`). */
export const HUB_TABS = ["Fixtures", "Results", "Standings", "Teams"] as const;

/** The word each tab shows. */
export const TAB_NAMES: Record<(typeof HUB_TABS)[number], string> = {
  Fixtures: "Fixtures",
  Results: "Results",
  Standings: "Standings",
  Teams: "Teams",
};

/** Standings' column heads, by column. */
export const STANDINGS_HEADS = {
  team: "Team",
  won: "W",
  lost: "L",
  gamesWon: "Games W",
  gamesLost: "Games L",
  diff: "+/−",
  pct: "Win %",
  last5: "Last 5",
} as const;

/** A week's series length, written out and said once in the week's line: `Best of 3` (spec/12). */
export const bestOfLine = (games: number) => `Best of ${games}`;

/** A stage not yet started, with its first day from the competition's data: `Starts 10 Mar`. */
export const starts = (day: string) => `Starts ${day}`;

/** `More on Sheep Esports`: the news's last link, out to its source. */
export const moreOn = (source: string) => `More on ${source}`;
