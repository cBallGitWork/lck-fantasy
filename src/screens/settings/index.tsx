import { NeedsTeam, useDevState, useSignIn } from "../../parts";
import { DRAFT, OTHER_TEAM } from "./fixtures";
import { NoTeamSettings, ServerSettings } from "./ServerSettings";
import { Settings } from "./SettingsForm";
import type { Deleting, SettingsTab, SettingsValues } from "./settings";

export { Settings } from "./SettingsForm";

/**
 * The Settings route: the manager's own settings from the server, for anyone with a team, the Account part alone for
 * anyone signed in without one, and the picture's made-up
 * data without Convex, opening with nothing changed.
 */
export function SettingsScreen() {
  if (!import.meta.env.VITE_CONVEX_URL) return <MadeUpSettings />;
  return (
    <NeedsTeam page="settings" noTeam={<NoTeamSettings />}>
      <ServerSettings />
    </NeedsTeam>
  );
}

/**
 * Without Convex: the picture's made-up data, a save lasting until a reload. `?state=` opens a picture, in dev: the
 * Team, Display or Emails tab with its unsaved banner (`emails-on` offers the emails, as once they are sent), Account, or the Delete account sheet; `both`, `delete-team` and
 * `delete-both` are Account and its two sheets for a manager with a team in the other region too; `no-team` and
 * `no-team-delete` are the Account part and its sheet for someone signed in with no team.
 */
function MadeUpSettings() {
  const dev = useDevState<{ firstTab: SettingsTab; draft?: SettingsValues; deleting?: Deleting; otherTeam?: string; noTeam?: boolean; emailsSent?: boolean }>({
    settings: { firstTab: "Team", draft: DRAFT },
    display: { firstTab: "Display", draft: DRAFT },
    emails: { firstTab: "Emails", draft: DRAFT },
    "emails-on": { firstTab: "Emails", draft: DRAFT, emailsSent: true },
    account: { firstTab: "Account" },
    delete: { firstTab: "Account", deleting: "account" },
    both: { firstTab: "Account", otherTeam: OTHER_TEAM },
    "delete-team": { firstTab: "Account", otherTeam: OTHER_TEAM, deleting: "team" },
    "delete-both": { firstTab: "Account", otherTeam: OTHER_TEAM, deleting: "account" },
    "no-team": { firstTab: "Account", noTeam: true },
    "no-team-delete": { firstTab: "Account", noTeam: true, deleting: "account" },
  });
  const { signedIn, signOut } = useSignIn();
  return <Settings {...dev} {...(signedIn ? { onSignOut: signOut } : {})} />;
}
