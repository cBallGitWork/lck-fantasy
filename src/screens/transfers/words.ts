// Transfers' words, named once. Every word a player reads on this screen lives here.

import { BACK, DOT, HEADS, plural, SCORING_LINE } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { LIST_WORDS, rankedAmong, SQUAD_WORDS, type PersonRole } from "../../rift";

export const WORDS = {
  title: SCREEN_NAME.transfers,
  priceChanges: SCREEN_NAME.priceChanges,
  /** The three figures over the squad, for a screen reader: they have no title. */
  money: "Your money",
  bank: "Bank",
  freeTransfers: HEADS.freeTransfers,
  /** Free transfers in a week with no limit and no hits. */
  unlimited: "Unlimited",
  cost: "Cost",
  /** The seven slots' name for a screen reader: they have no title. */
  starters: "Starters",
  bench: HEADS.bench,
  /** What a sold player's Flex or bench slot takes. */
  anyRole: "Any role",
  yourTransfers: "Your transfers",
  /** The save bar's name for a screen reader: it has no title. */
  saveLabel: "Your changes",
  reset: "Reset",
  review: "Review and confirm ›",
  sheetTitle: "Confirm your transfers",
  out: "Out",
  in: "In",
  freeUsed: "Free transfers used",
  back: BACK,
  confirm: "Confirm",
  /** A move's arrow, for a reader. */
  for: "for",
  free: "No cost",
  undo: "Undo",
  players: LIST_WORDS.players,
  allRoles: LIST_WORDS.allRoles,
  search: "Search a player",
  sort: "Sort",
  team: "Team",
  all: LIST_WORDS.all,
  noPlayers: LIST_WORDS.noPlayers,
  /** After a list row's figures: `45 pts`, `18% owned`. */
  pts: "pts",
  ownedBy: "owned",
  buy: "Buy",
  sell: "Sell",
  restore: "Restore",
  /** Why Review and confirm is off. */
  noChanges: "No changes",
  overBudget: "Over budget",
  /** Just after a deadline, while next week loads and prices move. */
  loading: "Next week loading",
  /** Once a confirm goes through. */
  confirmed: "Transfers confirmed",
  /** No empty slot he fits. */
  sellPlayer: "Sell a player first",
  sellCoach: "One coach only. Sell your coach first",
  /** The card's key for the player just sold. */
  putBack: "Put back",
  fullCard: SQUAD_WORDS.fullCard,
  seasonPoints: "Season points",
  owned: HEADS.owned,
  goldLead: SCORING_LINE.goldLead,
  soloKills: SCORING_LINE.soloKills,
  killsPerGame: "Kills per game",
  deathsPerGame: "Deaths per game",
  assistsPerGame: "Assists per game",
  firstBlood: SCORING_LINE.firstBlood,
  last3: "Last 3 series",
  next3: "Next 3 series",
  buffs: "Buffs",
  /** Under a buff's sheet (spec/06, Remake): once played it stays. */
  noUndo: "You can't undo this",
  /** Why Remake is greyed in a week whose transfers are unlimited already (spec/06). */
  alreadyUnlimited: "already unlimited",
} as const;

/** `Double Captain on`: why a buff is greyed while another is on this week (approved/transfers/, What binds 16). */
export const buffOn = (name: string) => `${name} on`;

/** `Among 10 tops`: said once over the card's ranks. */
export const among = (n: number, role: PersonRole) => `Among ${rankedAmong(n, role)}`;

/** `Flex · Top`: the Flex's slot, with the role he plays. */
export const flexPlays = (flex: string, role: string) => `${flex}${DOT}${role}`;

/** `1 transfer`, `2 transfers`: what Review and confirm would confirm. */
export const transfersReady = (n: number) => plural(n, "transfer");

/** `−6 pts · 1 extra transfer`: a confirm's cost, with what it is for (spec/03). */
export const costFor = (cost: string, extra: number) => `${cost}${DOT}${plural(extra, "extra transfer")}`;

/** `Week 4 cost`: over what a buff does to the week's hits, on its sheet. */
export const weekCost = (week: string) => `${week} cost`;

/** `−6 pts → 0`: a figure before and after. */
export const fromTo = (from: string | number, to: string | number) => `${from} → ${to}`;

/** `Kingen added`, `Siwoo removed`, `Siwoo restored`: what a step did. */
export const added = (name: string) => `${name} added`;
export const removed = (name: string) => `${name} removed`;
export const restored = (name: string) => `${name} restored`;

/** `1 player to buy`: why Review and confirm is off while a slot is empty. */
export const toBuy = (n: number) => `${plural(n, "player")} to buy`;

/** `You'd have no Top`: the buy would leave the squad without one. */
export const roleEmpty = (role: string) => `You'd have no ${role}`;

/** `Replacing`: the list's title while it fills a sold player's slot, before his team and name. */
export const REPLACING = "Replacing";

/** `Bench 1`: an empty bench place's name, for a reader. */
export const benchPlace = (order: number) => `${HEADS.bench} ${order}`;

/** `Buy a Top`: an empty slot's `+`, for a reader. */
export const buyA = (role: string) => `Buy a ${role}`;

/** `Confirmed · Week 4`. */
export const confirmedIn = (week: string) => `Confirmed${DOT}${week}`;

/** Why Confirm stays off between the splits: when transfers open (spec/03). */
export const opensOn = (when: string) => `Transfers open ${when}`;

/** What a refusal opens with: what didn't happen. */
export const NOT_DONE = { confirm: "Not confirmed.", undo: "Not undone.", play: "Not played." } as const;

/** Why the server refused, by its rule (convex/squads/weekStore.ts), said after `NOT_DONE`. */
export const REFUSED_WHY = {
  /** Log in opens with it; once back, it goes through (spec/12). */
  signedOut: "Log in and it goes through.",
  noEntry: "Pick a team first.",
  deadlinePassed: "The deadline has passed.",
  notOpen: "This week isn't open yet.",
  loading: "Next week is loading.",
  noTeamYet: "Pick your team for the new split first.",
  transfers: "Your squad has changed. Check it and try again.",
  unpriced: "One player isn't on sale. Check your transfers.",
  offRoster: "One player has a new team or role. Check your transfers.",
  overBudget: "You're over budget.",
  nothingToUndo: "Your transfers have changed.",
  notLatestConfirm: "Your transfers have changed.",
  buff: "You can't play that buff this week.",
} as const;

/** `Too many tries. Try again Thu 9:00am.`: the account's limit on confirms, Undos and buffs. */
export const triesTill = (when: string) => `Too many tries. Try again ${when}.`;

/** A confirm, an Undo or a buff the server couldn't be asked for, or failed at. */
export const FAILED = { confirm: "Couldn't confirm. Try again.", undo: "Couldn't undo. Try again.", play: "Couldn't play it. Try again." } as const;

/** A confirm, an Undo or a buff kept through Log in, said once it has gone through (spec/12). */
export const DONE = { confirm: WORDS.confirmed, undo: "Transfers undone", play: "Buff played" } as const;

/** `of 10`: the games played, after those with a gold lead at 15. */
export const ofGames = (games: number) => `of ${games}`;

