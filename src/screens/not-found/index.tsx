import { MANAGER } from "../../fixtures/competition";
import { Empty, LinkGo, PageFrame } from "../../parts";
import { PATHS, PRODUCT } from "../../paths";
import { WORDS } from "./words";

/** The tab's title on a wrong address: `No such page · Flol`. */
export const NOT_FOUND_TITLE = `${WORDS.title} · ${PRODUCT}`;

/** Any address no route takes, such as `/nope`: the normal frame, one line and the way Home, as a missing series (spec/12, Series page). */
export function NotFoundScreen() {
  return (
    <PageFrame screen="not-found" account={MANAGER.team}>
      <Empty title={WORDS.title}>
        <LinkGo go={{ to: PATHS.home }}>{WORDS.home}</LinkGo>
      </Empty>
    </PageFrame>
  );
}
