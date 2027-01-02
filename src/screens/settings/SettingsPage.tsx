import { useId, type ReactNode } from "react";
import { ArrowLink, cx, DEADLINE, Flag, MainAction, OutlinedKey, PageFrame, plainOptions, pointsOf, ProviderMark, ptsWord, SectionHead, Select, TeamHead, TeamNameBox, TeamTiles, Time, timeIn, ViewToggle, Warning } from "../../parts";
import { teamName } from "../../fixtures/week3";
import { profileGo } from "../../paths";
import { capName, nameLength } from "../../../shared/names";
import { Email, Eye, Held, LockLabel, Row, TEAM_OPTIONS } from "./form";
import { BROWSER, canSave, counter, zoneOf, type Account, type Deleting, type SettingsValues } from "./settings";
import "./saveBar.css";
import "./settings.css";
import { browserZoneLabel, changeCount, changeNames, countOf, deleteTeam, hoursBefore, sentTo, WORDS, yourTeam } from "./words";

const ON_OFF = [
  { value: "on", label: WORDS.on },
  { value: "off", label: WORDS.off },
] as const;

/** When a field stops changing, and whether it has. */
export interface Lock {
  locked: boolean;
  /** The deadline it locks at, as an instant. */
  at: string;
}

/** Settings' data from the backend, and what the manager does with it. */
interface SettingsProps {
  saved: SettingsValues;
  draft: SettingsValues;
  /** The settings the draft changes. */
  changed: (keyof SettingsValues)[];
  onChange: (patch: Partial<SettingsValues>) => void;
  onReset: () => void;
  onSave: () => void;
  /** Why the server refused the last save, until the draft changes. */
  refused?: string;
  account: Account;
  /** The team's Overall total; null before its first week. */
  points: number | null;
  /** Whose public page `Public profile ›` opens; null until it is read. */
  managerId: string | null;
  /** The favourite team's: this team's first deadline. */
  teamLock: Lock;
  /** The country's: the earliest first deadline of the manager's teams, as the country is the account's (spec/16). */
  countryLock: Lock;
  /** The season's cap on the team name (spec/12). */
  nameMax: number;
  /** The next deadline, as an instant; null once every one has passed. */
  deadlineAt: string | null;
  /** How many hours before a deadline the reminder email goes. */
  reminderHours: number;
  /** Flol sends the reminder and recap; until it does, the page says nothing of emails. */
  emailsSent: boolean;
  browserZone: string;
  zones: string[];
  countries: readonly string[];
  onSignOut: () => void;
  /** Left out with no team anywhere, which has nothing to download. */
  onDownload?: () => void;
  onDelete: (deleting: Deleting) => void;
  /** This region's name, as its head and its delete key read it: `LCK`. */
  region: string;
  /** Signed in with no team: the Account part alone, with no save bar (#1170). */
  noTeam?: boolean;
  /** The manager's team in the other region: this region's team can then be deleted alone (spec/12). */
  otherTeam?: string;
}

/**
 * Settings (docs/design/approved/settings/), one page: the word Settings over a rule the window's width; your team, its head in the favourite
 * team's colour with the name typed on it; the time zone beside the account; the delete keys last; while anything is unsaved, the save bar
 * pinned to the window's foot. It opens from the team's name in the top bar, which shows the saved name. Signed in with no team, it is the
 * Account part alone (Craig, 29 Dec 2026).
 */
export function SettingsPage(props: SettingsProps) {
  const { noTeam = false, saved, changed, refused } = props;
  const unsaved = !noTeam && changed.length > 0;
  return (
    <PageFrame screen="settings" account={noTeam ? null : saved.teamName} accountOn flush footMore={WORDS.privacyEmail} {...(unsaved && { footClassName: cx("settings__foot", refused !== undefined && "settings__foot--refused") })}>
      <header className="settings__head">
        <h1 className="settings__title">{WORDS.title}</h1>
      </header>
      <div className="page-frame__body page-frame__body--flush settings__body">
        {noTeam ? (
          <AccountPart {...props} />
        ) : (
          <>
            <TeamPart {...props} />
            <div className="settings__pair">
              <ZonePart {...props} />
              <AccountPart {...props} />
            </div>
            {props.emailsSent && <EmailsPart {...props} />}
          </>
        )}
        <DeleteKeys {...props} />
      </div>
      {unsaved && <SaveBar {...props} />}
    </PageFrame>
  );
}

/** A section on its band, named by it. */
function Part({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <SectionHead band id={id} note={note} noteClass="settings__note">
        {title}
      </SectionHead>
      {children}
    </section>
  );
}

/** Your team: what others see of it, on its head; then, until each locks, the favourite team and the country to choose. */
function TeamPart({ draft, onChange, points, managerId, teamLock, countryLock, nameMax, countries, region, browserZone }: SettingsProps) {
  const id = useId();
  const zone = zoneOf(draft.timeZone, browserZone);
  return (
    <Part
      title={yourTeam(region)}
      note={
        managerId !== null && (
          <>
            <Eye />
            <ArrowLink go={profileGo(managerId)}>{WORDS.publicProfile}</ArrowLink>
          </>
        )
      }
    >
      <TeamHead team={draft.favouriteTeam} crest="settingsCrest" className="settings__team">
        <div className="settings__facts">
          <div className="settings__naming">
            <p className="settings__name-line">
              <label htmlFor={`${id}-name`}>{WORDS.teamName}</label>
              <span className="num" role="img" aria-label={countOf(nameLength(draft.teamName), nameMax)}>
                {counter(draft.teamName, nameMax)}
              </span>
            </p>
            <TeamNameBox card id={`${id}-name`} value={draft.teamName} onChange={(name) => onChange({ teamName: capName(name, nameMax) })} />
          </div>
          <div className="settings__shown">
            {points !== null && (
              <p className="settings__points">
                <b className="display-face num">{pointsOf(points)}</b> {ptsWord(points)}
              </p>
            )}
            {(teamLock.locked || countryLock.locked) && (
              <div className="settings__held">
                {teamLock.locked && <Held>{teamName(draft.favouriteTeam)}</Held>}
                {countryLock.locked && (
                  <Held mark={<Flag country={draft.country} className="settings__flag" />}>{draft.country}</Held>
                )}
              </div>
            )}
          </div>
        </div>
      </TeamHead>
      {!teamLock.locked && (
        <div className="settings__choice">
          <LockLabel id={`${id}-team`} at={timeIn(teamLock.at, zone)}>
            {WORDS.favouriteTeam}
          </LockLabel>
          <TeamTiles teams={TEAM_OPTIONS} chosen={draft.favouriteTeam} onChoose={(favouriteTeam) => onChange({ favouriteTeam })} labelledBy={`${id}-team`} />
        </div>
      )}
      {!countryLock.locked && (
        <div className="settings__choice settings__choice--half">
          <LockLabel id={`${id}-country`} at={timeIn(countryLock.at, zone)}>
            {WORDS.country}
          </LockLabel>
          <Select bar label={WORDS.country} value={draft.country} options={plainOptions(countries)} mark={<Flag country={draft.country} className="settings__pick-flag" />} onChange={(country) => onChange({ country })} />
        </div>
      )}
    </Part>
  );
}

/** The time zone, with the next deadline in it. */
function ZonePart({ draft, onChange, browserZone, zones, deadlineAt }: SettingsProps) {
  const options = [{ value: BROWSER, label: browserZoneLabel(browserZone) }, ...plainOptions(zones)];
  return (
    <Part title={WORDS.timeZone}>
      <div className="settings__row settings__row--list">
        <Select bar label={WORDS.timeZone} value={draft.timeZone} options={options} onChange={(timeZone) => onChange({ timeZone })} />
      </div>
      {deadlineAt !== null && (
        <Row label={DEADLINE}>
          <b>
            <Time {...timeIn(deadlineAt, zoneOf(draft.timeZone, browserZone))} />
          </b>
        </Row>
      )}
    </Part>
  );
}

/** Emails: the deadline reminder and the weekly recap, and the address they go to. */
function EmailsPart({ draft, onChange, account, reminderHours }: SettingsProps) {
  const onOff = (label: string, when: string, on: boolean, onChoose: (on: boolean) => void) => (
    <Row label={label}>
      <span>{when}</span>
      <ViewToggle label={label} options={ON_OFF} chosen={on ? "on" : "off"} onChoose={(choice) => onChoose(choice === "on")} />
    </Row>
  );
  return (
    <Part title={WORDS.emails}>
      {onOff(WORDS.deadlineReminder, hoursBefore(reminderHours), draft.deadlineReminder, (deadlineReminder) => onChange({ deadlineReminder }))}
      {onOff(WORDS.weeklyRecap, WORDS.recapWhen, draft.weeklyRecap, (weeklyRecap) => onChange({ weeklyRecap }))}
      <p className="settings__row">{sentTo(account.email)}</p>
    </Part>
  );
}

/** The account: how it signs in, its email and Sign out; then Download my data. */
function AccountPart({ account, onSignOut, onDownload }: SettingsProps) {
  return (
    <Part title={WORDS.account}>
      <Row
        label={
          <>
            <ProviderMark provider={account.provider} />
            <Email address={account.email} />
          </>
        }
      >
        <OutlinedKey className="settings__key" onClick={onSignOut}>
          {WORDS.signOut}
        </OutlinedKey>
      </Row>
      {onDownload !== undefined && (
        <Row label={WORDS.yourData}>
          <OutlinedKey className="settings__key" onClick={onDownload}>
            {WORDS.download}
          </OutlinedKey>
        </Row>
      )}
    </Part>
  );
}

/** Leaving, last and apart: this region's team, for a manager with one in the other region too, then the account. */
function DeleteKeys({ onDelete, region, otherTeam }: SettingsProps) {
  return (
    <div className="settings__danger">
      {otherTeam !== undefined && (
        <OutlinedKey className="settings__key" onClick={() => onDelete("team")}>
          {deleteTeam(region)}
        </OutlinedKey>
      )}
      <OutlinedKey className="settings__key" onClick={() => onDelete("account")}>
        {WORDS.deleteAccount}
      </OutlinedKey>
    </div>
  );
}

/** The save bar, pinned to the window's foot: the changes, Save and Reset, and over them why the last save was refused. */
function SaveBar({ draft, changed, onReset, onSave, refused }: SettingsProps) {
  return (
    <div className="settings__save">
      {refused !== undefined && <Warning className="settings__save-refused">{refused}</Warning>}
      <div className="settings__save-in">
        <div className="settings__save-group">
          <span className="settings__save-line">
            <span>{changeCount(changed)}</span> <span>{changeNames(changed)}</span>
          </span>
          {/* A blank team name keeps Save grey, as sign-up's Save team. */}
          <MainAction wide sends className="settings__save-main" keyClassName="settings__save-key" disabledReason={canSave(changed, draft) ? undefined : ""} onClick={onSave}>
            {WORDS.save}
          </MainAction>
          <span className="settings__save-apart">
            <button type="button" className="settings__reset key-bare" onClick={onReset}>
              {WORDS.reset}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}
