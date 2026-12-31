// The playoffs pop-up's words, named once. Its title is the stage's own name, from the season's data.
import { DEADLINE, DOT, HEADS, plural, RULES } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { REGION } from "../../../shared/region";

export const WORDS = {
  budget: HEADS.bank,
  teamCap: "Max from one team",
  /** Before the limit as it was, struck out. */
  was: "Was",
  coach: "Coach included",
  /** A limit taken off. */
  noLimit: "No limit",
  freeTransfers: HEADS.freeTransfers,
  unlimited: "Unlimited",
  /** The buff that frees a week's transfers, still to play or gone. */
  ready: "Ready",
  played: "Played",
  deadline: DEADLINE,
  transfers: SCREEN_NAME.transfers,
  rules: RULES,
} as const;

/** `LCK · 6 teams left`; the region alone where the teams aren't known yet. */
export const overTitle = (teams: number | null) => (teams === null ? REGION.name : `${REGION.name}${DOT}${plural(teams, "team")} left`);

/** `+₩10m to spend`: how far the budget rose. */
export const toSpend = (more: string) => `+${more} to spend`;
