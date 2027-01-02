import { SAMPLE_MANAGER } from "../../fixtures/week3";
import { NeedsTeam, useDevState, useSignIn } from "../../parts";
import { DRAFT, OPEN, OTHER_TEAM } from "./fixtures";
import { NoTeamSettings, ServerSettings } from "./ServerSettings";
import { Settings } from "./SettingsForm";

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
 * Without Convex: the picture's made-up data, a save lasting until a reload. `?state=` opens a picture, in dev: a name
 * typed and not saved (`settings`), a new team before its lock (`open`), the emails as once they are sent (`emails-on`), or the Delete account sheet; `both`,
 * `delete-team` and `delete-both` are the page and its two sheets for a manager with a team in the other region too; `no-team` and
 * `no-team-delete` are the Account part and its sheet for someone signed in with no team.
 */
function MadeUpSettings() {
  const dev = useDevState<Parameters<typeof Settings>[0]>({
    settings: { draft: DRAFT, otherTeam: OTHER_TEAM },
    open: { teamLock: OPEN, points: null },
    "emails-on": { emailsSent: true },
    delete: { deleting: "account" },
    both: { otherTeam: OTHER_TEAM },
    "delete-team": { otherTeam: OTHER_TEAM, deleting: "team" },
    "delete-both": { otherTeam: OTHER_TEAM, deleting: "account" },
    "no-team": { noTeam: true },
    "no-team-delete": { noTeam: true, deleting: "account" },
  });
  const { signedIn, signOut } = useSignIn();
  return <Settings managerId={SAMPLE_MANAGER.id} {...dev} {...(signedIn ? { onSignOut: signOut } : {})} />;
}
