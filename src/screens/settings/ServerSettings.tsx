import { useNavigate } from "@tanstack/react-router";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { SettingsRefusal } from "../../../convex/settings/page";
import { REGION_SEASON } from "../../../shared/region";
import { browserZone, knownZones, LoadingPage, savedOrRefused, useSignIn } from "../../parts";
import { Settings } from "./SettingsForm";
import { PATHS } from "../../paths";
import { accountOf, deleteRowsOf, refusedLine, savedOf, sentOf, zonesWith } from "./server";
import { zoneOf } from "./settings";
import { SAVE_FAILED } from "./words";

/**
 * Settings on the server (spec/12, Settings): what the manager has saved, read from the server, and Save as
 * `saveSettings`, which says Saved only once the server has; refused, the save bar says why, a write limit with when to
 * try again in the manager's zone (#650). The Delete sheet lists the manager's own rows, and its keys erase on the server. Download my data reads the six parts from the server as it is pressed.
 */
export function ServerSettings() {
  const { signedIn, signOut, managerId = null } = useSignIn();
  const mine = useQuery(api.settings.page.mySettings, signedIn ? REGION_SEASON : "skip");
  const saveSettings = useMutation(api.settings.page.saveSettings);
  const deleteTeam = useMutation(api.settings.page.deleteTeam);
  const onDeleteAccount = useDeleteAccount();
  const convex = useConvex();
  if (!mine) return <LoadingPage page="settings" />;
  const zone = browserZone();
  const saved = savedOf(mine);
  const otherTeam = mine.otherTeams[0];
  return (
    <Settings
      saved={saved}
      account={accountOf(mine)}
      points={mine.deleting.weeks?.points ?? null}
      managerId={managerId}
      teamLock={{ locked: mine.favouriteTeamLocked, at: new Date(mine.favouriteTeamLocks).toISOString() }}
      countryLock={{ locked: mine.countryLocked, at: new Date(mine.countryLocks).toISOString() }}
      nameMax={mine.nameMax}
      deadlineAt={mine.deadline === null ? null : new Date(mine.deadline).toISOString()}
      browserZone={zone}
      zones={zonesWith(knownZones(), saved.timeZone)}
      onSave={(values) =>
        savedOrRefused<SettingsRefusal>(() => saveSettings({ ...REGION_SEASON, ...sentOf(values) }), (refusal) => refusedLine(refusal, zoneOf(saved.timeZone, zone)), SAVE_FAILED)
      }
      onSignOut={signOut}
      deleteRows={deleteRowsOf(mine.deleting)}
      // With no team left here, the page goes to the front door (NeedsTeam).
      onDeleteTeam={async () => void (await deleteTeam(REGION_SEASON))}
      onDeleteAccount={onDeleteAccount}
      dataOf={() => convex.query(api.settings.page.myData, {})}
      {...(otherTeam !== undefined && { otherTeam })}
    />
  );
}

/** Settings for someone signed in with no team in the season: the Account part alone, its email from the sign-in, and
 *  Sign out and Delete account, which erases the sign-in (Craig, 29 Dec 2026, #1170). With a team in another region,
 *  which Delete account erases too, its sheet names that team and lists what goes, and Download my data shows (#1243);
 *  Delete team doesn't, as there is none here. */
export function NoTeamSettings() {
  const { signedIn, signOut } = useSignIn();
  const signedInWith = useQuery(api.settings.page.mySignIn, signedIn ? {} : "skip");
  const onDeleteAccount = useDeleteAccount();
  const convex = useConvex();
  if (!signedInWith) return <LoadingPage page="settings" />;
  const { elsewhere } = signedInWith;
  return (
    <Settings
      noTeam
      account={accountOf(signedInWith)}
      onSignOut={signOut}
      onDeleteAccount={onDeleteAccount}
      {...(elsewhere !== null && { elsewhere: elsewhere.teams, deleteRows: deleteRowsOf(elsewhere.deleting), dataOf: () => convex.query(api.settings.page.myData, {}) })}
    />
  );
}

/** Delete account on the server, then this browser signed out and sent to the front door. */
function useDeleteAccount() {
  const { signOut } = useSignIn();
  const deleteAccount = useMutation(api.settings.page.deleteAccount);
  const navigate = useNavigate();
  return async () => {
    await deleteAccount({});
    // The server has ended every session with the account; this browser's sign-in goes too.
    await signOut().catch((error: unknown) => console.error("Sign out after Delete account failed:", error));
    await navigate({ to: PATHS.home });
  };
}
