// @vitest-environment node
import { describe, expect, test } from "vitest";
import type { SquadSettings } from "../../../convex/squads/squad";
import { PLAYERS, RULES } from "./fixtures";
import { add, EMPTY_SQUAD, saveBlock, type GuestPlayer } from "./pick";

describe("a role's minimum is the season's (spec/01, The squad): with two Mids the least", () => {
  const twoMids: SquadSettings = { ...RULES.squad, minPerRole: { ...RULES.squad.minPerRole, mid: 2 } };
  const tops = PLAYERS.filter((p) => p.role === "top").filter((p, i, all) => all.findIndex((q) => q.team === p.team) === i);
  const chovy = PLAYERS.find((p) => p.name === "Chovy")!;
  const picked = (settings: SquadSettings, ...who: GuestPlayer[]) =>
    who.reduce((squad, one) => {
      const done = add(squad, one, settings);
      if ("refused" in done) throw new Error(done.refused);
      return done.squad;
    }, EMPTY_SQUAD);
  // Three Tops: the Top slot, the Flex and bench 1, so one place is left for the second Mid.
  const threeTops = picked(twoMids, ...tops.slice(0, 3));

  test("a fourth Top into the last open place is refused, saying the minimum; a Mid is fine", () => {
    expect(add(threeTops, tops[3]!, twoMids)).toEqual({ refused: "Min 2 Mids" });
    expect(add(threeTops, chovy, twoMids)).toMatchObject({ news: "Chovy added" });
  });

  test("Save team says so where a kept squad can't reach it", () => {
    const fourTops = picked(RULES.squad, ...tops.slice(0, 4));
    expect(saveBlock(fourTops, PLAYERS, { ...RULES, squad: twoMids })).toBe("Min 2 Mids");
  });

  test("with a minimum of one, as the season's data has it, the fourth Top is fine", () => {
    expect(add(threeTops, tops[3]!, RULES.squad)).toMatchObject({ news: `${tops[3]!.name} added` });
  });
});
