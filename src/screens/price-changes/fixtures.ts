// Price changes' made-up data (docs/design/approved/price-changes/page.html): the moves made at the
// Week 3 deadline, as Week 4's prices. The new prices, teams and owned % are the Stats list's
// (statsOf); `mine` marks the players in Baron Steal FC's squad (PICK_TEAM_SQUAD).

import { MY_PLAYERS, playerId, statsOf, WEEK3_DEADLINE } from "../../fixtures/week3";
import { mToWon, WON_PER_M } from "../../parts";
import type { PriceMove, PriceWeek } from "./types";

/** A price's move, in m (spec/02: 0.1 to 0.3); the new price, team, role and owned % are the Stats list's. */
const move = (name: string, by: number): PriceMove => {
  const { team, role, priceM, ownedPct } = statsOf(name);
  return { id: playerId(name), name, team, role, wasM: (mToWon(priceM) - mToWon(by)) / WON_PER_M, nowM: priceM, ownedPct, mine: MY_PLAYERS.has(name) };
};

/** Week 4's prices, set at the Week 3 deadline (page.html). */
export const WEEK4_PRICES: PriceWeek = {
  week: 4,
  set: { local: `${WEEK3_DEADLINE.date} ${WEEK3_DEADLINE.time}` },
  rises: [
    move("Faker", 0.2),
    move("Chovy", 0.2),
    move("Peyz", 0.2),
    move("Siwoo", 0.2),
    move("BuLLDoG", 0.2),
    move("Lucid", 0.3),
    move("Kingen", 0.1),
    move("Ssong", 0.1),
    move("Hype", 0.1),
  ],
  falls: [
    move("Gumayusi", -0.2),
    move("Aiming", -0.2),
    move("ShowMaker", -0.2),
    move("Doran", -0.2),
    move("DuDu", -0.1),
    move("Clear", -0.1),
    move("DanDy", -0.1),
    move("Edgar", -0.1),
  ],
};

/** Week 3, before the first move: both lists read `No moves yet` (the picture's README). */
export const WEEK3_PRICES: PriceWeek = { week: 3, rises: [], falls: [] };

/** The weeks ‹ › step through, by week number. */
export const PRICE_WEEKS: ReadonlyMap<number, PriceWeek> = new Map([WEEK3_PRICES, WEEK4_PRICES].map((w) => [w.week, w]));
