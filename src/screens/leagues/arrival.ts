// A line the screen shows once it next mounts. `/leagues` and `/leagues/$leagueId` each mount the
// screen, so a league deleted under you says so after the move to your leagues (spec/08).

let kept: string | undefined;

/** Keeps `line` for the screen's next mount. */
export const noteOnArrival = (line: string) => {
  kept = line;
};

/** The line kept for this mount, once: none after. */
export function takeNote(): string | undefined {
  const line = kept;
  kept = undefined;
  return line;
}
