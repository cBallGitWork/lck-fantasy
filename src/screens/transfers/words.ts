// Transfers' words, named once. Every word a player reads on this screen lives here.

import { DOT, HEADS, plural, type TransferBuff } from "../../parts";
import { isLimitless } from "../../../convex/squads/buffs";
import { PRODUCT, SCREEN_NAME } from "../../paths";
import { LIST_WORDS, ROLE_NAME, SORT_WORDS, SQUAD_WORDS, type PersonRole } from "../../rift";

export const WORDS = {
  title: SCREEN_NAME.transfers,
  priceChanges: SCREEN_NAME.priceChanges,
  /** The three figures over the squad, for a screen reader: they have no title. */
  money: "Your money",
  bank: HEADS.bank,
  /** The budget with no limit: under Limitless, or a stage without one. */
  noLimit: "No limit",
  freeTransfers: HEADS.freeTransfers,
  /** Free transfers in a week with no limit and no hits. */
  unlimited: "Unlimited",
  cost: "Cost",
  /** After it over the squad on a desk: `Cost to confirm`. */
  toConfirm: "to confirm",
  /** What a sold player's Flex or bench slot takes. */
  anyRole: LIST_WORDS.anyRole,
  /** The save bar's name for a screen reader: it has no title. */
  saveLabel: "Your changes",
  reset: "Reset",
  review: "Review and confirm ›",
  sheetTitle: "Confirm your transfers",
  out: "Out",
  in: "In",
  /** A move's arrow, for a reader. */
  for: "for",
  free: "No cost",
  undo: "Undo",
  players: LIST_WORDS.players,
  price: HEADS.price,
  /** After a list row's figures: `45 pts`, `18% owned`. */
  pts: "pts",
  buy: "Buy",
  sell: "Sell",
  /** Why Review and confirm is off. */
  noChanges: "No changes",
  overBudget: "Over budget",
  /** Just after a deadline, while next week loads and prices move. */
  loading: "Next week loading",
  /** Past the deadline with no next week stored: Pick Team's words. */
  passed: SQUAD_WORDS.locked,
  /** The week's confirms, their band. */
  confirmedHead: "Confirmed",
  /** Before each move Flol made at the deadline to fix a squad left over the cap when it dropped: `Flol: Peyz → Envyy` (spec/03). */
  byFlol: `${PRODUCT}:`,
  /** Once a confirm goes through. */
  confirmed: "Transfers confirmed",
  /** No empty slot he fits. */
  sellPlayer: "Sell a player first",
  sellCoach: "One coach only. Sell your coach first",
  /** The card's key for the player just sold. */
  putBack: "Put back",
  /** Across the tile of one going, and of one coming in. */
  selling: "Selling",
  buying: "Buying",
  /** Over the swaps in the foot. */
  notConfirmed: "Not confirmed",
  /** Opens the list with nobody sold. */
  allPlayers: "All players",
  choose: "Choose",
  close: "Close",
  /** `Free 0`, on the list's one line of money. */
  freeShort: "Free",
  noneFree: "No free transfers left.",
  undone: "Transfers undone",
  fullCard: SQUAD_WORDS.fullCard,
  points: SORT_WORDS.points,
  owned: HEADS.owned,
  next3: "Next 3",
  /** One of yours: what he sells for, what he cost and his price now (spec/02, Selling); `Sells` on a phone. */
  sellsFor: "Sells for",
  sells: "Sells",
  paid: "Paid",
  priceNow: "Price now",
  buffs: "Buffs",
  /** A buff's box's link to its rule. */
  buffsInRules: "Buffs in Rules",
} as const;

/** `Bench 1`: a sold bench place, for a reader. */
export const benchPlace = (order: number) => `${HEADS.bench} ${order}`;

/** `1 extra transfer`: what a hit is for. */
export const extraTransfers = (n: number) => plural(n, "extra transfer");

/** `−6 pts · 1 extra transfer`: a confirm's cost, with what it is for (spec/03). */
export const costFor = (cost: string, extra: number) => `${cost}${DOT}${extraTransfers(extra)}`;

/** `Confirm 3 transfers`: the confirm window's key. */
export const confirmThese = (n: number) => `Confirm ${plural(n, "transfer")}`;

/** `was ₩0.5m`: the budget before these transfers, under what it is after them. */
export const was = (money: string) => `was ${money}`;

/** A buff played here, as its words need it: its effect, and for Limitless the week the old squad is back. */
type Played = Pick<TransferBuff, "effect" | "back">;

/** A buff's one line on its key (Craig, 1 Jan 2027). */
export const buffLine = (buff: Played) => (isLimitless(buff) ? "Unlimited budget" : "Unlimited transfers");

/** What a buff does, in its box and on the sheet that asks before it plays (spec/06). */
export const buffSays = (buff: Played) =>
  isLimitless(buff)
    ? `Pick any players for one week: no budget, and no limit from one team.${buff.back === undefined ? "" : " The squad you had before it is back at the next deadline."}`
    : "Change as many players as you like this week, at no cost. You keep the new squad.";

/** How many of a buff, and how often, in its box (spec/06). */
export const ONE_EACH = "You get one each split. One buff a week.";

/** On the sheet that asks before a buff plays: it is the split's only one, and it stays (spec/06). */
export const onlyOne = (buff: string) => `Your only ${buff} this split. Can't be undone.`;

/** `Week 4 cost`: over what a buff does to the week's hits, on its sheet. */
export const weekCost = (week: string) => `${week} cost`;

/** `−6 pts stays`: the hit Limitless leaves as it is, on its sheet. */
export const stays = (cost: string) => `${cost} stays`;

/** `−6 pts → 0`: a figure before and after. */
export const fromTo = (from: string | number, to: string | number) => `${from} → ${to}`;

/** `Kingen added`, `Siwoo removed`, `Siwoo restored`: what a step did. */
export const added = (name: string) => `${name} added`;
export const removed = (name: string) => `${name} removed`;
export const restored = (name: string) => `${name} restored`;

/** `1 player to buy`: why Review and confirm is off while a slot is empty. */
export const toBuy = (n: number) => `${plural(n, "player")} to buy`;

/** `Replacing`: the list's title while it fills a sold player's slot, before his team and name. */
export const REPLACING = "Replacing";

/** `Buy a Top`: an empty slot's `+`, for a reader. */
export const buyA = (role: string) => `Buy a ${role}`;

/** `3 transfers · −6 pts`: the week's confirms, on their shut band. */
export const confirmedCost = (n: number, cost: string) => `${plural(n, "transfer")}${DOT}${cost}`;

/** `Confirmed · 3 transfers · −6 pts ›`: the foot's way to them. */
export const toConfirmed = (n: number, cost: string) => `${WORDS.confirmedHead}${DOT}${confirmedCost(n, cost)} ›`;

/** Why Confirm stays off between the splits: when transfers open (spec/03). */
export const opensOn = (when: string) => `Transfers open ${when}`;

/** What a refusal opens with: what didn't happen. */
export const NOT_DONE = { confirm: "Not confirmed.", undo: "Not undone.", play: "Not played." } as const;

/** Why the server refused, by its rule (convex/squads/weekStore.ts), said after `NOT_DONE`. */
export const REFUSED_WHY = {
  /** Log in opens with it; once back, it goes through (spec/12). */
  signedOut: "Log in to finish.",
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
  /** Limitless is on: the player he bought is in the squad that comes back. */
  beforeLimitless: "Transfers made before Limitless stay.",
  buff: "You can't play that buff this week.",
} as const;

/** `Too many tries. Try again Thu 9:00am.`: the account's limit on confirms, Undos and buffs. */
export const triesTill = (when: string) => `Too many tries. Try again ${when}.`;

/** A confirm, an Undo or a buff the server couldn't be asked for, or failed at. */
export const FAILED = { confirm: "Couldn't confirm. Try again.", undo: "Couldn't undo. Try again.", play: "Couldn't play it. Try again." } as const;

/** A confirm, an Undo or a buff kept through Log in, said once it has gone through (spec/12). */
export const DONE = { confirm: WORDS.confirmed, undo: WORDS.undone, play: "Buff played" } as const;

/** `for Zeus`: under a player being bought, who he replaces. */
export const inFor = (name: string) => `for ${name}`;

/** What an empty slot takes, on the main key and its `+`: the role the squad needs there, or any player. */
export const needed = (role: PersonRole | undefined) => (role ? ROLE_NAME[role] : "player");

/** `Choose a Jungle`: the next thing to do, on the main key. */
export const chooseA = (what: string) => `Choose a ${what} ›`;

/** `Up to ₩17.0m`: what is left for the one player still to buy, beside `Choose`. */
export const upTo = (money: string) => `Up to ${money}`;

/** `Choose 2 players`: the main key while more than one is to buy. */
export const chooseSome = (n: number) => `Choose ${plural(n, "player")} ›`;

/** `Review 2 transfers`: the main key once nothing is left to choose. */
export const reviewThese = (n: number) => `Review ${plural(n, "transfer")} ›`;

/** `Over budget by ₩4.5m`. */
export const overBy = (money: string) => `Over budget by ${money}`;

/** `The next buy costs −6 pts`: before the buy that takes a hit. */
export const nextCosts = (cost: string) => `The next buy costs ${cost}`;
