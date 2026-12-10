import { describe, expect, test } from "vitest";
import {
  chovy, coach, confirmed, confirmedTransfers as transfers, doran, faker, ktCoach, player, showmaker, TRANSFER_SETTINGS as SETTINGS, zeus,
} from "./squads.fixture";
import {
  freeTransfersFor, settleTransfers, transfersOf, transfersOpen, undoConfirm, type Confirm, type TransferGameweek,
} from "./transfers";
import { MS_PER_DAY } from "../../shared/time";

// Fixture values: the real ones are the competition's data.
const DEADLINE = Date.UTC(2027, 3, 7, 7, 45); // a Wednesday, 16:45 KST

const counted: TransferGameweek = {
  opensAt: DEADLINE - 7 * MS_PER_DAY, deadline: DEADLINE, unlimited: false, opensSplit: false, toppedUp: false,
};
const splitOpener: TransferGameweek = { ...counted, unlimited: true, opensSplit: true };
const knockout: TransferGameweek = { ...counted, unlimited: true };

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

  test("before the first deadline transfers are free and unlimited, then 2 free for gameweek 2", () => {
    expect(settleTransfers(0, transfers(9), splitOpener, SETTINGS)).toEqual({ hit: 0, nextFree: 2 });
  });

  test("Split 2 starts the same way: unlimited, then 2 free, then 1 a week up to 3", () => {
    const split2First = settleTransfers(0, transfers(5), splitOpener, SETTINGS);
    expect(split2First).toEqual({ hit: 0, nextFree: 2 });
    const split2Second = settleTransfers(split2First.nextFree!, [], counted, SETTINGS);
    expect(split2Second.nextFree).toBe(3);
  });

  test("a knockout gameweek is unlimited with no hits and keeps the bank: 1 stays 1", () => {
    expect(settleTransfers(1, transfers(6), knockout, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
  });

  test("the numbers are the competition's", () => {
    const generous = { freePerGameweek: 2, bankCap: 5, hitPoints: 3, freeAfterUnlimited: 4, reopenDays: 14 };
    expect(settleTransfers(2, transfers(4), counted, generous)).toEqual({ hit: 6, nextFree: 2 });
  });

  test("no buff changes the transfers: 4 on 1 free cost 18 in any week (spec/06)", () => {
    expect(settleTransfers.length).toBe(4);
    expect(settleTransfers(1, transfers(4), counted, SETTINGS)).toEqual({ hit: 18, nextFree: 1 });
  });
});

describe("undoing a transfer", () => {
  const kingen = player("kingen", "kt", "top");
  const siwoo = player("siwoo", "dk", "top");

  // TR-083: with 1 free, Zeus → Kiin then Kiin → Doran in a later confirm is 2 transfers, the second −6.
  test("selling in a later confirm a player bought earlier the same week is a new transfer", () => {
    const kiin = player("kiin", "kt", "top");
    expect(settleTransfers(1, transfersOf([{ transfers: [confirmed(zeus, kiin)] }, { transfers: [confirmed(kiin, doran)] }]), counted, SETTINGS))
      .toEqual({ hit: 6, nextFree: 1 });
  });

  // TR-080: buying back in a later confirm a player sold earlier is a new transfer too.
  test("buying back in a later confirm a player sold earlier the same week is a new transfer", () => {
    const sold: Confirm = { transfers: [confirmed(chovy, faker)] };
    const boughtBack: Confirm = { transfers: [confirmed(faker, chovy)] };
    expect(settleTransfers(1, transfersOf([sold, boughtBack]), counted, SETTINGS)).toEqual({ hit: 6, nextFree: 1 });
    // Bought back for another pick than the one he went for: two transfers still, both free with 2.
    expect(settleTransfers(2, transfersOf([sold, { transfers: [confirmed(showmaker, chovy)] }]), counted, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
  });

  // Two confirms: Chovy → Faker, then Siwoo → Kingen and Doran → Zeus, one free transfer: −12.
  const first: Confirm = { transfers: [confirmed(chovy, faker, { outPrice: 20, inPrice: 19 })] };
  const latest: Confirm = { transfers: [confirmed(siwoo, kingen), confirmed(doran, zeus)] };

  test("undoing the latest confirm undoes all of it and gives back exactly its hits", () => {
    expect(settleTransfers(1, transfersOf([first, latest]), counted, SETTINGS).hit).toBe(12);
    const left = undoConfirm([first, latest], 1);
    expect(left).toEqual([first]);
    expect(settleTransfers(1, transfersOf(left), counted, SETTINGS)).toEqual({ hit: 0, nextFree: 1 });
  });

  test("an undo gives back the free transfer, never above the bank cap of 3", () => {
    expect(settleTransfers(1, transfersOf(undoConfirm([first], 0)), counted, SETTINGS).nextFree).toBe(2);
    expect(settleTransfers(3, transfersOf(undoConfirm([first], 0)), counted, SETTINGS).nextFree).toBe(3);
  });

  test("the earlier confirm can't be undone while the later one stands; after it, it can", () => {
    expect(() => undoConfirm([first, latest], 0)).toThrow("Only the latest confirm can be undone, not confirm 0.");
    expect(undoConfirm(undoConfirm([first, latest], 1), 0)).toEqual([]);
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

