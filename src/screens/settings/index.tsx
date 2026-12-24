import { useDevState, useSignIn } from "../../parts";
import { DRAFT, OTHER_TEAM } from "./fixtures";
import type { Deleting, SettingsTab, SettingsValues } from "./rules";
import { SettingsPage } from "./SettingsPage";

/**
 * The Settings route, on the picture's made-up data until the backend (#42) feeds it, opening with nothing
 * changed. `?state=` opens a picture, in dev: the Team, Display or Emails tab with its unsaved banner, Account,
 * or the Delete account sheet; `both`, `delete-team` and `delete-both` are Account and its two sheets for a
 * manager with a team in the other region too.
 */
export function SettingsScreen() {
  const dev = useDevState<{ firstTab: SettingsTab; draft?: SettingsValues; deleting?: Deleting; otherTeam?: string }>({
    settings: { firstTab: "Team", draft: DRAFT },
    display: { firstTab: "Display", draft: DRAFT },
    emails: { firstTab: "Emails", draft: DRAFT },
    account: { firstTab: "Account" },
    delete: { firstTab: "Account", deleting: "account" },
    both: { firstTab: "Account", otherTeam: OTHER_TEAM },
    "delete-team": { firstTab: "Account", otherTeam: OTHER_TEAM, deleting: "team" },
    "delete-both": { firstTab: "Account", otherTeam: OTHER_TEAM, deleting: "account" },
  });
  const { signedIn, signOut } = useSignIn();
  return <SettingsPage {...dev} {...(signedIn ? { onSignOut: signOut } : {})} />;
}
