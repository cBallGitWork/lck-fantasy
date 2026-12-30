import { describe, expect, test } from "vitest";
import type { Transfer } from "./budget";
import {
  bdd, canyon, chovy, coach, doran, faker, gumayusi, keria, ktCoach, lucid, oner, peyz, player, REGULAR_SETTINGS, ruler, showmaker, validSquad, withStarter, zeus,
} from "./squads.fixture";
import { arrangeByRole, transferProblems } from "./squadAfterTransfers";
import type { Squad, StarterSlot } from "./squad";

const starterIn = (squad: Squad, slot: StarterSlot) => squad.starters.find((s) => s.slot === slot)!.pick;

describe("a transfer of any role for any role", () => {
  test("Craig's example: sell the starting jungler for a mid; the bench jungler starts, the mid takes his bench spot", () => {
    // validSquad: Oner starts at jungle; the bench is BDD (mid), then Lucid (jungle).
    const transfers = [{ out: oner, in: faker }];
    expect(transferProblems(validSquad(), transfers, REGULAR_SETTINGS)).toEqual([]);
    const after = arrangeByRole(validSquad(), transfers);
    expect(starterIn(after, "jungle")).toBe(lucid);
    expect(after.bench).toEqual([bdd, faker]);
  });

  test("like for like, the new player takes the sold player's slot, as in FPL", () => {
    const after = arrangeByRole(validSquad(), [{ out: chovy, in: showmaker }]);
    expect(after).toEqual(withStarter(validSquad(), "mid", showmaker));
  });

  test("a bench player of any role may go for any role, in his bench spot", () => {
    const transfers = [{ out: bdd, in: peyz }];
    expect(transferProblems(validSquad(), transfers, REGULAR_SETTINGS)).toEqual([]);
    expect(arrangeByRole(validSquad(), transfers).bench).toEqual([peyz, lucid]);
  });

  test("selling the only jungler for a mid is refused: a squad keeps one of each role", () => {
    const squad: Squad = { ...validSquad(), bench: [bdd, peyz] };
    expect(transferProblems(squad, [{ out: oner, in: faker }], REGULAR_SETTINGS)).toEqual([
      { rule: "roleShort", role: "jungle", min: 1, actual: 0 },
    ]);
  });

  test("the minimum of each role comes from the settings", () => {
    const settings = { ...REGULAR_SETTINGS, minPerRole: { ...REGULAR_SETTINGS.minPerRole, mid: 2 } };
    expect(transferProblems(validSquad(), [{ out: bdd, in: peyz }], settings)).toEqual([
      { rule: "roleShort", role: "mid", min: 2, actual: 1 },
    ]);
  });

  test("with no jungler on the bench, the flex jungler moves to jungle and the new mid starts in flex", () => {
    const squad: Squad = { ...withStarter(validSquad(), "flex", canyon), bench: [bdd, peyz] };
    const after = arrangeByRole(squad, [{ out: oner, in: faker }]);
    expect(starterIn(after, "jungle")).toBe(canyon);
    expect(starterIn(after, "flex")).toBe(faker);
    expect(after.bench).toEqual([bdd, peyz]);
  });

  test("the player already starting keeps his place: the bench jungler starts before the flex jungler moves", () => {
    const squad: Squad = { ...withStarter(validSquad(), "flex", canyon), bench: [lucid, bdd] };
    const after = arrangeByRole(squad, [{ out: oner, in: faker }]);
    expect(starterIn(after, "flex")).toBe(canyon);
    expect(starterIn(after, "jungle")).toBe(lucid);
    expect(after.bench).toEqual([faker, bdd]);
  });

  test("two crossed transfers each fill the other's role slot, and the bench is left alone", () => {
    // Oner (jungle) for Faker (mid), Chovy (mid) for Canyon (jungle).
    const transfers = [{ out: oner, in: faker }, { out: chovy, in: canyon }];
    expect(transferProblems(validSquad(), transfers, REGULAR_SETTINGS)).toEqual([]);
    const after = arrangeByRole(validSquad(), transfers);
    expect(starterIn(after, "jungle")).toBe(canyon);
    expect(starterIn(after, "mid")).toBe(faker);
    expect(after.bench).toEqual([bdd, lucid]);
  });

  describe("an empty role slot takes a new player of that role before the bench, wherever he was seated", () => {
    // Lucid, the old bench jungler, never starts ahead of Canyon, the new one.
    test("a new jungler paired with a bench sale starts, the same as paired with the jungler's", () => {
      const squad: Squad = { ...validSquad(), bench: [lucid, bdd] };
      const crossed = arrangeByRole(squad, [{ out: oner, in: faker }, { out: bdd, in: canyon }]);
      expect(starterIn(crossed, "jungle")).toBe(canyon);
      expect(crossed.bench).toEqual([lucid, faker]);
      expect(arrangeByRole(squad, [{ out: oner, in: canyon }, { out: bdd, in: faker }])).toEqual(crossed);
    });

    test("a new jungler paired with the flex's sale starts, and the new mid takes the flex", () => {
      const crossed = arrangeByRole(validSquad(), [{ out: oner, in: faker }, { out: ruler, in: canyon }]);
      expect(starterIn(crossed, "jungle")).toBe(canyon);
      expect(starterIn(crossed, "flex")).toBe(faker);
      expect(crossed.bench).toEqual([bdd, lucid]);
      expect(arrangeByRole(validSquad(), [{ out: oner, in: canyon }, { out: ruler, in: faker }])).toEqual(crossed);
    });
  });

  describe("two new players of one role: the one bought for the starter starts, in any order (Craig, 23 Dec 2026)", () => {
    const cuzz = player("cuzz", "kt", "jungle");
    /** The squad after `transfers`, the same whatever order they were made in. */
    const inAnyOrder = (...transfers: Transfer[]) => {
      const after = arrangeByRole(validSquad(), transfers);
      for (const [i, first] of transfers.entries()) {
        const rest = transfers.filter((_, j) => j !== i);
        expect(arrangeByRole(validSquad(), [first, ...rest])).toEqual(after);
        expect(arrangeByRole(validSquad(), [first, ...rest.reverse()])).toEqual(after);
      }
      return after;
    };

    test("bought for the jungler himself", () => {
      const after = inAnyOrder({ out: oner, in: canyon }, { out: bdd, in: cuzz });
      expect([starterIn(after, "jungle"), after.bench]).toEqual([canyon, [cuzz, lucid]]);
    });

    test("bought for another role's starter, the jungler sold too", () => {
      const after = inAnyOrder({ out: oner, in: faker }, { out: chovy, in: canyon }, { out: bdd, in: cuzz });
      expect([starterIn(after, "jungle"), starterIn(after, "mid"), after.bench]).toEqual([canyon, faker, [cuzz, lucid]]);
    });

    test("bought for the flex, the jungler sold for a mid: he takes jungle, the mid the flex, and the bench's stays there", () => {
      const after = inAnyOrder({ out: oner, in: faker }, { out: ruler, in: canyon }, { out: bdd, in: cuzz });
      expect([starterIn(after, "jungle"), starterIn(after, "flex"), after.bench]).toEqual([canyon, faker, [cuzz, lucid]]);
    });
  });

  test("two new junglers both bought for starters, one place at jungle: the one bought first starts (Craig, 23 Dec 2026)", () => {
    const cuzz = player("cuzz", "kt", "jungle");
    const squad: Squad = { ...validSquad(), bench: [doran, lucid] };
    const [first, second, mid] = [{ out: zeus, in: canyon }, { out: chovy, in: cuzz }, { out: oner, in: faker }];
    const after = arrangeByRole(squad, [first, second, mid]);
    expect([starterIn(after, "top"), starterIn(after, "jungle"), starterIn(after, "mid"), after.bench]).toEqual([doran, canyon, faker, [cuzz, lucid]]);
    const swapped = arrangeByRole(squad, [second, first, mid]);
    expect([starterIn(swapped, "jungle"), swapped.bench]).toEqual([cuzz, [canyon, lucid]]);
  });

  describe("two new junglers both bought for starters, one bought for the jungler himself: the one bought first still starts (Craig, 23 Dec 2026)", () => {
    // The issue's case: Zeus starts at top, Oner at jungle, and Clear, a top, is on the bench.
    const cuzz = player("cuzz", "kt", "jungle");
    const clear = player("clear", "kt", "top");
    const squad: Squad = { ...validSquad(), bench: [clear, bdd] };
    const forZeus = { out: zeus, in: canyon };
    const forOner = { out: oner, in: cuzz };

    test("Zeus for Canyon, then Oner for Cuzz: Clear moves up to top, Canyon starts at jungle and Cuzz sits", () => {
      const after = arrangeByRole(squad, [forZeus, forOner]);
      expect([starterIn(after, "top"), starterIn(after, "jungle"), after.bench]).toEqual([clear, canyon, [cuzz, bdd]]);
    });

    test("Oner for Cuzz, then Zeus for Canyon: Cuzz starts at jungle and Canyon sits", () => {
      const after = arrangeByRole(squad, [forOner, forZeus]);
      expect([starterIn(after, "top"), starterIn(after, "jungle"), after.bench]).toEqual([clear, cuzz, [canyon, bdd]]);
    });

    test("one bought for the flex himself: the one bought first takes the flex", () => {
      const forRuler = { out: ruler, in: cuzz };
      const first = arrangeByRole(squad, [forZeus, forRuler]);
      expect([starterIn(first, "top"), starterIn(first, "flex"), first.bench]).toEqual([clear, canyon, [cuzz, bdd]]);
      const second = arrangeByRole(squad, [forRuler, forZeus]);
      expect([starterIn(second, "flex"), second.bench]).toEqual([cuzz, [canyon, bdd]]);
    });

    test("both start: the one bought first takes jungle and the other the flex", () => {
      const transfers = [{ out: ruler, in: cuzz }, forZeus, { out: oner, in: faker }];
      const after = arrangeByRole(squad, transfers);
      expect([starterIn(after, "top"), starterIn(after, "jungle"), starterIn(after, "flex"), after.bench]).toEqual([clear, cuzz, canyon, [faker, bdd]]);
    });
  });

  test("the coach is swapped for a coach, into the coach slot", () => {
    const transfers = [{ out: ktCoach, in: coach("dk") }];
    expect(transferProblems(validSquad(), transfers, REGULAR_SETTINGS)).toEqual([]);
    expect(starterIn(arrangeByRole(validSquad(), transfers), "coach")).toEqual(coach("dk"));
  });

  test("a coach for a player, or a player for a coach, is refused", () => {
    const transfers = [{ out: ktCoach, in: peyz }, { out: ruler, in: coach("dk") }];
    expect(transferProblems(validSquad(), transfers, REGULAR_SETTINGS)).toEqual([
      { rule: "coachForCoach", outId: "kt", inId: "peyz" },
      { rule: "coachForCoach", outId: "ruler", inId: "dk" },
    ]);
  });

  test("selling a pick not in the squad is refused", () => {
    expect(transferProblems(validSquad(), [{ out: showmaker, in: faker }], REGULAR_SETTINGS)).toEqual([
      { rule: "notInSquad", pickId: "showmaker" },
    ]);
  });

  describe("buying a player already held and not sold is refused as picked twice, from any seat (#1316)", () => {
    // validSquad: Zeus top, Oner jungle, Chovy mid, Gumayusi bot, Keria support, Ruler flex; bench BDD, Lucid.
    test.each([
      ["top", zeus, keria],
      ["jungle", oner, keria],
      ["mid", chovy, keria],
      ["bot", gumayusi, keria],
      ["support", keria, gumayusi],
      ["flex", ruler, keria],
      ["bench", bdd, keria],
    ] as const)("sold from %s", (_seat, out, pickIn) => {
      expect(transferProblems(validSquad(), [{ out, in: pickIn }], REGULAR_SETTINGS)).toEqual([
        { rule: "pickedTwice", pickId: pickIn.id },
      ]);
    });

    test("a player sold and bought back in the same confirm is not picked twice", () => {
      expect(transferProblems(validSquad(), [{ out: chovy, in: chovy }], REGULAR_SETTINGS)).toEqual([]);
      expect(transferProblems(validSquad(), [{ out: chovy, in: showmaker }, { out: bdd, in: chovy }], REGULAR_SETTINGS)).toEqual([]);
    });
  });

  test("the team cap still holds after the squad is arranged", () => {
    // T1 has Oner and Keria; a T1 top laner for Zeus makes three.
    const transfers = [{ out: zeus, in: doran }];
    expect(transferProblems(validSquad(), transfers, REGULAR_SETTINGS)).toEqual([
      { rule: "overTeamCap", teamId: "t1", cap: 2, actual: 3 },
    ]);
  });
});
