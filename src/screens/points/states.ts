// Points' approved states that its plain route doesn't reach (docs/design/approved/points/), made from a week's own
// data: opened in dev by `?state=` (src/app/devStates.ts) and read by the tests.

import { DOUBLE_CAPTAIN_MULTIPLIER, HIT_POINTS } from "../../fixtures/competition";
import type { PointsData, PointsPlayer, PointsStarter } from "./types";

type State = (data: PointsData) => Partial<PointsData>;

/** A week with no team saved for its split: only its Killers are left. */
const missed: State = ({ yourWeek }) => ({ total: 0, starters: [], bench: [], yourWeek: yourWeek.filter(({ label }) => label === "Killer"), hit: undefined, live: undefined });

/** The Flex had no game, so the last bench player stands in his slot and he takes that place on the bench (What binds 29). */
const sub: State = ({ starters, bench }) => {
  const flex = starters.find(({ slot }) => slot === "flex");
  const comesOn = bench.at(-1);
  if (!flex || !comesOn || comesOn.role === "coach") throw new Error("This week has no Flex or no bench player to come on");
  const on: PointsStarter = { ...comesOn, slot: flex.slot, plays: comesOn.role, counts: true, autoSub: true };
  const replaced: PointsPlayer = { name: flex.name, team: flex.team, role: flex.role, cardId: flex.cardId, points: undefined, satOut: true, counts: false, autoSub: true, series: [] };
  return { starters: starters.map((one) => (one === flex ? on : one)), bench: [...bench.slice(0, -1), replaced] };
};

/** Double Captain's week: a second Captain beside the first, both at the buff's times (What binds 30). */
const double: State = ({ starters }) => {
  const by = DOUBLE_CAPTAIN_MULTIPLIER;
  const second = starters.find(({ slot }) => slot === "jng");
  return {
    starters: starters.map((one) => {
      const before = one.captain?.before ?? one.points;
      if ((!one.captain && one !== second) || before === undefined) return one;
      return { ...one, mark: "C", points: before * by, captain: { before, by, average: starters.find(({ captain }) => captain)?.captain?.average ?? null } };
    }),
  };
};

/** The Captain's team plays a third series (What binds 30). */
const three: State = ({ starters }) => ({
  starters: starters.map((one) => {
    const [first] = one.series;
    return one.captain && first ? { ...one, series: [...one.series, { ...first, id: `${first.id}-third`, day: "Sun" }] } : one;
  }),
});

/** An extra transfer's points came off the week (What binds 30). */
const hit: State = () => ({ hit: { points: HIT_POINTS, transfers: 1 } });

export const STATES = { missed, sub, double, three, hit };
