// Transfers' words, named once. Every word a player reads on this screen lives here.

import { BACK, DOT, HEADS, placeOf, plural, SCORING_LINE } from "../../parts";
import { SCREEN_NAME } from "../../paths";
import { LIST_WORDS, rankedAmong, SQUAD_WORDS, type PersonRole } from "../../rift";

export const WORDS = {
  title: SCREEN_NAME.transfers,
  hangul: "이적",
  priceChanges: SCREEN_NAME.priceChanges,
  view: HEADS.view,
  listView: LIST_WORDS.listView,
  yourTransfers: "Your transfers",
  freeTransfers: HEADS.freeTransfers,
  /** Free transfers in a week with no limit and no hits. */
  unlimited: "Unlimited",
  cost: "Cost",
  bank: HEADS.bank,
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
  search: LIST_WORDS.search,
  all: LIST_WORDS.all,
  noPlayers: LIST_WORDS.noPlayers,
  price: HEADS.price,
  pts: HEADS.pts,
  owned: HEADS.owned,
  next: HEADS.next,
  buy: "Buy",
  form: HEADS.form,
  total: HEADS.total,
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
  /** The tapped player's card under the Rift. */
  sellKey: "× Sell",
  buyKey: "+ Buy",
  fullCard: SQUAD_WORDS.fullCard,
  goldLead: SCORING_LINE.goldLead,
  soloKills: SCORING_LINE.soloKills,
  killsPerGame: "Kills per game",
  deathsPerGame: "Deaths per game",
  assistsPerGame: "Assists per game",
  firstBlood: SCORING_LINE.firstBlood,
  last3: SQUAD_WORDS.last3,
  next3: SQUAD_WORDS.next3,
} as const;

/** `Season · 4th of 10 tops`: before the card's season points, their rank among his role. */
export const seasonRank = (rank: number, n: number, role: PersonRole) => `${HEADS.season}${DOT}${placeOf(rank, rankedAmong(n, role))}`;

/** `Kingen added`, `Siwoo removed`, `Siwoo restored`: what a step did. */
export const added = (name: string) => `${name} added`;
export const removed = (name: string) => `${name} removed`;
export const restored = (name: string) => `${name} restored`;

/** `1 player to buy`: why Review and confirm is off while a slot is empty. */
export const toBuy = (n: number) => `${plural(n, "player")} to buy`;

/** `You'd have no Top`: the buy would leave the squad without one. */
export const roleEmpty = (role: string) => `You'd have no ${role}`;

/** `Replacing Siwoo`: the list's title while it fills his slot. */
export const replacing = (name: string) => `Replacing ${name}`;

/** `Buy a Top`: an empty slot's `+`, for a reader. */
export const buyA = (role: string) => `Buy a ${role}`;

/** `↺ Siwoo`: an empty slot's way back. */
export const putBack = (name: string) => `↺ ${name}`;

/** `Confirmed · Week 4`. */
export const confirmedIn = (week: string) => `Confirmed${DOT}${week}`;

/** `Tue 9:10pm · −6 pts`: when a confirm was made and what it cost. */
export const whenCost = (when: string, cost: string) => `${when}${DOT}${cost}`;

/** Why Confirm stays off between the splits: when transfers open, and then that the split starts a new team (spec/03). */
export const opensOn = (when: string) => `Transfers open ${when}`;
export const NEW_TEAM_FIRST = "Pick your new team first";

/** What a refusal opens with: what didn't happen. */
export const NOT_DONE = { confirm: "Not confirmed.", undo: "Not undone." } as const;

/** Why the server refused, by its rule (convex/squads/weekStore.ts), said after `NOT_DONE`. */
export const REFUSED_WHY = {
  signedOut: "Log in again first.",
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
} as const;

/** `Too many tries. Try again Thu 9:00am.`: the account's limit on confirms and Undos. */
export const triesTill = (when: string) => `Too many tries. Try again ${when}.`;

/** A confirm or an Undo the server couldn't be asked for, or failed at. */
export const FAILED = { confirm: "Couldn't confirm. Try again.", undo: "Couldn't undo. Try again." } as const;

/** `5 of 10`: games with a gold lead at 15, of those played. */
export const of = (n: number, total: number) => `${n} of ${total}`;

