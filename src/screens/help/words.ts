// Help's labels and the words of its tables (spec/12, Help). The guide's pages are in guide/words.ts
// and the rules in rules/words.ts; every number comes from facts.ts or the competition's data, so a tuned
// value changes the text with it.
import type { PlayerRole } from "../../../convex/squads/squad";
import { BUFF_DOES, BUFFS, CAPTAIN_MULTIPLIER, TEAM_CAP } from "../../fixtures/week3";
import { NONE, ordinal, SCORING_LINE, tierName } from "../../parts";
import { RIFT_SLOT_OF, ROLE_NAME } from "../../rift";
import { KNOCKOUT_STAGES, type CoachRow, type PlayerRow, type RoleGroup, type TierFloor } from "./facts";

/** The page's two tabs, by id. */
export const TABS = ["Help", "Rules"] as const;
export type HelpTab = (typeof TABS)[number];

/** The word each tab shows. */
export const TAB_NAMES: Record<HelpTab, string> = {
  Help: "Help",
  Rules: "Rules",
};

/** A piece of an item's text. A table, or notes that read the series rules, are drawn from the game's data. */
export type Block =
  | { p: string }
  | { list: readonly string[]; captainMark?: true; check?: true }
  | { ex: string | readonly ExPart[] }
  | { facts: readonly Fact[] }
  | { table: "players" | "coach" | "buffs" | "tiers" | "deadlines" | "glossary" }
  | { notes: "players" | "coach" }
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
/** The knockouts' cap: one more per team (spec/03, Knockouts). */
export const KNOCKOUT_TEAM_CAP = TEAM_CAP + 1;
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

/** Scoring's notes, which read the series rules. */
export const NOTES = {
  players: (bestGames: number) => [
    `Players score in every game of a series, and their best ${bestGames} games count. In a series of ${bestGames} games every one counts; in a longer one the weaker ones are dropped.`,
    "Nobody gets points just for playing or for their team winning.",
    "Kills and deaths score by the position a player plays in that game, not the one his team lists him in. If a Support plays Top for a game, his kills and deaths score as a Top's.",
    "If a game ends before the gold lead is checked, everyone on the winning team gets the point for it.",
  ],
  coach: (bestGames: number) => [
    `As with players, the coach's best ${bestGames} games count, then the series win or loss is added. A coach can end a series below zero.`,
    "Dragons, barons and elder dragons are big monsters the two teams fight over. If both teams kill the same number, neither gets that point.",
  ],
};

const rolesOr = (roles: readonly PlayerRole[]) => orList(roles.map((r) => ROLE_NAME[RIFT_SLOT_OF[r]]));

/** `Every 3 kills, or every 2 for a Top or Support`: a value most roles share is said for everyone else. */
function perRole(noun: string, groups: readonly RoleGroup[]): string {
  const roleCount = groups.reduce((n, g) => n + g.roles.length, 0);
  const [most, ...rest] = groups;
  if (!most) return "";
  const head = rest.length === 0 || most.roles.length * 2 > roleCount ? `Every ${most.per} ${noun}` : `Every ${most.per} ${noun} for a ${rolesOr(most.roles)}`;
  return [head, ...rest.map((g) => `every ${g.per} for a ${rolesOr(g.roles)}`)].join(", or ");
}

const MULTIKILL: Record<number, string> = {
  2: "A double kill (two kills close together)",
  3: "A triple kill (three kills close together)",
  4: "A quadra kill (four kills close together)",
  5: "A penta kill (five). Only the biggest multikill in a game scores",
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
      return SCORING_LINE.goldLead;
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
  seriesWin: "Wins",
  seriesLoss: "Loses",
};

/** A line of the players' table in words, after its name. */
export function playerLine(row: PlayerRow): string {
  switch (row.line) {
    case "kills":
      return perRole("kills", row.groups);
    case "deaths":
      return perRole("deaths", row.groups);
    case "assists":
      return `Every ${row.per} assists (helping a teammate get a kill)`;
    case "goldLeadAt":
      return `More gold at ${row.atMinutes} minutes than the player in his position on the other team`;
    case "multikill":
      return MULTIKILL[row.size] ?? `A multikill of ${row.size}`;
    case "soloKill":
      return "Each kill with no help from a teammate";
    case "firstBlood":
      return "(the game's first kill)";
    case "deathless":
      return "Not dying all game";
    case "steal":
      return "Each monster stolen from the other team";
  }
}

const COACH_LINE: Record<Exclude<CoachRow["line"], "quickWin">, string> = {
  firstTower: "Takes the first tower",
  mostDrakes: "Kills more dragons than the other team",
  mostBarons: "Kills more barons than the other team",
  mostElders: "Kills more elder dragons than the other team",
  seriesWin: "",
  seriesLoss: "",
};

/** A line of the coach's table in words, after its name; the quick win's minutes are the table's. */
export const coachLine = (line: CoachRow["line"], quickWinMinutes: number) => (line === "quickWin" ? `Wins in under ${quickWinMinutes} minutes` : COACH_LINE[line]);

export const PLAYER_HEADS = { what: "In a game", points: "Points", cap: "Cap per game" };
export const COACH_HEADS = { game: "In a game, the team", series: "In the series, the team", points: "Points" };
export const BUFF_HEADS = { buff: "Buff", does: "What it does", like: "Like" };
export const TIER_HEAD = "Top % of everyone";

/** A floor's places: `1st`, `2nd and 3rd`, `4th to 8th`. */
const placesOf = ({ from, to }: TierFloor) => (from === to ? ordinal(from) : `${ordinal(from)} ${to === from + 1 ? "and" : "to"} ${ordinal(to)}`);

/** The places the top tiers hold however few play, from the cut-offs (spec/08): `Even if few managers play, 1st is
 *  Challenger, 2nd and 3rd are at least Grandmaster and 4th and 5th are at least Master.` None with no floor. */
export function tierFloorLine(floors: readonly TierFloor[]): string | null {
  if (floors.length === 0) return null;
  const clauses = floors.map((floor) => `${placesOf(floor)} ${floor.from === floor.to ? "is" : "are"} ${floor.top ? "" : "at least "}${tierName(floor)}`);
  return `Even if few managers play, ${andList(clauses)}.`;
}

export const DEADLINE_HEADS = { week: "Week", deadline: "Deadline" };

/** What each buff is like elsewhere (spec/06). */
export const BUFF_LIKE: Record<Buff, string> = {
  "Double Captain": NONE,
  Remake: "FPL's Wildcard",
  Limitless: "FPL's Free Hit",
};

/** Each buff's one line, as its Pick Team card says it. */
export const buffDoes = (buff: Buff) => BUFF_DOES[buff];
