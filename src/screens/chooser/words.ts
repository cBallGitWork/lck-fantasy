// Bare flol.gg's chooser's words, named once. Every word a visitor reads on it lives here.

import { DOT } from "../../parts";
import type { RegionKey } from "../../../shared/region";

/** Under each region's name, its home in English: no hangul on any screen (spec/13, Hangul; Craig, 23 Dec 2026). */
export const LEAGUE_LINE: Record<RegionKey, string> = { lck: "Korea", lec: "Europe" };

/** Each region's one key (spec/16; Craig, 29 Nov 2026). */
export const PICK: Record<RegionKey, string> = { lck: "Pick an LCK team", lec: "Pick an LEC team" };

/** The week a region is on: `Split 1 · Week 4`. */
export const weekOn = (split: string | null, week: string) => (split === null ? week : `${split}${DOT}${week}`);

export const WORDS = {
  /** Each half's crests, for a screen reader. */
  teams: "Teams",
  thisWeek: "This week",
  allSeries: "All series ›",
  /** A half while its week is read. */
  loading: "Loading the week",
  /** A half with no week to come: every deadline has passed, or the season isn't stored yet. */
  noWeek: "No series coming up",
} as const;
