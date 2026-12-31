import { useId } from "react";
import {
  Crest,
  Deadline,
  Flag,
  MainAction,
  OutlinedKey,
  PageFrame,
  plainOptions,
  ProviderMark,
  Select,
  TabPanel,
  Tabs,
  timeIn,
  ViewToggle,
  Warning,
} from "../../parts";
import { teamName } from "../../fixtures/week3";
import { CappedInput, Pick, Row, TEAM_OPTIONS, Value } from "./form";
import {
  BROWSER,
  canSave,
  dirtyTabs,
  TABS,
  THEMES,
  zoneOf,
  type Account,
  type Deleting,
  type SettingsTab,
  type SettingsValues,
  type ThemeChoice,
} from "./settings";
import "./saveBar.css";
import "./settings.css";
import { browserZoneLabel, changeCount, changeNames, deleteTeam, fromProvider, hoursBefore, sentTo, TAB_NAMES, THEME_NAMES, WORDS } from "./words";

const ON_OFF = [
  { value: "on", label: WORDS.on },
  { value: "off", label: WORDS.off },
] as const;
const THEME_OPTIONS = THEMES.map((value) => ({ value, label: THEME_NAMES[value] }));

/** Settings' data from the backend, and what the manager does with it. */
interface SettingsProps {
  tab: SettingsTab;
  onTab: (tab: SettingsTab) => void;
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
  /** The first deadline has passed: the favourite team no longer changes. */
  locked: boolean;
  /** The country no longer changes: the earliest first deadline of the manager's teams has passed. */
  countryLocked: boolean;
  /** The season's cap on the team name (spec/12). */
  nameMax: number;
  /** The next deadline, as an instant; null once every one has passed. */
  deadlineAt: string | null;
  /** How many hours before a deadline the reminder email goes. */
  reminderHours: number;
  /** Flol sends the reminder and recap; until it does, the Emails tab offers neither. */
  emailsSent: boolean;
  browserZone: string;
  zones: string[];
  countries: readonly string[];
  onSignOut: () => void;
  /** Left out with no team anywhere, which has nothing to download. */
  onDownload?: () => void;
  onDelete: (deleting: Deleting) => void;
  /** This region's name, as the team key reads it: `LCK`. */
  region: string;
  /** Signed in with no team: the Account part alone, with no tabs and no save bar (#1170). */
  noTeam?: boolean;
  /** The manager's team in the other region: Account then offers deleting this region's team alone (spec/12). */
  otherTeam?: string;
}

/**
 * Settings (docs/design/approved/settings/): the word Settings over a rule the window's width, the four tabs, the chosen
 * tab's fields as ruled rows, then the foot; while anything is unsaved, the save bar pinned to the window's foot. It
 * opens from the team's name in the top bar, which carries the rule and shows the saved name. Signed in with no team,
 * it opens from the top bar's Settings key, and is the word Settings over the Account part alone (Craig, 29 Dec 2026).
 */
export function SettingsPage(props: SettingsProps) {
  return props.noTeam ? <AccountOnlyPage {...props} /> : <TabbedPage {...props} />;
}

/** Signed in with no team: the word Settings over the Account part, with no tabs and no save bar. */
function AccountOnlyPage(props: SettingsProps) {
  return (
    <PageFrame screen="settings" account={null} accountOn flush footMore={WORDS.privacyEmail}>
      <header className="settings__head">
        <h1 className="settings__title">{WORDS.title}</h1>
      </header>
      <div className="page-frame__body page-frame__body--flush">
        <AccountTab {...props} />
      </div>
    </PageFrame>
  );
}

/** A manager's Settings: the four tabs, and the save bar while anything is unsaved. */
function TabbedPage(props: SettingsProps) {
  const { tab, onTab, saved, draft, changed, onReset, onSave, refused } = props;
  const dirty = dirtyTabs(changed);
  // A tab holding an unsaved change carries a dot after its word (What binds 3).
  const tabLabel = (t: SettingsTab) => (
    <>
      {TAB_NAMES[t]}
      {dirty.has(t) && <span className="settings__dot" role="img" aria-label={WORDS.unsaved} />}
    </>
  );
  const tabsId = useId();
  return (
    <PageFrame screen="settings" account={saved.teamName} accountOn flush footMore={WORDS.privacyEmail} {...(changed.length > 0 ? { footClassName: refused === undefined ? "settings__foot" : "settings__foot settings__foot--refused" } : {})}>
      <header className="settings__head">
        <h1 className="settings__title">{WORDS.title}</h1>
      </header>
      <div className="page-frame__body page-frame__body--flush">
        <div className="settings__tabs">
          <Tabs id={tabsId} label={WORDS.tabs} tabs={TABS} nameOf={tabLabel} chosen={tab} onChoose={onTab} display />
        </div>
        <TabPanel id={tabsId}>
          {tab === "Team" && <TeamTab {...props} />}
          {tab === "Display" && <DisplayTab {...props} />}
          {tab === "Emails" && <EmailsTab {...props} />}
          {tab === "Account" && <AccountTab {...props} />}
        </TabPanel>
      </div>
      {changed.length > 0 && (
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
      )}
    </PageFrame>
  );
}

/**
 * Team: name, favourite team, country. Once `locked`, the last two are each their one value, the crest or the flag and
 * the name, with the lock line under the label; before then each is picked from a list.
 */
function TeamTab({ draft, onChange, locked, countryLocked, nameMax, countries }: SettingsProps) {
  return (
    <section>
      <Row label={WORDS.teamName}>
        <CappedInput label={WORDS.teamName} value={draft.teamName} max={nameMax} onChange={(teamName) => onChange({ teamName })} />
      </Row>
      <Row label={WORDS.favouriteTeam} locked={locked}>
        {locked ? (
          <Value mark={<Crest team={draft.favouriteTeam} size="settingsCrest" />}>{teamName(draft.favouriteTeam)}</Value>
        ) : (
          <Pick>
            <Select label={WORDS.favouriteTeam} value={draft.favouriteTeam} options={TEAM_OPTIONS} onChange={(favouriteTeam) => onChange({ favouriteTeam })} />
          </Pick>
        )}
      </Row>
      <Row label={WORDS.country} locked={countryLocked}>
        {countryLocked ? (
          <Value mark={<Flag country={draft.country} className="settings__flag" />}>{draft.country}</Value>
        ) : (
          <Pick>
            <Select label={WORDS.country} value={draft.country} options={plainOptions(countries)} onChange={(country) => onChange({ country })} />
          </Pick>
        )}
      </Row>
    </section>
  );
}

/** Display: time zone, with the next deadline in it; theme. */
function DisplayTab({ draft, onChange, browserZone, zones, deadlineAt }: SettingsProps) {
  const zoneOptions = [{ value: BROWSER, label: browserZoneLabel(browserZone) }, ...plainOptions(zones)];
  return (
    <section>
      <Row label={WORDS.timeZone}>
        <Pick>
          <Select label={WORDS.timeZone} value={draft.timeZone} options={zoneOptions} onChange={(timeZone) => onChange({ timeZone })} />
        </Pick>
        {deadlineAt !== null && (
          <p className="settings__sub">
            <Deadline {...timeIn(deadlineAt, zoneOf(draft.timeZone, browserZone))} />
          </p>
        )}
      </Row>
      <Row label={WORDS.theme}>
        <ViewToggle<ThemeChoice> label={WORDS.theme} options={THEME_OPTIONS} chosen={draft.theme} onChoose={(theme) => onChange({ theme })} />
      </Row>
    </section>
  );
}

function OnOffRow({ label, when, on, onChoose }: { label: string; when: string; on: boolean; onChoose: (on: boolean) => void }) {
  return (
    <Row label={label}>
      <span className="settings__switch">
        <span className="settings__switch-when">{when}</span>
        <ViewToggle label={label} options={ON_OFF} chosen={on ? "on" : "off"} onChoose={(choice) => onChoose(choice === "on")} />
      </span>
    </Row>
  );
}

/** Emails: the deadline reminder and the weekly recap, and the address they go to; while neither is sent, one line
 *  saying so. */
function EmailsTab({ draft, onChange, account, reminderHours, emailsSent }: SettingsProps) {
  if (!emailsSent) return <p className="settings__sent-to">{WORDS.noEmailsYet}</p>;
  return (
    <section>
      <OnOffRow label={WORDS.deadlineReminder} when={hoursBefore(reminderHours)} on={draft.deadlineReminder} onChoose={(deadlineReminder) => onChange({ deadlineReminder })} />
      <OnOffRow label={WORDS.weeklyRecap} when={WORDS.recapWhen} on={draft.weeklyRecap} onChoose={(weeklyRecap) => onChange({ weeklyRecap })} />
      <p className="settings__sent-to">{sentTo(account.email)}</p>
    </section>
  );
}

/** Account: the email and Sign out, what is public, Download my data, then Delete account, after Delete LCK team for a manager in both regions. */
function AccountTab({ account, onSignOut, onDownload, onDelete, region, otherTeam }: SettingsProps) {
  return (
    <>
      <section>
        <Row label={WORDS.email}>
          <span className="settings__acts">
            <span className="settings__email">
              <span>
                <ProviderMark provider={account.provider} />
                {account.email}
              </span>
              <span className="settings__from">{fromProvider(account.provider)}</span>
            </span>
            <OutlinedKey onClick={onSignOut}>{WORDS.signOut}</OutlinedKey>
          </span>
        </Row>
        <Row label={WORDS.public}>
          <p className="settings__public">{WORDS.publicList}</p>
        </Row>
        {onDownload !== undefined && (
          <Row label={WORDS.yourData}>
            <OutlinedKey onClick={onDownload}>{WORDS.download}</OutlinedKey>
          </Row>
        )}
      </section>
      <div className="settings__danger">
        <span className="settings__acts">
          {otherTeam !== undefined && <OutlinedKey onClick={() => onDelete("team")}>{deleteTeam(region)}</OutlinedKey>}
          <OutlinedKey onClick={() => onDelete("account")}>{WORDS.deleteAccount}</OutlinedKey>
        </span>
      </div>
    </>
  );
}
