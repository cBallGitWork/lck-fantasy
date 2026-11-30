// The LCK's 2025 as data/lck/2025 holds it (Oracle's Elixir's rows): the sim's Split 1 prices are
// priced on it (spec/15, The replay). Kept out of convex/, as oe2026.ts is.
import fileText from "../../data/lck/2025/oe-2025-lck.csv?raw";
import { oeGames, parseOeCsv } from "../../convex/feeds/oraclesElixir";

export const OE_2025_GAMES = oeGames(parseOeCsv(fileText), "LCK");
