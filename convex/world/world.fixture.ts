// Test fixtures for the LCK's series: times, never product data.
import { MS_PER_HOUR } from "../../shared/time";

/** spec/11's 3 hours from a series' end to final, as a season's settings hold them, and in ms. */
export const SPEC_FINAL = { finalAfterHours: 3 };
export const SPEC_FINAL_AFTER_MS = SPEC_FINAL.finalAfterHours * MS_PER_HOUR;
