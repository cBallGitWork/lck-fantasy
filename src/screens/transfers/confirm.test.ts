// @vitest-environment node
import { describe, expect, test } from "vitest";
import type { SquadSlot } from "../../rift";
import { bought, mine, named, removed } from "../../testing/plans";
import { confirmTransfers, newestFirst, reviewBlock } from "./confirm";
import { bankNow, freeLeft, pendingHit } from "./costs";
import { CONFIRMS, PICTURE_PLAN, PLAYERS, RULES, SQUAD } from "./fixtures";
import { lineupIds } from "./lineup";
import { EMPTY_PLAN } from "./plan";

test("confirms list newest first by when each was made, whatever order they came in", () => {
  const [tue, mon] = CONFIRMS;
  expect(newestFirst([mon!, tue!]).map((c) => c.local)).toEqual(["Tue 19 Jan 9:10pm", "Mon 18 Jan 6:02pm"]);
});

describe("a confirm applied (#215)", () => {
  const transfers = [{ out: SQUAD.find((p) => p.name === "Siwoo")!.id, in: named("Kingen").id }];
  const after = confirmTransfers(SQUAD, PLAYERS, RULES, transfers, lineupIds(SQUAD, PICTURE_PLAN));

  test("Kingen stands in Siwoo's place at his list price; the rest keep their slots and the C", () => {
    expect(after.squad.find((p) => p.slot === "flex")).toMatchObject({ name: "Kingen", priceWon: named("Kingen").priceWon, bought: { paidWon: named("Kingen").priceWon, nowWon: named("Kingen").priceWon } });
    expect(after.squad.map((p) => p.name)).not.toContain("Siwoo");
    expect(after.squad.find((p) => p.name === "Faker")!.mark).toBe("C");
  });

  test("the bank, free transfers and the hit are what the changes showed", () => {
    expect(after.rules.bank).toBe(bankNow(SQUAD, PICTURE_PLAN, RULES.bank));
    expect(after.rules.freeTransfers).toBe(freeLeft(RULES, 1));
    expect(after.hit).toBe(pendingHit(RULES, 1));
    expect(after.moves).toEqual([{ out: { id: "siwoo", name: "Siwoo", team: "DK" }, in: { id: "kingen", name: "Kingen", team: "NS" } }]);
  });

  test("the squad after it has no changes to review", () => {
    expect(reviewBlock(after.squad, EMPTY_PLAN, after.rules)).toBe("No changes");
  });
});

test("selling the Captain passes the C to whoever starts in his slot once the squad is arranged (spec/04)", () => {
  // Captain Faker (mid) sold for Lucid, a jungler: Bdd, the bench mid, starts at mid and is the Captain.
  const plan = bought(removed("mid"), "Lucid");
  const lineup = lineupIds(SQUAD, plan);
  const after = confirmTransfers(SQUAD, PLAYERS, RULES, [{ out: SQUAD.find((p) => p.name === "Faker")!.id, in: named("Lucid").id }], lineup);
  const at = (slot: SquadSlot) => after.squad.find((p) => p.slot === slot)!;
  expect([at("mid").name, at("mid").mark, at("bench1").name, at("bench1").mark]).toEqual(["Bdd", "C", "Lucid", undefined]);
  expect(after.squad.filter((p) => p.mark)).toHaveLength(1);
});

test("a bought Captain keeps the C through a later confirm that leaves him in (spec/04)", () => {
  const mid = bought(removed("mid"), "Clozer");
  const first = confirmTransfers(SQUAD, PLAYERS, RULES, [{ out: mine("Faker").id, in: named("Clozer").id }], lineupIds(SQUAD, mid));
  const captains = (squad: typeof SQUAD) => squad.filter((p) => p.mark).map((p) => [p.name, p.mark]);
  expect(captains(first.squad)).toEqual([["Clozer", "C"]]);
  const second = confirmTransfers(first.squad, PLAYERS, first.rules, [{ out: mine("Siwoo").id, in: named("Kingen").id }], lineupIds(first.squad, PICTURE_PLAN));
  expect(captains(second.squad)).toEqual([["Clozer", "C"]]);
});
