import { useAnnounce, useDevState, useSignIn } from "../../parts";
import { DRAFT, OTHER_TEAM_NAME } from "./fixtures";
import type { Deleting, SettingsTab, SettingsValues } from "./rules";
import { SettingsPage } from "./SettingsPage";
import { WORDS } from "./words";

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
  const signIn = useSignIn();
  const announce = useAnnounce();
  const signOut = () =>
    void signIn.signOut().catch((error: unknown) => {
      console.error("Sign out failed:", error);
      announce(WORDS.signOutFailed);
    });
  return <SettingsPage {...dev} {...(signIn.signedIn ? { onSignOut: signOut } : {})} />;
}
