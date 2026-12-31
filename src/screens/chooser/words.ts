// The home page at bare flol.gg's words, named once (docs/design/approved/home-page/). Every word a visitor reads on it lives here.

import { formatWon, plural } from "../../parts";
import { WORDS as FRONT_DOOR_WORDS } from "../pick-team-signed-out/words";
import { WORDS as LANDING_WORDS } from "../landing/words";
import type { RegionKey } from "../../../shared/region";
import { formatMoney } from "../../../shared/money";

/** Under each region's name, its home in English: no hangul on any screen (spec/13, Hangul; Craig, 23 Dec 2026). */
export const LEAGUE_LINE: Record<RegionKey, string> = { lck: "Korea", lec: "Europe" };

/** The title, a word at a time: on a phone each takes a line. */
export const TITLE = ["Fantasy", "LoL", "Esports"] as const;

export const WORDS = {
  pitch: "The free League of Legends fantasy game.",
  start: "No sign-up to start.",
  /** The title to a visitor back with all nine picked and no team saved. */
  save: "Save your team",
  /** The other league's key, beside a squad started, and where one is started there too. */
  pick: "Pick a squad ›",
  finish: "Finish squad ›",
  /** An invite-only region's key (Craig, 30 Dec 2026), and where it goes. */
  opens: LANDING_WORDS.inviteOnly,
  scheduleAndStats: "Schedule and stats ›",
  yourSquad: "Your squad",
  /** Over the ten teams' shirts, before a week has finished. */
  teams: "Teams",
  picked: "picked",
  pts: "pts",
  /** The three steps. */
  how: "How it works",
  nine: "Pick nine",
  score: "Score points",
  leagues: "Private leagues",
  join: "Create one or join with a code.",
  exampleWeek: LANDING_WORDS.exampleWeek,
  exampleLeague: "An example league",
  dropped: LANDING_WORDS.dropped,
  fullRules: `${LANDING_WORDS.fullRules} ›`,
  /** A region with no week to come: every deadline has passed, or the season isn't stored yet. */
  noWeek: "No series coming up",
} as const;

/** `Pick your LCK squad ›`. */
export const pickYour = (league: string) => `Pick your ${league} squad ›`;

/** `Finish your LCK squad ›`. */
export const finishYour = (league: string) => `Finish your ${league} squad ›`;

/** `3 picks to go`: the title to a visitor back with a squad started. */
export const picksToGo = (left: number) => (left === 0 ? WORDS.save : `${plural(left, "pick")} to go`);

/** `₩19.0m left.`, or `₩0.3m over.`, in the region's money. */
export const moneyLeft = (won: number, currency: string) => `${formatMoney(Math.abs(won), currency)} ${won < 0 ? FRONT_DOOR_WORDS.over : "left"}.`;

/** `6 of 9`. */
export const pickedOf = (picked: number, size: number) => `${picked} of ${size}`;

/** `Week 3 top scorers`. */
export const topScorers = (week: string) => `${week} top scorers`;

/** `All LCK series ›`. */
export const allSeries = (league: string) => `All ${league} series ›`;

/** What a squad is and its budget: `One per role, a flex, a coach and two on the bench. Budget ₩100.0m.` */
export const nineSaid = (budget: number) => `One per role, a flex, a coach and two on the bench. Budget ${formatWon(budget)}.`;

/** What scores: `Best two games of a series count. Captain scores ×1.5.` */
export const scoreSaid = (captainBy: number) => `Best two games of a series count. Captain scores ${times(captainBy)}.`;

/** `×1.5`. */
export const times = (by: number) => `×${by}`;

