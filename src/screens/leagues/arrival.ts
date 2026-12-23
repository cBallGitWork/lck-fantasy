// A line the screen shows once it next mounts. `/leagues` and `/leagues/$leagueId` each mount the
// screen, so a league deleted under you says so after the move to your leagues (spec/08).

import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PATHS } from "../../paths";
import { WORDS } from "./words";

let kept: string | undefined;

/** Keeps `line` for the screen's next mount. */
const noteOnArrival = (line: string) => {
  kept = line;
};

/** The line kept for this mount, once: none after. */
function takeNote(): string | undefined {
  const line = kept;
  kept = undefined;
  return line;
}

/**
 * The screen's one line in a toast, and its setter. A league deleted, even as you view it, says so and
 * gives way to your leagues (spec/08; Craig, 8 Dec 2026).
 */
export function useNote(deleted: boolean): [note: string | undefined, setNote: (note: string | undefined) => void] {
  const navigate = useNavigate();
  const [note, setNote] = useState(takeNote);
  useEffect(() => {
    if (!deleted) return;
    noteOnArrival(WORDS.leagueDeleted);
    void navigate({ to: PATHS.leagues, replace: true });
  }, [deleted, navigate]);
  return [deleted ? WORDS.leagueDeleted : note, setNote];
}
