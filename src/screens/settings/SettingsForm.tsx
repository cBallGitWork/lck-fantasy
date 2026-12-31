import { useRef, useState } from "react";
import { browserZone, knownZones, LeaveGuard, LeaveSheet, SAVED_NEWS, Toast, useAddressTab, useAnnounce, type SaveOutcome } from "../../parts";
import { DeleteSheet } from "./DeleteSheet";
import { REGION } from "../../../shared/region";
import { ACCOUNT, COUNTRIES, DEADLINE_AT, DELETE_ROWS, LOCKED, NAME_MAX, REMINDER_HOURS, SAVED } from "./fixtures";
import {
  canSave,
  changedFields,
  keepTheme,
  keptTheme,
  MANAGER_EMAILS_SENT,
  rebased,
  TABS,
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

/** Without Convex, a save is kept until a reload. */
const savedHereOnly = async (): Promise<SaveOutcome> => ({ saved: true });

/** Saves the manager's data as a JSON file at once. */
function saveJson(data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = DATA_FILE;
  link.click();
  URL.revokeObjectURL(url);
}

/** Settings (docs/design/approved/settings/), holding the draft (the saved settings, unless given) until Save, which
 *  says Saved only once `onSave` has; the backend saves, signs out and deletes for real. */
export function Settings({
  saved: savedAtStart,
  draft: draftAtStart,
  account = ACCOUNT,
  locked = LOCKED,
  countryLocked = locked,
  nameMax = NAME_MAX,
  deadlineAt = DEADLINE_AT,
  reminderHours = REMINDER_HOURS,
  emailsSent = MANAGER_EMAILS_SENT,
  browserZone: zoneAtStart,
  zones = knownZones(),
  countries = COUNTRIES,
  deleteRows = DELETE_ROWS,
  firstTab = "Team",
  deleting: deletingAtStart = null,
  region = REGION.name,
  otherTeam,
  signingOut: signingOutAtStart = false,
  noTeam = false,
  elsewhere,
  onSave = savedHereOnly,
  onSignOut = notConnected("Sign out"),
  onDeleteAccount = notConnected("Delete account"),
  onDeleteTeam = notConnected("Delete team"),
  dataOf,
}: {
  saved?: SettingsValues;
  draft?: SettingsValues;
  account?: Account;
  /** The favourite team's first deadline has passed. */
  locked?: boolean;
  /** The country's has: the earliest of the manager's teams', as the country is the account's (spec/16). */
  countryLocked?: boolean;
  nameMax?: number;
  /** The next deadline; null once every one has passed. */
  deadlineAt?: string | null;
  reminderHours?: number;
  /** Flol sends the reminder and recap: the Emails tab offers them. */
  emailsSent?: boolean;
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
  otherTeam?: string;
  /** "Leave without saving?" opens at once, as Sign out with changes unsaved opens it. */
  signingOut?: boolean;
  /** Signed in with no team here: the Account part alone, with no tabs and no save bar; with no team anywhere, nothing
   *  to download and a Delete sheet listing the sign-in alone (Craig, 29 Dec 2026, #1170). */
  noTeam?: boolean;
  /** With `noTeam`, the account's teams in other regions: Download my data shows, and the Delete sheet names them
   *  and lists `deleteRows`, as Delete account erases them too (#1243). */
  elsewhere?: readonly string[];
  /** Saved, or the line saying why not. */
  onSave?: (values: SettingsValues) => Promise<SaveOutcome>;
  /** Rejects when it fails: the page then says so and keeps what isn't saved. */
  onSignOut?: () => void | Promise<void>;
  /** Each rejects when it fails: the page then says so, and nothing is deleted. */
  onDeleteAccount?: () => void | Promise<void>;
  onDeleteTeam?: () => void | Promise<void>;
  /** What Download my data saves: the server's six parts (spec/12). Left out without Convex, where the file holds the
   *  made-up settings and account. Rejects when it fails: the page then says so and saves no file. */
  dataOf?: () => Promise<unknown>;
}) {
  const [tab, setTab] = useAddressTab<SettingsTab>(TABS, firstTab);
  const [saved, setSaved] = useState(() => savedAtStart ?? savedHere());
  const announce = useAnnounce();
  const [draft, setDraft] = useState(draftAtStart ?? saved);
  /** The saved settings as last given. When the server's change under the open page, as from another device or an
   *  admin, the page takes them and the draft takes each one not edited here, so Save sends back only edits (#1293). */
  const [given, setGiven] = useState(savedAtStart);
  if (savedAtStart !== undefined && given !== undefined && changedFields(given, savedAtStart).length > 0) {
    setGiven(savedAtStart);
    setSaved(savedAtStart);
    setDraft(rebased(saved, savedAtStart, draft));
  }
  const [zone] = useState(() => zoneAtStart ?? browserZone());
  const [deleting, setDeleting] = useState(deletingAtStart);
  const [signingOut, setSigningOut] = useState(signingOutAtStart);
  /** Sign outs that failed, while the toast says so; 0 shows none. */
  const [signOutsFailed, setSignOutsFailed] = useState(0);
  /** Deletes that failed, while the toast says so; 0 shows none. */
  const [deletesFailed, setDeletesFailed] = useState(0);
  /** Downloads that failed, while the toast says so; 0 shows none. */
  const [downloadsFailed, setDownloadsFailed] = useState(0);
  /** A delete is on its way: another press sends nothing. */
  const removing = useRef(false);
  /** Why the last save was refused, said until the draft it was for changes. */
  const [refused, setRefused] = useState<{ draft: SettingsValues; why: string } | null>(null);
  /** A save is on its way: another press sends nothing. */
  const saving = useRef(false);
  const changed = changedFields(saved, draft);
  const unsaved = changed.length > 0;
  /** No team anywhere: nothing to download, and the sign-in alone to delete. */
  const nothing = noTeam && elsewhere === undefined;
  const download = async () => {
    try {
      saveJson(dataOf === undefined ? { settings: saved, account } : await dataOf());
    } catch (error) {
      console.error("Download my data failed:", error);
      setDownloadsFailed((failed) => failed + 1);
    }
  };
  const save = async () => {
    if (!canSave(changed, draft) || saving.current) return;
    saving.current = true;
    const sent = draft;
    const outcome = await onSave(sent).finally(() => (saving.current = false));
    if ("refused" in outcome) return setRefused({ draft: sent, why: outcome.refused });
    setRefused(null);
    setSaved(sent);
    keepTheme(sent.theme);
    announce(SAVED_NEWS);
  };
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
  const remove = async (erase: () => void | Promise<void>) => {
    if (removing.current) return;
    removing.current = true;
    try {
      await erase();
    } catch (error) {
      console.error("Delete failed:", error);
      setDeletesFailed((failed) => failed + 1);
    } finally {
      removing.current = false;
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
        onSave={() => void save()}
        {...(refused?.draft === draft && { refused: refused.why })}
        account={account}
        locked={locked}
        countryLocked={countryLocked}
        nameMax={nameMax}
        deadlineAt={deadlineAt}
        reminderHours={reminderHours}
        emailsSent={emailsSent}
        browserZone={zone}
        zones={zones}
        countries={countries}
        onSignOut={unsaved ? () => setSigningOut(true) : () => void signOut()}
        {...(!nothing && { onDownload: () => void download() })}
        onDelete={setDeleting}
        region={region}
        noTeam={noTeam}
        {...(otherTeam !== undefined ? { otherTeam } : {})}
      />
      {deleting && (
        <DeleteSheet
          deleting={deleting}
          team={noTeam ? null : saved.teamName}
          {...(otherTeam !== undefined ? { otherTeam } : {})}
          {...(noTeam && elsewhere !== undefined && { elsewhere })}
          region={region}
          rows={nothing ? [{ what: WORDS.signInAndEmail }] : deleteRows}
          onBack={() => setDeleting(null)}
          onDelete={() => void remove(deleting === "team" ? onDeleteTeam : onDeleteAccount)}
          {...(!nothing && { onDownload: () => void download() })}
        />
      )}
      {signingOut && <LeaveSheet onStay={() => setSigningOut(false)} onLeave={() => void signOut()} />}
      <LeaveGuard unsaved={unsaved} letGo={letGo} />
      {signOutsFailed > 0 && <Toast message={WORDS.signOutFailed} n={signOutsFailed} onDone={() => setSignOutsFailed(0)} />}
      {deletesFailed > 0 && <Toast message={WORDS.deleteFailed} n={deletesFailed} onDone={() => setDeletesFailed(0)} />}
      {downloadsFailed > 0 && <Toast message={WORDS.downloadFailed} n={downloadsFailed} onDone={() => setDownloadsFailed(0)} />}
    </>
  );
}
