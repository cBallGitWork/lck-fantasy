// @vitest-environment node
import { describe, expect, test } from "vitest";
import type { SquadSettings } from "../../../convex/squads/squad";
import { PLAYERS, RULES } from "./fixtures";
import { add, EMPTY_SQUAD, pickOf, removeAt, saveBlock, type GuestPlayer } from "./pick";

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

describe("a pick with no place of his own takes the place of one who can move up (Craig, 31 Dec 2026: 8 of 9 said Squad's full)", () => {
  // No team cap, so only the places decide.
  const noCap: SquadSettings = { ...RULES.squad, teamCap: null };
  const of = (role: GuestPlayer["role"]) => PLAYERS.filter((p) => p.role === role);
  const picked = (...who: GuestPlayer[]) =>
    who.reduce((squad, one) => {
      const done = add(squad, one, noCap);
      if ("refused" in done) throw new Error(done.refused);
      return done.squad;
    }, EMPTY_SQUAD);
  const [topA, topB, topC] = of("top");
  const [jng] = of("jng");
  const [mid] = of("mid");
  const [botA, botB] = of("bot");
  const [supA, supB, supC, supD] = of("sup");
  const [coach] = of("coach");
  const add4 = (squad: typeof EMPTY_SQUAD, player: GuestPlayer) => add(squad, player, noCap, ({ id }) => PLAYERS.find((p) => pickOf(p).id === id)!.name);

  test("the first bench player of the empty role moves up, and the pick takes his bench place", () => {
    const eight = removeAt(picked(topA!, jng!, mid!, botA!, supA!, coach!, botB!, topB!, topC!), "top");
    const done = add4(eight, supB!);
    expect(done).toMatchObject({ news: `${supB!.name} added. ${topB!.name} moved to Top` });
    const { squad } = done as Extract<typeof done, { squad: unknown }>;
    expect(squad.starters.find((s) => s.slot === "top")!.pick).toEqual(pickOf(topB!));
    expect(squad.bench).toEqual([supB!, topC!].map(pickOf));
  });

  test("with none on the bench, the Flex moves up and the pick is the Flex", () => {
    const eight = removeAt(picked(topA!, jng!, mid!, botA!, supA!, coach!, topB!, supB!, botB!), "top");
    const { squad } = add4(eight, supC!) as { squad: typeof eight };
    expect(squad.starters.find((s) => s.slot === "top")!.pick).toEqual(pickOf(topB!));
    expect(squad.starters.find((s) => s.slot === "flex")!.pick).toEqual(pickOf(supC!));
    expect(squad.bench).toEqual(eight.bench);
  });

  test("where nobody can move, it says which places are left; all nine in, that the squad is full", () => {
    const nine = picked(topA!, jng!, mid!, botA!, supA!, coach!, supB!, supC!, botB!);
    expect(add4(nine, supD!)).toEqual({ refused: "Squad's full. Remove a player first" });
    const eight = removeAt(nine, "top");
    expect(add4(eight, supD!)).toEqual({ refused: "Only Top is left" });
    expect(add4(removeAt(eight, "coach"), supD!)).toEqual({ refused: "Only Top and Coach are left" });
  });
});
