import type { ReactNode } from "react";
import { teamName } from "../../fixtures/week3";
import { regionTeams } from "../../parts";
import { capName, nameLength } from "../../../shared/names";
import { counter } from "./settings";
import { countOf, WORDS } from "./words";

// Settings' form pieces (docs/design/approved/settings/, What binds 4 to 8).

/** A small padlock, before a locked field's line. */
function Padlock() {
  return (
    <svg className="settings__padlock" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="7" width="10" height="7.5" fill="currentColor" />
    </svg>
  );
}

/**
 * A field: a ruled row, its label at the left in capitals and its value or control starting on one line to its right;
 * on a phone the label over the control. `locked` puts the padlock and its line under the label.
 */
export function Row({ label, locked = false, children }: { label: string; locked?: boolean; children: ReactNode }) {
  return (
    <div className="settings__row">
      <div className="settings__name">
        <span className="settings__label display-face">{label}</span>
        {locked && (
          <span className="settings__lock">
            <Padlock />
            {WORDS.locked}
          </span>
        )}
      </div>
      <div className="settings__control">{children}</div>
    </div>
  );
}

/** The team's name: a tinted strip with a heavy rule under it, capped at `max` characters, the season's name cap, its
 *  count at the strip's right end; on a phone the count sits under the strip's right corner. */
export function CappedInput({ label, value, max, onChange }: { label: string; value: string; max: number; onChange: (value: string) => void }) {
  return (
    <span className="settings__field">
      <input className="settings__field-text" aria-label={label} value={value} onChange={(e) => onChange(capName(e.target.value, max))} />
      <span className="settings__count num" role="img" aria-label={countOf(nameLength(value), max)}>
        {counter(value, max)}
      </span>
    </span>
  );
}

/** A list keeps the team name's width; on a phone it takes the row's. */
export function Pick({ children }: { children: ReactNode }) {
  return <div className="settings__pick">{children}</div>;
}

/** A locked choice is its one value: its mark (the team's crest, the country's flag), then its name. */
export function Value({ mark, children }: { mark: ReactNode; children: ReactNode }) {
  return (
    <div className="settings__value">
      <span className="settings__mark">{mark}</span>
      <span>{children}</span>
    </div>
  );
}

/** The favourite team's choices: the region's teams, each by its full name. */
export const TEAM_OPTIONS = regionTeams.map((code) => ({ value: code, label: teamName(code) }));
