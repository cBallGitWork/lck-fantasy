// @vitest-environment node
// Standings on a phone keeps the columns that fit with no sideways scroll (docs/design/approved/lck-hub/README.md, What binds 5).
import { expect, test, vi } from "vitest";
import { html, plain } from "../../testing/render";
import { Standings } from "./StandingsTab";
import type { StandingsGroup } from "./types";
import { STANDINGS_HEADS as HEADS } from "./words";

const screen = vi.hoisted(() => ({ phone: true }));
vi.mock("../../parts/util/usePhone", () => ({ usePhone: () => screen.phone, useWrapped: () => screen.phone }));

const GROUP: StandingsGroup = { name: "Baron Group", rows: [{ team: "T1", won: 4, lost: 1, setsWon: 9, setsLost: 4, last5: ["W", "W", "L", "W", "W"] }] };
/** Each column's head, in order, the rank's having none. */
const heads = () => [...html(<Standings groups={[GROUP]} />).matchAll(/<th[^>]*>(.*?)<\/th>/g)].map(([, head = ""]) => plain(head)).filter(Boolean);

test("a phone's Standings leaves out games won, games lost and Win %; a desk's has every column", () => {
  screen.phone = true;
  expect(heads()).toEqual([HEADS.team, HEADS.won, HEADS.lost, HEADS.diff, HEADS.last5]);
  screen.phone = false;
  expect(heads()).toEqual(Object.values(HEADS));
});
