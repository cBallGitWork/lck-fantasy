// The shared parts' words, named once. Every word a player reads in a part lives here; a figure's
// format (`2–1`, `Bo3`, `G2`) stays in text/figures.ts.

import { pointsOf } from "./text/figures";
import type { Tier, TierName } from "../../convex/leagues/tiers";
import { KOREAN, REGION, SEASON_DATA } from "../../shared/region";
import {
  weekLine as sharedWeekLine,
  weekName as sharedWeekName,
  weekNo as sharedWeekNo,
  weekOfSeason as sharedWeekOfSeason,
  type SeasonSplits,
} from "../../shared/weekNames";
import { PRODUCT } from "../paths";

export const WORDS = {
  /** The page frame's first link, unseen until focused. */
  skip: "Skip to content",
  /** The top bar's region switcher, for a screen reader, and a region's time left. */
  region: "Region",
  toDeadline: "to the deadline",
  /** A phone's top bar: the key that opens the pages its one row doesn't hold. */
  morePages: "More",
  /** The account menu's link to the manager's own page (Craig, 31 Dec 2026). */
  myProfile: "My profile",
  /** The top bar's link to Help's Rules tab. */
  rules: "Rules",
  /** The deadline's word, before its time. */
  deadline: "Deadline",
  /** A loading state's name for a screen reader. */
  loading: "Loading",
  /** An error state's way to try again. */
  tryAgain: "Try again ›",
  /** A buff card's keys: Play, and Cancel while it is on this week. */
  play: "Play",
  cancel: "Cancel",
  /** A table's ›'s column, for a screen reader. */
  open: "Open",
  /** The week arrows, for a screen reader. */
  weekBefore: "Previous week",
  weekAfter: "Next week",
  /** The dot after your player's name, for a screen reader. */
  yourPlayer: "Your player",
  /** The cake by a name in his birthday's gameweek, for a screen reader (spec/13, Birthday week). */
  birthday: "Birthday week",
  /** The foot links, for a screen reader. */
  foot: "Foot",
  /** Under the top bar while the connection is down; Save and Confirm are off (spec/12, Craig's words, 9 Dec 2026). */
  offline: "Offline, reconnecting",
} as const;

/** The dot between two things on one line: `T1 · Top`. */
export const DOT = " · ";

/** `Flex · Top`: the Flex's slot, with the role he plays. */
export const flexAs = (flex: string, role: string) => `${flex}${DOT}${role}`;

/** `1 · Mid`: a bench player's order and his role. */
export const benchPlays = (order: number, role: string) => `${order}${DOT}${role}`;

/** Between two sides: `T1 v GEN`. */
export const VERSUS = "v";

/** Who a team plays, in order: `v GEN, HLE`. */
export const against = (opponents: readonly string[]) => `${VERSUS} ${opponents.join(", ")}`;

/** `Max 2 from T1`: why a pick past the team cap is refused, on the front door and Transfers, and why the front door's Save team is off over it. */
export const teamFull = (cap: number, team: string) => `Max ${cap} from ${team}`;

/** Two sides face to face: `Faker v Chovy`. */
export const faceOff = (a: string, b: string) => `${a} ${VERSUS} ${b}`;

/** A card's birthday band (spec/13, Birthday week): `Faker's birthday week`. */
export const birthdayBanner = (name: string) => `${name}'s birthday week`;

export type { SeasonSplits };

/** A gameweek's number as a player reads it (`shared/weekNames.ts`), in the site's season unless another is given. */
export const weekNo = (week: number, season: Pick<SeasonSplits, "gameweeks"> = SEASON_DATA): number => sharedWeekNo(week, season);

/** A week's name, from its number in the season: `Week 3`. */
export const weekName = (week: number, season: Pick<SeasonSplits, "gameweeks"> = SEASON_DATA) => sharedWeekName(week, season);

/** A week's name where weeks of more than one split can stand together: `Split 2 Week 1` (`shared/weekNames.ts`). */
export const weekOfSeason = (week: number, season: SeasonSplits = SEASON_DATA): string => sharedWeekOfSeason(week, season);

/** A week's series' title, on Home: `Week 3 series`. */
export const weekSeries = (week: number) => `${weekName(week)} series`;

/** `Week 4 lineup`: the lineup's title. */
export const lineupTitle = (week: number) => `${weekName(week)} lineup`;

/** Effective ownership, short: the head over it on Series. */
export const EO = "EO";
/** `EO 40%`: a player's effective ownership for the week, on his card (Craig, 9 Dec 2026). */
export const eoOf = (pct: string) => `${EO} ${pct}`;

/** A week with its competition: `LCK Week 3`. */
export const weekLine = (competition: string, week: number, season: Pick<SeasonSplits, "gameweeks"> = SEASON_DATA) => sharedWeekLine(competition, week, season);

/** A week's name on a page about week `now`: the split is named only where it is another one, so the last week of Split 1 reads `Split 1 Week 11` beside Split 2's `Week 1`. */
export function weekBeside(week: number, now: number, season: SeasonSplits = SEASON_DATA): string {
  const splitOf = (one: number) => season.gameweeks.find(({ number }) => number === one)?.split;
  return splitOf(week) === splitOf(now) ? weekName(week, season) : weekOfSeason(week, season);
}

/** `Split 1` over `Week 3`: a week's name on two lines, or its one. */
export const weekLines = (label: string) => label.split(/ (?=Week \d)/);

/** The column heads, panel titles and labels more than one screen shows. */
export const HEADS = {
  pts: "Pts",
  owned: "Owned",
  total: "Total",
  season: "Season",
  average: "Average",
  highest: "Highest",
  /** Before a team's first deadline, on Points and Live. */
  noPoints: "No points yet",
  player: "Player",
  role: "Role",
  series: "Series",
  price: "Price",
  next: "Next",
  bench: "Bench",
  week: "Week",
  games: "Games",
  perGame: "Per game",
  pastSeasons: "Past seasons",
  view: "View",
  weeksSeries: "This week's series",
  allLeagues: "All leagues",
  freeTransfers: "Free transfers",
  bank: "Budget",
} as const;

/** The words the player card and the coach card both show. */
export const CARD_WORDS = {
  compare: "Compare",
  transferOut: "Sell",
  /** On someone not in your nine, on a card opened from any page but Pick Team and Points. */
  transferIn: "Buy",
  fixtures: "Fixtures",
  /** The full card's act row, for a reader: what you can do from the page that opened it. */
  acts: "Actions",
  /** The full card's rail: the gameweek's transfers, `In 1,204`, `Out 310`. */
  transfers: "Transfers this week",
  transfersIn: "In",
  transfersOut: "Out",
  result: "Result",
  kda: "K D A",
  /** Beside Past seasons. */
  scoredBy: `${REGION.name}, scored by Flol`,
  /** The heads over a card's last series and its next, on the short card and the full one. */
  last3: "Last 3 series",
  next3: "Next 3 series",
  /** After his points in a series: `10 pts`. */
  pts: "pts",
  /** Said once over a card's ranks: `Among 10 mids`. */
  among: (group: string) => `Among ${group}`,
} as const;

/** What a full card's tab shows with nothing in it yet, so the panel is never blank. */
export const CARD_EMPTY_TAB = { "This week": "No series yet", Fixtures: "No fixtures left", History: "No history yet" } as const;

/** The general leagues' names (spec/08): the one every manager is in, and a favourite team's (`T1 supporters`). */
export const LEAGUE_NAME = { overall: "Overall", supporters: (team: string) => `${team} supporters` } as const;

/** Gold lead at 15 in short, where a game's lines run on beside each other (Craig, 2 Jan 2027). */
export const GOLD_LEAD_SHORT = "GD15";

/** The scoring lines' names (spec/05) that more than one page shows. */
export const SCORING_LINE = {
  kills: "Kills",
  assists: "Assists",
  deaths: "Deaths",
  firstBlood: "First blood",
  soloKills: "Solo kills",
  steals: "Steals",
  goldLead: "Gold lead at 15",
  deathless: "Deathless",
  firstTower: "First tower",
  drakes: "Most drakes",
  barons: "Most barons",
  elders: "Most elders",
} as const;

/** Each scoring line in the Season's lines, by its key in the server's counts (spec/05), in the picture's order. */
export const PLAYER_LINES: Record<string, string> = {
  kills: SCORING_LINE.kills,
  assists: SCORING_LINE.assists,
  deaths: SCORING_LINE.deaths,
  gd15: SCORING_LINE.goldLead,
  soloKills: SCORING_LINE.soloKills,
  firstBlood: SCORING_LINE.firstBlood,
  deathless: SCORING_LINE.deathless,
  quadra: "Quadra+",
  steals: SCORING_LINE.steals,
};

/** Each game line in the Season's lines, by its key in the server's counts (spec/05); the series lines follow. */
export const COACH_LINES: Record<string, string> = {
  firstTower: SCORING_LINE.firstTower,
  drakes: SCORING_LINE.drakes,
  barons: SCORING_LINE.barons,
  elders: SCORING_LINE.elders,
  quickWins: "Quick win",
};

/** A coach's lines counted by series, after his game lines. */
export const COACH_SERIES_LINES = { seriesWon: "Series win", seriesLost: "Series loss" } as const;

/** Riot's Legal Jibber Jabber notice, word for word as its policy requires (spec/13, Shirts and crests). */
export const RIOT_NOTICE = `${PRODUCT} was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.`;

/** In place of a page that broke or whose script didn't load. */
export const PAGE_FAILED = { title: "Page didn't load", line: "If it keeps happening, pick another page." } as const;

/** The link a visitor with an account takes (spec/09, Signing in again). */
export const LOG_IN = "Log in ›";

/** The one news flag an admin sets, against one of a player's series (spec/12, News; Craig, 28 Dec 2026). */
export const NOT_STARTING = "Not starting";

/** What the live region says when a save goes through. */
export const SAVED_NEWS = "Saved";

/** The sheet that asks before a page with changes not saved is left, as FPL (spec/12, Pick Team and Transfers; Settings). */
export const LEAVE_WORDS = { title: "Leave without saving?", stay: "Stay", leave: "Leave" } as const;

/** A pop-up's or a panel's ✕, for a screen reader. */
export const CLOSE = "Close";

/** A key that copies a link; for a moment once the clipboard holds it; beside one whose clipboard refused. */
export const COPY = { link: "Copy link", copied: "Copied", failed: "Couldn't copy" } as const;

/** A sheet's way out, the same in every sheet. */
export const BACK = "Back";

/** A times column's head. */
export const YOUR_TIME = "Your time";
/** The credit on every player photo (spec/13, Shirts and crests). */
export const PHOTO_CREDIT = "Photo: LCK";

/** The state tags' words. */
export const TAG_WORD = { live: "Live", final: "Final", notFinal: "Not final" } as const;

/** What the number by an opponent is, for a reader (spec/12, Fixture difficulty). */
export const DIFFICULTY = "difficulty";

/** The hovers' lines that are words alone (spec/12, Words); C's and the buffs' are read from the competition. */
export const HINTS = {
  killer: "Top scorer you don't own",
  flex: "Any role",
  tier: "Overall rank as a LoL tier",
  difficulty: "Difficulty: 1 easy, 5 hard",
} as const;

/** C's hover, the multiplier from the competition's data: `Scores ×1.5 this week, rounded down`; a whole one has nothing to round. */
export const captainHint = (multiplier: number) => `Scores ×${multiplier} this week${Number.isInteger(multiplier) ? "" : ", rounded down"}`;

/** A Captain's points before his multiplier, and it: `17 × 1.5`. */
export const captainSum = (own: number, times: number) => `${pointsOf(own)} × ${times}`;

/** A move's way in words, as a screen reader says it: `up`, `down`. */
export const moveWay = (up: boolean) => (up ? "up" : "down");

/** A move in words, as a screen reader says it: `up 0.5`, `down 1`. */
export const moveWords = (up: boolean, figure: string) => `${moveWay(up)} ${figure}`;

/** A buff card's Play, for a screen reader: `Play Double Captain`. */
export const playBuff = (buff: string) => `${WORDS.play} ${buff}`;

/** A buff's keys, on its card and on the sheet that asks before it plays: Play, and Cancel. */
export const BUFF_KEYS = { play: WORDS.play, cancel: WORDS.cancel } as const;

/** A buff card's Cancel, for a screen reader: `Cancel Double Captain`. */
export const cancelBuff = (buff: string) => `${WORDS.cancel} ${buff}`;

/** A buff's state under its name (plate.md, A buff); one played earlier says its week. Never a count. */
export const BUFF_STATE = { available: "Available", on: "On this week", unsaved: "Not saved", unavailable: "Unavailable" } as const;

/** `Unavailable, transfers already unlimited`, `On this week, old squad back Week 5`: a buff's state with why or what follows (approved/transfers/, What binds 16 and 17). */
export const stateAnd = (state: keyof typeof BUFF_STATE, more: string) => `${BUFF_STATE[state]}, ${more}`;

/** `Double Captain on`: why a buff is greyed while another is on this week (approved/transfers/, What binds 20). */
export const buffOn = (name: string) => `${name} on`;

/** Why a buff can't be played while another is on, and in a week already unlimited, in the one short line its key has (approved/transfers/, What binds 20). */
export const ONE_BUFF = "One buff a week";
export const UNLIMITED_ALREADY = "Already unlimited";

/** A buff's `i`, for a screen reader: `About Remake`. */
export const about = (what: string) => `About ${what}`;

/** `old squad back Week 5`: after `On this week,` while Limitless is on. */
export const squadBack = (week: string) => `old squad back ${week}`;

/** Why a buff is greyed when the week's transfers are free anyway (approved/transfers/, What binds 16). */
export const ALREADY_UNLIMITED = "transfers already unlimited";

/** The sheet that asks before a buff plays: its title, `Play Double Captain?`. */
export const askBuff = (buff: string) => `${playBuff(buff)}?`;

/** `Played Week 3`. */
export const playedWeek = (week: number) => `Played ${weekName(week)}`;

/** A table row's ›, for a screen reader: `Open Faker`. */
export const openRow = (name: string) => `${WORDS.open} ${name}`;

/** The kinds a manager sends (spec/14). */
export type CheerKind = "cheer" | "jeer";

export const CHEER_KINDS: readonly CheerKind[] = ["cheer", "jeer"];

export const CHEER_WORD: Record<CheerKind, string> = { cheer: "Cheer", jeer: "Jeer" };

/** The picker's title and the key's name for a screen reader, with the manager's name: `Cheer or jeer Jae Kim`. */
export const CHEER_LABEL = "Cheer or jeer";

/** The head over the cheers and jeers received, on Following and on a profile. */
export const CHEERS_RECEIVED = "Cheers and jeers";

/** The cheer that ends a line, its region's own (spec/09, spec/16): the one `!` the voice allows. */
export const FIGHTING = KOREAN ? "화이팅!" : "FIGHTING!";

/** Each Overall tier's name, as the LoL client says it (spec/08, Overall tiers). */
const TIER_WORDS: Record<TierName, string> = {
  iron: "Iron",
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  platinum: "Platinum",
  emerald: "Emerald",
  diamond: "Diamond",
  master: "Master",
  grandmaster: "Grandmaster",
  challenger: "Challenger",
};

/** Everyone's tier until gameweek 1 is final (spec/08). */
export const UNRANKED = "Unranked";

/** A division's numeral: I the best. */
export const DIVISION_NUMERAL = ["I", "II", "III", "IV"] as const;

/** A tier's short name: `Emerald I`, `Master`, `Unranked`. */
export function tierName(tier: Tier): string {
  if (tier.tier === "unranked") return UNRANKED;
  const name = TIER_WORDS[tier.tier];
  return tier.division === null ? name : `${name} ${DIVISION_NUMERAL[tier.division - 1]}`;
}

/** A squad page once the season's last deadline has passed: nothing is left to pick. */
export const SEASON_OVER = { title: "The season's over", line: "Every deadline has passed." } as const;

/** `Split 1 is over`: every page's line between the splits (spec/03; approved/between-splits/). */
export const splitOver = (split: string) => `${split} is over`;

/** The pages' words between the splits (approved/between-splits/). */
export const BREAK_WORDS = {
  transfersOpen: "Transfers open",
  /** The front door's, as a visitor has nobody to transfer. */
  pickingOpens: "Picking opens",
  firstDeadline: "First deadline",
  seasonPoints: "Season points",
  points: "Points",
  /** The seven, over their rows on a phone. */
  team: "Team",
} as const;

/** The Captain's mark: the letter on the round gold C, and its name for a screen reader (spec/04, The name). */
export const CAPTAIN_MARK = { letter: "C", name: "Captain" } as const;

/** The deadline's word where a page lays its time out itself (Pick Team's head). */
export const DEADLINE = WORDS.deadline;

/** The word for Help's Rules tab, on a key that goes there (the playoffs pop-up's). */
export const RULES = WORDS.rules;

/** The swap mark on a player the tapped one can swap with, for a screen reader. */
export const SWAP_MARK = "Can swap";

/** The same mark on Points, on a bench player who came on and the starter he replaced, for a screen reader (spec/12, Points). */
export const AUTO_SUB_MARK = "Auto-sub";

/** One of your starters beside his team in the week's series, as a screen reader says him: `T1 Faker, Mid, Captain, Not starting`. */
export const starterSaid = (team: string, name: string, facts: readonly string[]) => [`${team} ${name}`, ...facts].join(", ");

/** A series' row as a screen reader says its link: `T1 v KT, Wed 10:30am`. */
export const seriesSaid = (home: string, away: string, when: string) => `${faceOff(home, away)}, ${when}`;

/** An empty slot as a screen reader says its key: `Jungle, empty`; the Flex and a bench place with what they take, `Flex, Any role, empty`. */
export const emptySaid = (place: string, takes: string) => [...new Set([place, takes]), "empty"].join(", ");

/** The arrow that ends a row that opens, on a phone. */
export const ROW_ARROW = "›";
