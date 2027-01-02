import type { ReactNode } from "react";
import { teamName } from "../../fixtures/week3";
import { regionTeams, Time, type TeamOption } from "../../parts";
import { WORDS } from "./words";

// Settings' small pieces (docs/design/approved/settings/, What binds).

/** A small padlock, said `says`. */
const Padlock = ({ says }: { says: string }) => (
  <svg className="settings__padlock" viewBox="0 0 16 16" role="img" aria-label={says}>
    <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <rect x="3" y="7" width="10" height="7.5" fill="currentColor" />
  </svg>
);

/** The eye before the link to what others see. */
export const Eye = () => (
  <svg className="settings__eye" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" strokeWidth="2.2" />
    <circle cx="12" cy="12" r="3" fill="currentColor" />
  </svg>
);

/** A locked choice on the team's head: its mark (the country's flag), its name, then the padlock. */
export const Held = ({ mark, children }: { mark?: ReactNode; children: ReactNode }) => (
  <p className="settings__held-one">
    {mark}
    <span>{children}</span>
    <Padlock says={WORDS.locked} />
  </p>
);

/** A choice's name, then the padlock and when it locks, in the manager's time. */
export const LockLabel = ({ id, at, children }: { id: string; at: { local: string }; children: ReactNode }) => (
  <p className="settings__label">
    <span id={id} className="caps-label">
      {children}
    </span>
    <span className="settings__locks">
      <Padlock says={WORDS.locks} />
      <Time {...at} />
    </span>
  </p>
);

/** An email address, broken before its `@` where it takes two lines. */
export const Email = ({ address }: { address: string }) => {
  const at = address.lastIndexOf("@");
  return (
    <span className="settings__email">
      {address.slice(0, at)}
      <wbr />
      {address.slice(at)}
    </span>
  );
};

/** A ruled row: what it is at the left, its value or key at the right. */
export const Row = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="settings__row">
    <span className="settings__row-label">{label}</span>
    {children}
  </div>
);

/** The favourite team's choices: the region's teams, each by its full name. */
export const TEAM_OPTIONS: TeamOption[] = regionTeams.map((code) => ({ value: code, code, label: teamName(code) }));
