// The LCK's 2025 as data/lck/2025 holds it (Oracle's Elixir's rows): the sim's first prices run on it.
// Kept out of convex/, as oe2026.ts is, so the 4 MB file never rides in a Convex module.
import fileText from "../../data/lck/2025/oe-2025-lck.csv?raw";
import { oeGames, parseOeCsv } from "../../convex/feeds/oraclesElixir";

export const OE_2025_GAMES = oeGames(parseOeCsv(fileText), "LCK");
