import { useRef, useState } from "react";
import { browserZone, LeaveGuard, LeaveSheet, SAVED_NEWS, Toast, useAnnounce, useDevState, useSignIn } from "../../parts";
import { DeleteSheet } from "./DeleteSheet";
import { REGION } from "../../../shared/region";
import { ACCOUNT, COUNTRIES, DEADLINE_AT, DELETE_ROWS, DRAFT, LOCKED, NAME_MAX, OTHER_TEAM_NAME, REMINDER_HOURS, SAVED, ZONES } from "./fixtures";
import {
  canSave,
  changedFields,
  keepTheme,
  keptTheme,
  type Account,
  type DeleteRow,
  type Deleting,
  type SettingsTab,
  type SettingsValues,
} from "./settings";
import { SettingsPage } from "./SettingsPage";
import { WORDS } from "./words";

const DATA_FILE = "flol-data.json";

/** What is saved, the theme as this browser keeps it. */
const savedHere = (): SettingsValues => ({ ...SAVED, theme: keptTheme() });

/** Until the backend (#42) feeds an action, using it warns rather than doing nothing. */
const notConnected = (action: string) => () => console.warn(`Settings: ${action} is not connected to the backend yet (#42)`);

/** Saves the manager's data as a JSON file at once; until #42 it holds settings and account only. */
function saveJson(data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = DATA_FILE;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * The Settings route, on the picture's made-up data until the backend (#42) feeds it, opening with nothing
 * changed. `?state=` opens a picture, in dev: the Team, Display or Emails tab with its unsaved banner, Account,
 * or the Delete account sheet; `both`, `delete-team` and `delete-both` are Account and its two sheets for a
 * manager with a team in the other region too.
 */
export function SettingsScreen() {
  const dev = useDevState<{ firstTab: SettingsTab; draft?: SettingsValues; deleting?: Deleting; otherTeamName?: string }>({
    settings: { firstTab: "Team", draft: DRAFT },
    display: { firstTab: "Display", draft: DRAFT },
    emails: { firstTab: "Emails", draft: DRAFT },
    account: { firstTab: "Account" },
    delete: { firstTab: "Account", deleting: "account" },
    both: { firstTab: "Account", otherTeamName: OTHER_TEAM_NAME },
    "delete-team": { firstTab: "Account", otherTeamName: OTHER_TEAM_NAME, deleting: "team" },
    "delete-both": { firstTab: "Account", otherTeamName: OTHER_TEAM_NAME, deleting: "account" },
  });
  const { signedIn, signOut } = useSignIn();
  return <Settings {...dev} {...(signedIn ? { onSignOut: signOut } : {})} />;
}

/** Settings (docs/design/approved/settings/), holding the draft (the saved settings, unless given) until Save; the backend saves, signs out and deletes for real. */
export function Settings({
  saved: savedAtStart,
  draft: draftAtStart,
  account = ACCOUNT,
  locked = LOCKED,
  nameMax = NAME_MAX,
  deadlineAt = DEADLINE_AT,
  reminderHours = REMINDER_HOURS,
  browserZone: zoneAtStart,
  zones = ZONES,
  countries = COUNTRIES,
  deleteRows = DELETE_ROWS,
  firstTab = "Team",
  deleting: deletingAtStart = null,
  region = REGION.name,
  otherTeamName,
  signingOut: signingOutAtStart = false,
  onSave = notConnected("Save"),
  onSignOut = notConnected("Sign out"),
  onDeleteAccount = notConnected("Delete account"),
  onDeleteTeam = notConnected("Delete team"),
}: {
  saved?: SettingsValues;
  draft?: SettingsValues;
  account?: Account;
  locked?: boolean;
  nameMax?: number;
  deadlineAt?: string;
  reminderHours?: number;
  browserZone?: string;
  zones?: string[];
  countries?: readonly string[];
  deleteRows?: DeleteRow[];
  firstTab?: SettingsTab;
  /** The Delete sheet opens at once, for the account or this region's team. */
  deleting?: Deleting | null;
  /** This region's name: `LCK`. */
  region?: string;
  /** The manager's team in the other region, if they have one (spec/12: delete one region's team or the whole account). */
  otherTeamName?: string;
  /** "Leave without saving?" opens at once, as Sign out with changes unsaved opens it. */
  signingOut?: boolean;
  onSave?: (values: SettingsValues) => void;
  /** Rejects when it fails: the page then says so and keeps what isn't saved. */
  onSignOut?: () => void | Promise<void>;
  onDeleteAccount?: () => void;
  onDeleteTeam?: () => void;
}) {
  const [tab, setTab] = useState<SettingsTab>(firstTab);
  const [saved, setSaved] = useState(() => savedAtStart ?? savedHere());
  const announce = useAnnounce();
  const [draft, setDraft] = useState(draftAtStart ?? saved);
  const [zone] = useState(() => zoneAtStart ?? browserZone());
  const [deleting, setDeleting] = useState(deletingAtStart);
  const [signingOut, setSigningOut] = useState(signingOutAtStart);
  /** Sign outs that failed, while the toast says so; 0 shows none. */
  const [signOutsFailed, setSignOutsFailed] = useState(0);
  const changed = changedFields(saved, draft);
  const unsaved = changed.length > 0;
  const download = () => saveJson({ settings: saved, account });
  // Leave has asked already, so the guard lets the move Sign out starts go while it runs. With nothing
  // unsaved nobody was asked, so the guard stays: a change made while a slow Sign out runs still asks.
  const letGo = useRef(false);
  const signOut = async () => {
    letGo.current = unsaved;
    setSigningOut(false);
    try {
      await onSignOut();
      setDraft(saved);
    } catch (error) {
      console.error("Sign out failed:", error);
      setSignOutsFailed((failed) => failed + 1);
    } finally {
      letGo.current = false;
    }
  };
  return (
    <>
      <SettingsPage
        tab={tab}
        onTab={setTab}
        saved={saved}
        draft={draft}
        changed={changed}
        onChange={(patch) => setDraft({ ...draft, ...patch })}
        onReset={() => setDraft(saved)}
        onSave={() => {
          if (!canSave(changed, draft)) return;
          setSaved(draft);
          keepTheme(draft.theme);
          onSave(draft);
          announce(SAVED_NEWS);
        }}
        account={account}
        locked={locked}
        nameMax={nameMax}
        deadlineAt={deadlineAt}
        reminderHours={reminderHours}
        browserZone={zone}
        zones={zones}
        countries={countries}
        onSignOut={unsaved ? () => setSigningOut(true) : () => void signOut()}
        onDownload={download}
        onDelete={setDeleting}
        region={region}
        {...(otherTeamName !== undefined ? { otherTeamName } : {})}
      />
      {deleting && (
        <DeleteSheet
          deleting={deleting}
          teamName={saved.teamName}
          {...(otherTeamName !== undefined ? { otherTeamName } : {})}
          region={region}
          rows={deleteRows}
          onBack={() => setDeleting(null)}
          onDelete={deleting === "team" ? onDeleteTeam : onDeleteAccount}
          onDownload={download}
        />
      )}
      {signingOut && <LeaveSheet onStay={() => setSigningOut(false)} onLeave={() => void signOut()} />}
      <LeaveGuard unsaved={unsaved} letGo={letGo} />
      {signOutsFailed > 0 && <Toast message={WORDS.signOutFailed} n={signOutsFailed} onDone={() => setSignOutsFailed(0)} />}
    </>
  );
}
