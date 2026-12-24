// Test-only: the LCK's 2027 season file on the made-up LCK the screens and the tests share
// (src/fixtures/prices.json), so a test's squads of Chovy, Zeus and BuLLDoG stay priced however the
// formula prices the real 2027 (#23). Its name's two dots keep it out of the deployment.
import { LCK_2027, type SeasonFile } from "./season";
import madeUp from "../../src/fixtures/prices.json";

/** data/lck/season-2027.json with the made-up first prices and no price line. */
export const MADE_UP_2027: SeasonFile = { ...LCK_2027, prices: madeUp.prices as SeasonFile["prices"], priceLines: undefined };

/** The LCK's 2027 season as a call names it. */
export const LCK = { competition: LCK_2027.competition.name, year: LCK_2027.year };
