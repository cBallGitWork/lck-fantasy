// What Price changes draws, from the server's moves (server.ts) or the made-up ones (fixtures.ts).
import type { PersonRole } from "../../rift";

/** One player's or coach's price move, in m. */
export interface PriceMove {
  id: string;
  name: string;
  /** His team's code. */
  team: string;
  role: PersonRole;
  wasM: number;
  nowM: number;
  /** Owned as Stats shows it; null before the first deadline is counted. */
  ownedPct: number | null;
  /** One of your own players. */
  mine: boolean;
}

/** One week's new prices: when they were set, then the rises and falls, in any order (the page sorts them). */
export interface PriceWeek {
  week: number;
  /** When the prices were set, your time; absent before the first move. */
  set?: { local: string };
  rises: PriceMove[];
  falls: PriceMove[];
}
