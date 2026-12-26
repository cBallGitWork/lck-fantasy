// Test-only: the LCK's 2027 season file on the made-up LCK the screens and the tests share
// (src/fixtures/prices.json), so a test's squads of Chovy, Zeus and BuLLDoG stay priced however the
// formula prices the real 2027 (#23). Its name's two dots keep it out of the deployment.
import { LCK_2027, type SeasonFile } from "./season";
import madeUp from "../../src/fixtures/prices.json";

/** data/lck/season-2027.json with the made-up first prices and no price line. */
export const MADE_UP_2027: SeasonFile = { ...LCK_2027, prices: madeUp.prices as SeasonFile["prices"], priceLines: undefined };

/** The bench scoring too: an effect no season's buffs use since Craig dropped it on 24 Dec 2026, kept so it
 *  can come back as data (spec/06). */
export const BENCH_BOOST = { name: "Bench Boost", effect: "benchBoost", perSplit: 1 } as const;

/** `data` with Bench Boost among its buffs, for a test of the kept effect. */
export const withBenchBoost = (data: SeasonFile): SeasonFile => ({ ...data, settings: { ...data.settings, buffs: [BENCH_BOOST, ...data.settings.buffs] } });

/** The week's own squad with no budget or team cap: on the server, and in a season's buffs once Transfers plays it (#754). */
export const LIMITLESS = { name: "Limitless", effect: "limitless", perSplit: 1 } as const;

/** `data` with Limitless among its buffs, after its own. */
export const withLimitless = (data: SeasonFile): SeasonFile => ({ ...data, settings: { ...data.settings, buffs: [...data.settings.buffs, LIMITLESS] } });

/** The LCK's 2027 season as a call names it. */
export const LCK = { competition: LCK_2027.competition.name, year: LCK_2027.year };
