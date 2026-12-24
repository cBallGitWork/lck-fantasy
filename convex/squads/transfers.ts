// Free transfers, the bank of them and hits (spec/03-transfers.md). Every
// number is the competition's data; whether a gameweek is unlimited or topped up is the gameweek's.
import type { Transfer } from "./budget";

export interface TransferSettings {
  /** Free transfers gained each gameweek. */
  freePerGameweek: number;
  /** The most free transfers a manager can bank. */
  bankCap: number;
  /** Points taken off for each transfer beyond the free ones. */
  hitPoints: number;
  /** Free transfers for the gameweek after a split's first: 3 for gameweek 2 (spec/03). */
  freeAfterUnlimited: number;
  /** How many days before a later split's first deadline its transfers reopen: 14 (spec/03, Between the splits). */
  reopenDays: number;
  /** How many minutes after a deadline the next gameweek's transfers stay locked while it loads, its
   *  price move run in them (spec/03, After a deadline). Missing, as on a season stored before it, is none. */
  loadingMinutes?: number;
}

export interface TransferGameweek {
  /** When transfers for this gameweek open (UTC ms): once the previous deadline's loading minutes
   *  are over, or for Split 2's first gameweek its window's start, so the break between the splits
   *  is locked (spec/03). */
  opensAt: number;
  deadline: number;
  /** Free and unlimited, with no hits: before a split's first deadline and a late joiner's own
   *  (spec/03, spec/09), and in a stage whose settings say so; no knockout's do (Craig, 21 Dec 2026). */
  unlimited: boolean;
  /** The season's or Split 2's first gameweek, after which every manager has `freeAfterUnlimited`. */
  opensSplit: boolean;
  /** Remake is played: every transfer of the week is free, those confirmed before it too (spec/06, Remake). */
  remade: boolean;
  /** An admin topped every bank up to the cap for this gameweek (spec/03, Top-ups). */
  toppedUp: boolean;
}

/** Whether a transfer at `now` counts for this gameweek: from its opening to its deadline. */
export function transfersOpen(gameweek: TransferGameweek, now: number): boolean {
  return now >= gameweek.opensAt && now < gameweek.deadline;
}

/** The free transfers a manager has for a gameweek: what he carried in, or the cap if topped up. */
export function freeTransfersFor(carried: number, gameweek: TransferGameweek, settings: TransferSettings): number {
  return gameweek.toppedUp ? settings.bankCap : carried;
}

/** A transfer as confirmed, with the prices it was made at (spec/03, Undoing a transfer). */
export interface ConfirmedTransfer extends Transfer {
  /** What the pick out sold for, in won. */
  outPrice: number;
  /** What the pick in cost, in won. */
  inPrice: number;
}

interface GameweekTransferResult {
  /** Points taken off this gameweek's score. */
  hit: number;
  /** Free transfers carried into the next gameweek. */
  nextFree: number;
}

/** The hit for the gameweek's confirmed transfers, a coach swap counting like any other, and the free
 *  transfers carried on: those unused bank up to the cap, plus the weekly one (spec/03). Every
 *  confirmed transfer counts, as FPL: in a later confirm, selling a player bought earlier the same
 *  week, or buying back one sold, is a new transfer (Craig, 8 Dec 2026); a buy-back cancels out only
 *  inside the confirm it is made in. */
export function settleTransfers(
  free: number,
  confirmed: readonly ConfirmedTransfer[],
  gameweek: TransferGameweek,
  settings: TransferSettings,
): GameweekTransferResult {
  // Remake keeps the bank, and the next week still adds its own (spec/06; FPL's since 2024/25).
  if (gameweek.remade) return { hit: 0, nextFree: Math.min(settings.bankCap, free + settings.freePerGameweek) };
  // An unlimited week that opens no split, a late joiner's first, leaves his free transfers as they were (spec/09).
  if (gameweek.unlimited) return { hit: 0, nextFree: gameweek.opensSplit ? settings.freeAfterUnlimited : free };
  const made = confirmed.length;
  const extra = Math.max(0, made - free);
  const unused = Math.max(0, free - made);
  return {
    hit: extra * settings.hitPoints,
    nextFree: Math.min(settings.bankCap, unused + settings.freePerGameweek),
  };
}
