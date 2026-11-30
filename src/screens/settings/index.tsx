import { useDevState } from "../../parts";
import { DRAFT } from "./fixtures";
import type { SettingsTab, SettingsValues } from "./rules";
import { SettingsPage } from "./SettingsPage";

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
  return <SettingsPage {...dev} />;
}
