import type { Squad } from "../../../convex/squads/squad";
import { COMPETITION_ID } from "./fixtures";
import { forgetGuestSquad, readGuestSquad, withStorage } from "./guestSquad";
import { EMPTY_SQUAD } from "./rules";

/** The squad this browser kept, or none; a kept squad that can't be read is said, then forgotten (spec/09). */
export const keptSquad = (): Squad =>
  withStorage((storage) => {
    const kept = readGuestSquad(storage, COMPETITION_ID);
    if (kept.kept === "squad") return kept.squad;
    if (kept.kept === "unreadable") {
      console.error(`The kept guest squad couldn't be read (${kept.reason}); starting empty.`);
      forgetGuestSquad(storage);
    }
    return EMPTY_SQUAD;
  }, EMPTY_SQUAD);
