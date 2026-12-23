import { CLOSED_REGION } from "../../../shared/region";
import { SIGNED_IN } from "../../fixtures/week3";
import { NoSuchPage } from "../../parts";
import { PATHS, tabTitle } from "../../paths";
import { WORDS } from "./words";

/** What the page says: that its region isn't open where the address names one this site doesn't open, else that there is no such page. */
const TITLE = CLOSED_REGION === undefined ? WORDS.title : WORDS.closed(CLOSED_REGION);

/** The tab's title on a wrong address: `No such page · Flol`. */
export const NOT_FOUND_TITLE = tabTitle(TITLE);

/** Any address no route takes, such as `/nope`: the normal frame, one line and the way Home, as a missing series (spec/12, Series page). */
export function NotFoundScreen() {
  return <NoSuchPage screen="not-found" account={SIGNED_IN} title={TITLE} go={{ to: PATHS.home }} word={WORDS.home} />;
}
