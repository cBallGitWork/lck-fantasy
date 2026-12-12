// Leagues the sample manager isn't in, as the backend will say of them once wired (#38): ones he can
// read by their address, another region's codes, and leagues their makers deleted. Names and codes are
// examples.

import { JOINABLE } from "./fixtures";
import type { LeagueView } from "./types";

/** Private leagues he isn't in, by id: anyone with a league's address reads its table, with no code (spec/08). */
export const READABLE: Readonly<Record<string, LeagueView>> = Object.fromEntries(JOINABLE.map(({ view }) => [view.id, { ...view, role: "visitor" }]));

/** Codes of the LEC's private leagues: Join from the LCK names the LEC (spec/08). */
export const ELSEWHERE: ReadonlyMap<string, string> = new Map([["KNPE-8WQ4", "LEC"]]);

/** Leagues their makers deleted: an address naming one says so and goes to your leagues (spec/08). */
export const DELETED: ReadonlySet<string> = new Set(["sunday-scrims"]);
