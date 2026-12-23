import { useId, type ReactNode } from "react";
import { TEAMS } from "../../fixtures/week3";
import {
  Deadline,
  HangulBanner,
  MainAction,
  OutlinedKey,
  PageFrame,
  PageHead,
  Placeholder,
  plainOptions,
  ProviderMark,
  Select,
  TabPanel,
  Tabs,
  Tag,
  timeIn,
  ViewToggle,
} from "../../parts";
import { KOREAN } from "../../../shared/region";
import { CappedInput, LegalNames, Row, TEAM_OPTIONS } from "./form";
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
import "./settings.css";
import { browserZoneLabel, changeLine, deleteTeam, fromProvider, hoursBefore, sentTo, TAB_NAMES, THEME_NAMES, WORDS } from "./words";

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
  account: Account;
  /** The first deadline has passed: favourite team and country no longer change. */
  locked: boolean;
  /** The season's cap on the team name and the banner (spec/12). */
  nameMax: number;
  /** The next deadline, as an instant. */
  deadlineAt: string;
  /** How many hours before a deadline the reminder email goes. */
  reminderHours: number;
  browserZone: string;
  zones: string[];
  countries: string[];
  onSignOut: () => void;
  onDownload: () => void;
  onDelete: (deleting: Deleting) => void;
  /** This region's name, as the team key reads it: `LCK`. */
  region: string;
  /** The manager's team in the other region: Account then offers deleting this region's team alone (spec/12). */
  otherTeam?: string;
}

/** Settings: the head, the four tabs, the chosen tab, the save bar while anything is unsaved, then the foot. */
export function SettingsPage(props: SettingsProps) {
  const { tab, onTab, saved, draft, changed, onReset, onSave } = props;
  const dirty = dirtyTabs(changed);
  const tabLabel = (t: SettingsTab) => (dirty.has(t) ? `${TAB_NAMES[t]}${WORDS.dirtyMark}` : TAB_NAMES[t]);
  const tabsId = useId();
  return (
    <PageFrame screen="settings" account={saved.teamName}>
      <PageHead title={WORDS.title} hangul={WORDS.hangul} />
      <Tabs
        id={tabsId}
        label={WORDS.tabs}
        tabs={TABS}
        nameOf={tabLabel}
        chosen={tab}
        onChoose={onTab}
      />
      <TabPanel id={tabsId} className="settings__column">
        {tab === "Team" && <TeamTab {...props} />}
        {tab === "Display" && <DisplayTab {...props} />}
        {tab === "Emails" && <EmailsTab {...props} />}
        {tab === "Account" && <AccountTab {...props} />}
      </TabPanel>
      {changed.length > 0 && (
        <div className="settings__save-bar">
          <span className="settings__save-line">{changeLine(changed)}</span>
          <button type="button" className="settings__text-key key-bare" onClick={onReset}>
            {WORDS.reset}
          </button>
          {/* A blank team name keeps Save grey, as sign-up's Save team. */}
          <MainAction saves disabledReason={canSave(changed, draft) ? undefined : ""} onClick={onSave}>
            {WORDS.save}
          </MainAction>
        </div>
      )}
      <LegalFoot />
    </PageFrame>
  );
}

/** Your team's banner as Profile shows it, redrawn as you type: the hangul in the favourite team's colours and the team name (favourite team and country are the rows below). */
function Banner({ values }: { values: SettingsValues }) {
  return (
    <div className="settings__banner">
      {values.banner ? (
        <HangulBanner hangul={values.banner} team={values.favouriteTeam} className="settings__banner-hangul" />
      ) : (
        <span className="settings__banner-hangul settings__banner-hangul--empty" lang="ko">
          {WORDS.emptyBanner}
        </span>
      )}
      <b className="settings__banner-name">{values.teamName}</b>
    </div>
  );
}

function Locked({ children }: { children: ReactNode }) {
  return (
    <span className="settings__locked">
      <b className="settings__locked-value">{children}</b>
      <Tag>{WORDS.locked}</Tag>
    </span>
  );
}

/** Team: name, hangul banner and its preview (none in the LEC, spec/16), favourite team, country. */
function TeamTab({ draft, onChange, locked, nameMax, countries }: SettingsProps) {
  return (
    <section>
      <Row label={WORDS.teamName}>
        <CappedInput label={WORDS.teamName} value={draft.teamName} max={nameMax} onChange={(teamName) => onChange({ teamName })} />
      </Row>
      {KOREAN && (
        <Row label={WORDS.banner} note={WORDS.optional}>
          <CappedInput label={WORDS.banner} value={draft.banner} max={nameMax} onChange={(banner) => onChange({ banner })} />
          <Banner values={draft} />
        </Row>
      )}
      <Row label={WORDS.favouriteTeam}>
        {locked ? (
          <Locked>{TEAMS[draft.favouriteTeam]}</Locked>
        ) : (
          <Select label={WORDS.favouriteTeam} value={draft.favouriteTeam} options={TEAM_OPTIONS} onChange={(favouriteTeam) => onChange({ favouriteTeam })} />
        )}
      </Row>
      <Row label={WORDS.country}>
        {locked ? (
          <Locked>{draft.country}</Locked>
        ) : (
          <Select label={WORDS.country} value={draft.country} options={plainOptions(countries)} onChange={(country) => onChange({ country })} />
        )}
      </Row>
    </section>
  );
}

/** Display: time zone, with the next deadline in it; theme. */
function DisplayTab({ draft, onChange, browserZone, zones, deadlineAt }: SettingsProps) {
  const zoneOptions = [{ value: BROWSER, label: browserZoneLabel(browserZone) }, ...plainOptions(zones)];
  const deadline = timeIn(deadlineAt, zoneOf(draft.timeZone, browserZone));
  return (
    <section>
      <Row label={WORDS.timeZone}>
        <Select label={WORDS.timeZone} value={draft.timeZone} options={zoneOptions} onChange={(timeZone) => onChange({ timeZone })} />
        <p className="settings__sub quiet">
          <Deadline {...deadline} />
        </p>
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

/** Emails: the deadline reminder and the weekly recap, and the address they go to. */
function EmailsTab({ draft, onChange, account, reminderHours }: SettingsProps) {
  return (
    <section>
      <OnOffRow label={WORDS.deadlineReminder} when={hoursBefore(reminderHours)} on={draft.deadlineReminder} onChoose={(deadlineReminder) => onChange({ deadlineReminder })} />
      <OnOffRow label={WORDS.weeklyRecap} when={WORDS.recapWhen} on={draft.weeklyRecap} onChoose={(weeklyRecap) => onChange({ weeklyRecap })} />
      <p className="settings__sub quiet settings__sent-to">{sentTo(account.email)}</p>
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
              <span className="quiet">{fromProvider(account.provider)}</span>
            </span>
            <OutlinedKey onClick={onSignOut}>{WORDS.signOut}</OutlinedKey>
          </span>
        </Row>
        <Row label={WORDS.public}>
          <p className="settings__public">{WORDS.publicList}</p>
        </Row>
        <Row label={WORDS.yourData}>
          <OutlinedKey onClick={onDownload}>{WORDS.download}</OutlinedKey>
        </Row>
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

function LegalFoot() {
  return (
    <div className="settings__foot quiet">
      <LegalNames />
      <Placeholder word={WORDS.privacyEmail} />
    </div>
  );
}
