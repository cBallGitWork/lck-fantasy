// The LEC's 2025 and 2026 as data/lec holds them (Oracle's Elixir's rows): its first prices run on them
// (scripts/first-prices.mjs). Kept out of convex/, as oe2026.ts is, so the files never ride in a Convex module.
import text2025 from "../../data/lec/2025/oe-2025-lec.csv?raw";
import text2026 from "../../data/lec/2026/oe-2026-lec.csv?raw";
import { oeGames, parseOeCsv } from "../../convex/feeds/oraclesElixir";

export const OE_LEC_2025_GAMES = oeGames(parseOeCsv(text2025), "LEC");
export const OE_LEC_2026_GAMES = oeGames(parseOeCsv(text2026), "LEC");
