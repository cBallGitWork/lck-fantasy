import { describe, expect, test } from "vitest";
import {
  chovy, coach, confirmed, confirmedTransfers as transfers, doran, faker, ktCoach, player, showmaker, TRANSFER_SETTINGS as SETTINGS, zeus,
} from "./squads.fixture";
import {
  freeTransfersFor, settleTransfers, transfersOpen, type TransferGameweek,
} from "./transfers";
import { MS_PER_DAY } from "../../shared/time";

// Fixture values: the real ones are the competition's data.
const DEADLINE = Date.UTC(2027, 3, 7, 7, 45); // a Wednesday, 16:45 KST

const counted: TransferGameweek = {
  opensAt: DEADLINE - 7 * MS_PER_DAY, deadline: DEADLINE, unlimited: false, opensSplit: false, remade: false, toppedUp: false,
};
const splitOpener: TransferGameweek = { ...counted, unlimited: true, opensSplit: true };
const lateJoinersFirst: TransferGameweek = { ...counted, unlimited: true };

describe("settleTransfers", () => {
  test("one free transfer a gameweek; each beyond it costs 6", () => {
    expect(settleTransfers(1, transfers(1), counted, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
    expect(settleTransfers(1, transfers(3), counted, SETTINGS)).toEqual({ hit: 12, nextFree: 1 });
  });

  test("swapping the coach counts as a transfer", () => {
    const coachSwap = [confirmed(ktCoach, coach("t1"))];
    expect(settleTransfers(0, coachSwap, counted, SETTINGS).hit).toBe(6);
  });

  test("unused free transfers bank, up to 3 and no further", () => {
    expect(settleTransfers(1, [], counted, SETTINGS).nextFree).toBe(2);
    expect(settleTransfers(2, [], counted, SETTINGS).nextFree).toBe(3);
    expect(settleTransfers(3, [], counted, SETTINGS).nextFree).toBe(3);
  });

  test("before the first deadline transfers are free and unlimited, then 3 free for gameweek 2", () => {
    expect(settleTransfers(0, transfers(9), splitOpener, SETTINGS)).toEqual({ hit: 0, nextFree: 3 });
  });

  test("Split 2 starts the same way: unlimited, then 3 free, then 1 a week up to 3", () => {
    const split2First = settleTransfers(0, transfers(5), splitOpener, SETTINGS);
    expect(split2First).toEqual({ hit: 0, nextFree: 3 });
    expect(settleTransfers(split2First.nextFree, [], counted, SETTINGS).nextFree).toBe(3);
    expect(settleTransfers(split2First.nextFree, transfers(3), counted, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
  });

  test("an unlimited week that opens no split, a late joiner's first, takes no hits and leaves his 1 free (spec/09)", () => {
    expect(settleTransfers(1, transfers(6), lateJoinersFirst, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
  });

  test("the numbers are the competition's", () => {
    const generous = { freePerGameweek: 2, bankCap: 5, hitPoints: 3, freeAfterUnlimited: 4, reopenDays: 14 };
    expect(settleTransfers(2, transfers(4), counted, generous)).toEqual({ hit: 6, nextFree: 2 });
  });

  test("Remake drops every hit, keeps the bank and still adds 1, up to 3 (spec/06, Remake)", () => {
    const remade = { ...counted, remade: true };
    expect(settleTransfers(1, transfers(4), counted, SETTINGS)).toEqual({ hit: 18, nextFree: 1 });
    expect(settleTransfers(1, transfers(4), remade, SETTINGS)).toEqual({ hit: 0, nextFree: 2 });
    // The spec's example: 2 banked, Remake in week 5, 3 free in week 6.
    expect(settleTransfers(2, transfers(9), remade, SETTINGS)).toEqual({ hit: 0, nextFree: 3 });
    expect(settleTransfers(3, transfers(9), remade, SETTINGS)).toEqual({ hit: 0, nextFree: 3 });
  });
});

describe("a later confirm in the same week", () => {
  // TR-083: with 1 free, Zeus → Kiin then Kiin → Doran in a later confirm is 2 transfers, the second −6.
  test("selling in a later confirm a player bought earlier the same week is a new transfer", () => {
    const kiin = player("kiin", "kt", "top");
    expect(settleTransfers(1, [confirmed(zeus, kiin), confirmed(kiin, doran)], counted, SETTINGS))
      .toEqual({ hit: 6, nextFree: 1 });
  });

  // TR-080: buying back in a later confirm a player sold earlier is a new transfer too.
  test("buying back in a later confirm a player sold earlier the same week is a new transfer", () => {
    const sold = confirmed(chovy, faker);
    const boughtBack = confirmed(faker, chovy);
    expect(settleTransfers(1, [sold, boughtBack], counted, SETTINGS)).toEqual({ hit: 6, nextFree: 1 });
    // Bought back for another pick than the one he went for: two transfers still, both free with 2.
    expect(settleTransfers(2, [sold, confirmed(showmaker, chovy)], counted, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
  });
});

describe("freeTransfersFor", () => {
  test("an admin top-up fills every bank to the cap for that gameweek", () => {
    expect(freeTransfersFor(1, { ...counted, toppedUp: true }, SETTINGS)).toBe(3);
    expect(freeTransfersFor(1, counted, SETTINGS)).toBe(1);
  });
});

describe("transfersOpen", () => {
  // Split 2's first gameweek opens 2 weeks before its deadline; the break before is locked.
  const split2First = { ...splitOpener, opensAt: DEADLINE - 14 * MS_PER_DAY };

  test("between the splits, transfers are locked until the window opens", () => {
    expect(transfersOpen(split2First, DEADLINE - 15 * MS_PER_DAY)).toBe(false);
    expect(transfersOpen(split2First, DEADLINE - 14 * MS_PER_DAY)).toBe(true);
  });

  test("transfers close at the deadline", () => {
    expect(transfersOpen(counted, DEADLINE - 1)).toBe(true);
    expect(transfersOpen(counted, DEADLINE)).toBe(false);
  });
});

