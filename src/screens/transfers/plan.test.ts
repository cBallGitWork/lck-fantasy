// @vitest-environment node
import { describe, expect, test } from "vitest";
import { WON_PER_M } from "../../parts";
import { bought, mine, named, removed } from "../../testing/plans";
import { reviewBlock } from "./confirm";
import { bankNow, pendingHit } from "./costs";
import { PICTURE_PLAN, RULES, SQUAD } from "./fixtures";
import { arrange } from "./lineup";
import { add, EMPTY_PLAN, emptySlots, moves, remove, restore, slotHolding, transfersMade, undoSwap, type Plan } from "./plan";
import type { SquadSlot } from "../../rift";

describe("removing and restoring", () => {
  test("a swap undone puts its sold player back in one step, and leaves the slot being filled", () => {
    const plan: Plan = { sold: { flex: named("Kingen"), bot: null, sup: null }, replacing: "sup" };
    expect(undoSwap(SQUAD, plan, "flex", RULES)).toEqual({ plan: { sold: { bot: null, sup: null }, replacing: "sup" }, toast: "Siwoo restored" });
  });

  test("removing a player empties his slot, makes it the one the list fills, and says so", () => {
    expect(remove(SQUAD, EMPTY_PLAN, "flex")).toEqual({ plan: { sold: { flex: null }, replacing: "flex" }, toast: "Siwoo removed" });
  });

  test("removing a bought player empties the slot again, naming him", () => {
    expect(remove(SQUAD, PICTURE_PLAN, "flex")).toEqual({ plan: { sold: { flex: null }, replacing: "flex" }, toast: "Kingen removed" });
  });

  test("restoring puts the sold player back and moves the list to the next empty slot", () => {
    const step = restore(SQUAD, removed("top", "bot"), "top", RULES);
    expect(step.toast).toBe("Zeus restored");
    expect(step.plan).toEqual({ sold: { bot: null }, replacing: "bot" });
  });

  test("selling a player and buying him back cancels out: no transfer, no hit, his old price kept", () => {
    const flex = SQUAD.find((p) => p.slot === "flex")!;
    const back = { ...flex, priceWon: flex.priceWon + WON_PER_M };
    const plan = add(SQUAD, removed("flex"), back, RULES).plan;
    expect(transfersMade(SQUAD, plan)).toBe(0);
    expect(pendingHit(RULES, transfersMade(SQUAD, plan))).toBe(0);
    expect(bankNow(SQUAD, plan, RULES.bank)).toBe(RULES.bank);
  });

  test("buying back the player just sold says he is restored, never added, since no transfer is made", () => {
    const flex = SQUAD.find((p) => p.slot === "flex")!;
    expect(add(SQUAD, removed("flex"), flex, RULES).toast).toBe("Siwoo restored");
  });
});

describe("↺ is refused as a + is, when the squad could then never be confirmed", () => {
  test("no Support left: Faker and Delight sold, Clozer bought in Delight's place, then ↺ on Faker; ↺ on Delight is fine", () => {
    const noSupport = bought(removed("mid", "sup"), "Clozer");
    expect(restore(SQUAD, noSupport, "mid", RULES)).toEqual({ plan: noSupport, toast: "You'd have no Support", refused: true });
    const midBought = bought(removed("sup", "mid"), "Clozer");
    expect(restore(SQUAD, midBought, "sup", RULES)).toEqual({ plan: { sold: { mid: named("Clozer") }, replacing: null }, toast: "Delight restored" });
  });

  test("his team at the cap with the ones bought since", () => {
    const plan = bought(removed("jng", "flex"), "Chovy");
    expect(plan.sold.jng).toBeNull();
    expect(restore(SQUAD, plan, "jng", RULES)).toEqual({ plan, toast: "Max 2 from GEN", refused: true });
  });

  test("never before a buy: a squad over the cap, which keeps its players (spec/01), can be put back as it was", () => {
    const over = { ...RULES, teamCap: 1 };
    expect(restore(SQUAD, removed("jng"), "jng", over)).toEqual({ plan: EMPTY_PLAN, toast: "Canyon restored" });
  });
});

describe("buying a sold player back with more than one slot sold: he returns to his own (spec/03, Undoing a transfer)", () => {
  const buyBack = (plan: Plan, name: string) => add(SQUAD, plan, mine(name), RULES);
  /** Siwoo and Zeus sold, Kingen bought into Zeus's slot, Siwoo's still open. */
  const kingenAtTop = bought(removed("flex", "top"), "Kingen");

  test("into the slot being filled or not, two bought back are no transfers, whatever the list asks for them", () => {
    const dearer = { ...mine("Zeus"), priceWon: mine("Zeus").priceWon + WON_PER_M };
    const one = add(SQUAD, removed("top", "flex"), dearer, RULES);
    expect(one).toEqual({ plan: { sold: { flex: null }, replacing: "flex" }, toast: "Zeus restored" });
    const both = buyBack(one.plan, "Siwoo").plan;
    expect(both).toEqual(EMPTY_PLAN);
    expect([transfersMade(SQUAD, both), bankNow(SQUAD, both, RULES.bank)]).toEqual([0, RULES.bank]);
  });

  test("a buy in his slot moves to the open one, so only that buy is a transfer", () => {
    expect(kingenAtTop.sold.top?.name).toBe("Kingen");
    const step = buyBack(kingenAtTop, "Zeus");
    expect(step).toEqual({ plan: { sold: { flex: named("Kingen") }, replacing: null }, toast: "Zeus restored" });
    expect(transfersMade(SQUAD, step.plan)).toBe(1);
  });

  test("with a third slot still open, the list moves on to it", () => {
    const step = buyBack(bought(removed("flex", "bench1", "top"), "Kingen"), "Zeus");
    expect(step.plan).toEqual({ sold: { flex: named("Kingen"), bench1: null }, replacing: "bench1" });
  });

  test("a buy in his slot that fits no open one stays, and he is refused", () => {
    const plan = bought(removed("coach", "top"), "Kingen");
    expect(buyBack(plan, "Zeus")).toEqual({ plan, toast: "Sell a player first", refused: true });
  });

  test("he is still refused when he would leave a role empty or pass the team cap", () => {
    const noBot = bought(removed("bot", "flex"), "Clozer");
    expect(buyBack(noBot, "Siwoo")).toEqual({ plan: noBot, toast: "You'd have no Bot", refused: true });
    const capped = bought(removed("jng", "flex"), "Chovy");
    expect(buyBack(capped, "Canyon")).toEqual({ plan: capped, toast: "Max 2 from GEN", refused: true });
  });
});

describe("several transfers in one go", () => {
  test("each + fills an empty slot, then the list moves on to the next one", () => {
    const one = add(SQUAD, removed("top", "flex"), named("Kingen"), RULES);
    expect(one.toast).toBe("Kingen added");
    expect(one.plan).toEqual({ sold: { top: null, flex: named("Kingen") }, replacing: "top" });
    const two = bought(one.plan, "DuDu");
    expect([two.replacing, transfersMade(SQUAD, two), emptySlots(two)]).toEqual([null, 2, 0]);
  });

  test("any role for any role: a Mid bought for a Top, the Top who started takes the Top slot", () => {
    const plan = bought(removed("top"), "Clozer");
    expect(reviewBlock(SQUAD, plan, RULES)).toBeUndefined();
    const lineup = arrange(SQUAD, plan);
    expect([lineup.top.name, lineup.flex.name, lineup.mid.name]).toEqual(["Siwoo", "Clozer", "Faker"]);
  });

  test("arranged as the server arranges it: of two new Junglers, the one bought for the Flex starts at Jungle, not the bench's (Craig, 23 Dec 2026)", () => {
    const plan: Plan = { sold: { jng: named("ShowMaker"), flex: named("Oner"), bench1: named("Lucid") }, replacing: null };
    const lineup = arrange(SQUAD, plan);
    expect([lineup.jng.name, lineup.flex.name, lineup.bench1.name]).toEqual(["Oner", "ShowMaker", "Lucid"]);
  });

  describe("of two new Junglers both bought for starters, the one bought first starts (spec/03, Craig 23 Dec 2026)", () => {
    // A Top on the bench: Siwoo there, Cuzz at the Flex.
    const squad = SQUAD.map((p) => (p.name === "Siwoo" ? { ...p, slot: "bench2" as const } : p.name === "Cuzz" ? { ...p, slot: "flex" as const } : p));
    const sell = (plan: Plan, ...slots: SquadSlot[]) => slots.reduce((p, slot) => remove(squad, p, slot).plan, plan);
    const buy = (plan: Plan, ...who: string[]) =>
      who.reduce((p, name) => {
        const step = add(squad, p, named(name), RULES);
        if (step.refused) throw new Error(step.toast);
        return step.plan;
      }, plan);
    const sent = (plan: Plan) => moves(squad, plan).map((m) => [m.out.name, m.in?.name]);

    test("Oner into the Mid's place, then Lucid into the Top's: Oner starts at Jungle, Lucid sits on the bench", () => {
      const plan = buy(sell(buy(sell(EMPTY_PLAN, "jng", "mid"), "Oner"), "top"), "Lucid", "Clozer");
      const lineup = arrange(squad, plan);
      expect([lineup.jng.name, lineup.top.name, lineup.mid.name, lineup.bench2.name]).toEqual(["Oner", "Siwoo", "Clozer", "Lucid"]);
      expect(sent(plan)).toEqual([["Faker", "Oner"], ["Zeus", "Lucid"], ["Canyon", "Clozer"]]);
    });

    test("Lucid into the Top's place first, then Oner into the Mid's: Lucid starts at Jungle, Oner sits on the bench", () => {
      const plan = buy(sell(buy(sell(EMPTY_PLAN, "top"), "Lucid"), "jng", "mid"), "Oner", "Clozer");
      const lineup = arrange(squad, plan);
      expect([lineup.jng.name, lineup.top.name, lineup.mid.name, lineup.bench2.name]).toEqual(["Lucid", "Siwoo", "Clozer", "Oner"]);
      expect(sent(plan)).toEqual([["Zeus", "Lucid"], ["Faker", "Oner"], ["Canyon", "Clozer"]]);
    });
  });

  test("a buy that would leave a role empty is refused, with why", () => {
    const plan = removed("bot");
    expect(add(SQUAD, plan, named("Clozer"), RULES)).toEqual({ plan, toast: "You'd have no Bot", refused: true });
    const made = add(SQUAD, plan, named("Hype"), RULES);
    expect([made.toast, made.refused]).toEqual(["Hype added", undefined]);
  });

  test("with two of a squad's only roles out, one buy of another role is refused, the second open slot can't fill both", () => {
    expect(add(SQUAD, removed("bot", "sup"), named("Clozer"), RULES).toast).toBe("You'd have no Bot");
    expect(add(SQUAD, removed("bot", "flex"), named("Clozer"), RULES).toast).toBe("Clozer added");
  });

  describe("a role's minimum is the season's (spec/01, The squad): with two Mids, Faker and Bdd, the least", () => {
    const twoMids = { ...RULES, minPerRole: { ...RULES.minPerRole, mid: 2 } };

    test("Faker sold for a Jungler is refused, saying the minimum, never that no Mid is left; a Mid is fine", () => {
      const plan = removed("mid");
      expect(add(SQUAD, plan, named("Lucid"), twoMids)).toEqual({ plan, toast: "Min 2 Mids", refused: true });
      expect(add(SQUAD, plan, named("Clozer"), twoMids).toast).toBe("Clozer added");
    });

    test("with a second slot open the Jungler can come first, the Mid still to buy", () => {
      expect(add(SQUAD, removed("mid", "flex"), named("Lucid"), twoMids).toast).toBe("Lucid added");
    });

    test("↺ on a non-Mid is refused too, once the Mids are short", () => {
      const plan = bought(removed("top", "mid"), "Lucid");
      expect(plan.sold).toEqual({ top: null, mid: named("Lucid") });
      expect(restore(SQUAD, plan, "top", twoMids)).toEqual({ plan, toast: "Min 2 Mids", refused: true });
    });

    test("with a minimum of one, as the season's data has it, Faker sold for a Jungler is fine", () => {
      expect(add(SQUAD, removed("mid"), named("Lucid"), RULES).toast).toBe("Lucid added");
    });
  });

  test("a third from one team is refused, with the cap and the team", () => {
    expect(add(SQUAD, removed("top"), named("Chovy"), RULES)).toMatchObject({ toast: "Max 2 from GEN", refused: true });
  });

  test("with no open slot he fits, the + says to sell a player first (spec/12, Before anyone is sold)", () => {
    expect(add(SQUAD, EMPTY_PLAN, named("DuDu"), RULES)).toEqual({ plan: EMPTY_PLAN, toast: "Sell a player first", refused: true });
    expect(add(SQUAD, removed("top"), named("Ryu"), RULES)).toMatchObject({ toast: "One coach only. Sell your coach first", refused: true });
  });

  test("over the budget is allowed while choosing and stops the confirm, the bank below zero", () => {
    const plan = bought(removed("flex"), "Aiming");
    expect(bankNow(SQUAD, plan, RULES.bank)).toBeLessThan(0);
    expect(reviewBlock(SQUAD, plan, RULES)).toBe("Over budget");
  });

  test("a squad a move put over the cap can't confirm until a swap brings that team back, but under Limitless can (spec/01, The coach)", () => {
    // Bdd moves to T1: with kkOma and Faker, 3 from T1.
    const over = SQUAD.map((p) => (p.name === "Bdd" ? { ...p, team: "T1" } : p));
    const unrelated: Plan = { sold: { flex: named("Kingen") }, replacing: null };
    expect(reviewBlock(over, unrelated, RULES)).toBe("Max 2 from T1");
    expect(reviewBlock(over, { ...unrelated, sold: { ...unrelated.sold, bench1: named("Clozer") } }, RULES)).toBeUndefined();
    expect(reviewBlock(over, unrelated, { ...RULES, teamCap: Infinity })).toBeUndefined();
  });

  test("Review and confirm is off with no changes or players still to buy (approved/transfers/, What binds 4)", () => {
    expect(reviewBlock(SQUAD, EMPTY_PLAN, RULES)).toBe("No changes");
    expect(reviewBlock(SQUAD, removed("top"), RULES)).toBe("1 player to buy");
    expect(reviewBlock(SQUAD, removed("top", "flex"), RULES)).toBe("2 players to buy");
    expect(reviewBlock(SQUAD, PICTURE_PLAN, RULES)).toBeUndefined();
  });
});

test("a player stands in a slot while he is one of the nine; a sold one in none", () => {
  expect(slotHolding(SQUAD, PICTURE_PLAN, named("Kingen").id)).toBe("flex");
  expect(slotHolding(SQUAD, PICTURE_PLAN, SQUAD.find((p) => p.name === "Siwoo")!.id)).toBeUndefined();
});
