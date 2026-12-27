// Test-only: the LCK's 2027 season file on the made-up LCK the screens and the tests share
// (src/fixtures/prices.json), so a test's squads of Chovy, Zeus and BuLLDoG stay priced however the
// formula prices the real 2027 (#23). Its name's two dots keep it out of the deployment.
import { LCK_2027, type SeasonFile } from "./season";
import { SIM_PLAN } from "./simSeason";
import madeUp from "../../src/fixtures/prices.json";

/** `data` open to sign-up from anyone, so a test's sign-up needs no invite: the closed door is invites.test.ts's. */
export const openToAll = (data: SeasonFile): SeasonFile => ({ ...data, settings: { ...data.settings, signUpOpen: true } });

/** data/lck/season-2027.json with the made-up first prices and no price line, open to all. */
export const MADE_UP_2027: SeasonFile = openToAll({ ...LCK_2027, prices: madeUp.prices as SeasonFile["prices"], priceLines: undefined });

/** The main game's two splits, with no Cup before them: a test of how Split 1 leads into Split 2. */
export const TWO_SPLITS: SeasonFile["splits"] = [{ number: 1, name: "Split 1" }, { number: 2, name: "Split 2" }];

/** The bench scoring too: an effect no season's buffs use since Craig dropped it on 24 Dec 2026, kept so it
 *  can come back as data (spec/06). */
export const BENCH_BOOST = { name: "Bench Boost", effect: "benchBoost", perSplit: 1 } as const;

/** `data` with Bench Boost among its buffs, for a test of the kept effect. */
export const withBenchBoost = (data: SeasonFile): SeasonFile => ({ ...data, settings: { ...data.settings, buffs: [BENCH_BOOST, ...data.settings.buffs] } });

/** The week's own squad with no budget or team cap: in the sim's season alone until it has played it clean (spec/06). */
export const LIMITLESS = SIM_PLAN.buffs.find((buff) => buff.effect === "limitless")!;

/** `data` with Limitless among its buffs, after its own. */
export const withLimitless = (data: SeasonFile): SeasonFile => ({ ...data, settings: { ...data.settings, buffs: [...data.settings.buffs, LIMITLESS] } });

/** The LCK's 2027 season as a call names it. */
export const LCK = { competition: LCK_2027.competition.name, year: LCK_2027.year };
