import { useAnnounce, useDevState, useSignIn } from "../../parts";
import { DRAFT } from "./fixtures";
import type { SettingsTab, SettingsValues } from "./rules";
import { SettingsPage } from "./SettingsPage";
import { WORDS } from "./words";

/**
 * The Settings route, on the picture's made-up data until the backend (#42) feeds it, opening with nothing
 * changed. `?state=` opens a picture, in dev: the Team, Display or Emails tab with its unsaved banner, Account,
 * or the Delete account sheet.
 */
export function SettingsScreen() {
  const dev = useDevState<{ firstTab: SettingsTab; draft?: SettingsValues; deleting?: true }>({
    settings: { firstTab: "Team", draft: DRAFT },
    display: { firstTab: "Display", draft: DRAFT },
    emails: { firstTab: "Emails", draft: DRAFT },
    account: { firstTab: "Account" },
    delete: { firstTab: "Account", deleting: true },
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
