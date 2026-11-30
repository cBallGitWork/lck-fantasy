import { MANAGER } from "../../fixtures/competition";
import { Empty, LinkGo, PageFrame } from "../../parts";
import { PATHS, tabTitle } from "../../paths";
import { WORDS } from "./words";

/** The tab's title on a wrong address: `No such page · Flol`. */
export const NOT_FOUND_TITLE = tabTitle(WORDS.title);

/** Any address no route takes, such as `/nope`: the normal frame, one line and the way Home, as a missing series (spec/12, Series page). */
export function NotFoundScreen() {
  return (
    <PageFrame screen="not-found" account={MANAGER.teamName}>
      <Empty title={WORDS.title}>
        <LinkGo go={{ to: PATHS.home }}>{WORDS.home}</LinkGo>
      </Empty>
    </PageFrame>
  );
}
