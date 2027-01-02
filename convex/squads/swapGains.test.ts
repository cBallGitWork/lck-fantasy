import { expect, test } from "vitest";
import { byPick, chovy, faker, ruler, showmaker, validSquad, withStarter } from "./squads.fixture";
import type { Pick, ScoringPick } from "./squad";
import { swapGains } from "./swapGains";

const POINTS = byPick([[chovy, 4], [faker, 10], [showmaker, 3], [ruler, 2]]);

/** The fixture's starters with `mid` in the mid slot. */
const withMid = (mid: Pick): ScoringPick[] => withStarter(validSquad(), "mid", mid).starters;

test("a player in who counted gains his points less the player out's: Chovy → Faker, +6 (spec/14)", () => {
  expect(swapGains([{ out: chovy, in: faker }], withMid(faker), POINTS)).toEqual([6]);
});

test("a player in who sat on the bench adds nothing; the player out still counts against him", () => {
  expect(swapGains([{ out: chovy, in: faker }], withMid(showmaker), POINTS)).toEqual([-4]);
});

test("a player bought and sold again before the deadline is worth nothing either way, so the two swaps make the one they came to", () => {
  expect(swapGains([{ out: chovy, in: faker }, { out: faker, in: showmaker }], withMid(showmaker), POINTS)).toEqual([-4, 3]);
});

test("a player sold and bought back gains nothing in all", () => {
  const back = swapGains([{ out: chovy, in: faker }, { out: faker, in: chovy }], withMid(chovy), POINTS);
  expect(back).toEqual([-4, 4]);
});
