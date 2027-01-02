// Help's labels and the words of its tables (spec/12, Help). The guide's pages are in guide/words.ts
// and the rules in rules/words.ts; every number comes from facts.ts or the competition's data, so a tuned
// value changes the text with it.
import type { PlayerRole } from "../../../convex/squads/squad";
import { BUFF_DOES, BUFFS, CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { GOLD_LEAD_SHORT, NONE, ordinal, RULES, SCORING_LINE, signed, tierName } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { RIFT_SLOT_OF, ROLE_NAME } from "../../rift";
import { KNOCKOUT_STAGES, type CoachRow, type PlayerRow, type RoleGroup, type TierFloor } from "./facts";

/** The page's two tabs, by id. */
export const TABS = ["Rules", "Help"] as const;
export type HelpTab = (typeof TABS)[number];

/** The word each tab shows. */
export const TAB_NAMES: Record<HelpTab, string> = { Rules: RULES, Help: "How to play" };
/** The page's name over each tab: the top bar's `Rules`, and the foot's `Help` for the guide. */
export const PAGE_NAME: Record<HelpTab, string> = { Rules: RULES, Help: SCREEN_NAME.help };

/** A piece of an item's text. A table, and what a rule shows under its words (`shown`), are drawn from the game's data; `lead` is the bold name a paragraph opens with. */
export type Block =
  | { p: string; lead?: string }
  | { list: readonly string[]; captainMark?: true; check?: true }
  | { steps: readonly string[] }
  | { ex: string | readonly ExPart[] }
  | { facts: readonly Fact[] }
  | { table: "buffs" | "glossary" }
  | { shown: "coach" | "bench" | "selling" | "divisions" | "playerPoints" | "coachPoints" }
  | { link: "fullScoring" | "priceChanges" };

/** A piece of a worked example: its words, or a price's rise, drawn on the green chip. */
export type ExPart = string | { rise: string };

/** A fact's row: its name, its value, then for a figure its words and what the row carries: the seven slots' icons, or the Captain's C. */
export type Fact = readonly [name: string, value: string, note?: string, mark?: "slots" | "captain"];

/** A guide page or a rule: its id (`/help#prices`), its title and its text. */
export interface Item {
  id: string;
  title: string;
  blocks: readonly Block[];
  /** The Help menu's step number. */
  step?: number;
}

/** The words a multiplier is said in; any other is written `×4`. */
const TIMES: Record<number, string> = { 1.5: "one and a half times", 2: "double", 3: "three times" };
const times = (m: number) => TIMES[m] ?? `×${m}`;
export const CAPTAIN_TIMES = times(CAPTAIN_MULTIPLIER);
/** The Captain's example score, as both the guide and Rules work it. */
export const CAPTAIN_EXAMPLE = 9;
export const DEADLINE_RULE = "The deadline is 15 minutes before the week's first series.";

const listed = (names: readonly string[], last: string) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} ${last} ${names.at(-1)}` : (names[0] ?? ""));
/** `A, B or C`. */
export const orList = (names: readonly string[]) => listed(names, "or");
/** `A, B and C`. */
const andList = (names: readonly string[]) => listed(names, "and");

/** The knockouts as Help names them, from the season's stages: `Road to MSI and the playoffs`; the playoffs where its stages aren't out. */
export const KNOCKOUTS = KNOCKOUT_STAGES.length > 0 ? andList(KNOCKOUT_STAGES.map((stage) => (stage === "Playoffs" ? "the playoffs" : stage))) : "the playoffs";
/** The same, leading a line: `The playoffs`. */
export const KNOCKOUTS_HEAD = KNOCKOUTS.charAt(0).toUpperCase() + KNOCKOUTS.slice(1);

type Buff = (typeof BUFFS)[number];

/** Where each buff Help lists is played, and whether it can be cancelled, as Rules and the guide both say it (spec/06). */
export const BUFF_PLAY: Record<Buff, string> = {
  "Double Captain": "Play Double Captain on Pick Team. It counts once you save, and you can cancel it until the deadline.",
  Remake: "Play Remake on Transfers. Once you confirm it, it can't be cancelled.",
  Limitless: "Play Limitless on Transfers. Once you confirm it, it can't be cancelled.",
};

export const MENU_TITLE = "Help menu";

/** A guide page's title over the page and in Back and Next: a step leads with its number, `Step 4: Understand how points are scored`. */
export const pageTitle = (item: Item) => (item.step === undefined ? item.title : `Step ${item.step}: ${item.title}`);
export const LINKS = { fullScoring: "Full scoring table", priceChanges: "Price changes" } as const;

const rolesOr = (roles: readonly PlayerRole[]) => orList(roles.map((r) => ROLE_NAME[RIFT_SLOT_OF[r]]));

/** `Every 3; every 2 for a Top or Support`: a value most roles share is said for everyone else. */
function perRole(groups: readonly RoleGroup[]): string {
  const roleCount = groups.reduce((n, g) => n + g.roles.length, 0);
  const [most, ...rest] = groups;
  if (!most) return "";
  const head = rest.length === 0 || most.roles.length * 2 > roleCount ? `Every ${most.per}` : `Every ${most.per} for a ${rolesOr(most.roles)}`;
  return [head, ...rest.map((g) => `every ${g.per} for a ${rolesOr(g.roles)}`)].join("; ");
}

const MULTIKILL: Record<number, string> = {
  2: "Two kills close together",
  3: "Three kills close together",
  4: "Four kills close together",
  5: "Five kills close together. It replaces the quadra",
};

/** A multikill's name by its size; any other is written `5 kills`. */
const MULTIKILL_NAME: Record<number, string> = { 2: "Doubles", 3: "Triples", 4: "Quadras", 5: "Pentas" };

/** The name that leads a line of the players' table, one name on every page (plate.md, rule 15). */
export function playerStat(row: PlayerRow): string {
  switch (row.line) {
    case "kills":
      return "Kills";
    case "deaths":
      return "Deaths";
    case "assists":
      return "Assists";
    case "goldLeadAt":
      return `${SCORING_LINE.goldLead} (${GOLD_LEAD_SHORT})`;
    case "multikill":
      return MULTIKILL_NAME[row.size] ?? `${row.size} kills`;
    case "soloKill":
      return SCORING_LINE.soloKills;
    case "firstBlood":
      return SCORING_LINE.firstBlood;
    case "deathless":
      return SCORING_LINE.deathless;
    case "steal":
      return SCORING_LINE.steals;
  }
}

/** The name that leads a line of the coach's table; the series' win and loss are their names alone. */
export const COACH_STAT: Record<CoachRow["line"], string> = {
  firstTower: SCORING_LINE.firstTower,
  mostDrakes: SCORING_LINE.drakes,
  mostBarons: SCORING_LINE.barons,
  mostElders: SCORING_LINE.elders,
  quickWin: "Quick win",
  seriesWin: "Wins the series",
  seriesLoss: "Loses the series",
};

/** A line of the players' table in words, after its name. */
export function playerLine(row: PlayerRow): string {
  switch (row.line) {
    case "kills":
      return perRole(row.groups);
    case "deaths":
      return perRole(row.groups);
    case "assists":
      return `Every ${row.per}`;
    case "goldLeadAt":
      return `More gold than his opposite number at ${row.atMinutes} minutes`;
    case "multikill":
      return MULTIKILL[row.size] ?? `A multikill of ${row.size}`;
    case "soloKill":
      return "Each kill with no help";
    case "firstBlood":
      return "The game's first kill";
    case "deathless":
      return "Not dying all game";
    case "steal":
      return "Each big monster stolen: a Void Grub, drake, Herald or Baron";
  }
}

const COACH_LINE: Record<Exclude<CoachRow["line"], "quickWin">, string> = {
  firstTower: "Takes the first tower",
  mostDrakes: "Kills more dragons",
  mostBarons: "Kills more barons",
  mostElders: "Kills more elder dragons",
  seriesWin: "",
  seriesLoss: "",
};

/** A line of the coach's table in words, after its name; the quick win's minutes are the table's. */
export const coachLine = (line: CoachRow["line"], quickWinMinutes: number) => (line === "quickWin" ? `Wins in under ${quickWinMinutes} minutes` : COACH_LINE[line]);

/** The most a line can give in a game, or take: `Up to +3`, `Down to −3`. */
export const mostIn = (cap: number) => `${cap < 0 ? "Down" : "Up"} to ${signed(cap)}`;
export const BUFF_HEADS = { buff: "Buff", does: "What it does", like: "Like" };
export const TIER_HEAD = "Top % of everyone";

/** A floor's places: `1st`, `2nd and 3rd`, `4th to 8th`. */
const placesOf = ({ from, to }: TierFloor) => (from === to ? ordinal(from) : `${ordinal(from)} ${to === from + 1 ? "and" : "to"} ${ordinal(to)}`);

/** The places the top tiers hold however few play, from the cut-offs (spec/08): `However few play, 1st is
 *  Challenger, 2nd and 3rd are at least Grandmaster and 4th and 5th are at least Master.` None with no floor. */
export function tierFloorLine(floors: readonly TierFloor[]): string | null {
  if (floors.length === 0) return null;
  const clauses = floors.map((floor) => `${placesOf(floor)} ${floor.from === floor.to ? "is" : "are"} ${floor.top ? "" : "at least "}${tierName(floor)}`);
  return `However few play, ${andList(clauses)}.`;
}

/** What each buff is like elsewhere (spec/06). */
export const BUFF_LIKE: Record<Buff, string> = {
  "Double Captain": NONE,
  Remake: "FPL's Wildcard",
  Limitless: "FPL's Free Hit",
};

/** Each buff's one line, as its Pick Team card says it. */
export const buffDoes = (buff: Buff) => BUFF_DOES[buff];

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** A small count in a sentence: `seven starters`. */
export const inWords = (n: number) => NUMBERS[n] ?? String(n);
