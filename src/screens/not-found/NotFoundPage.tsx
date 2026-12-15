import { SIGNED_IN } from "../../fixtures/week3";
import { Empty, ArrowLink, PageFrame } from "../../parts";
import { PATHS } from "../../paths";
import { WORDS } from "./words";

/** Any address no route takes, such as `/nope`: the normal frame, one line and the way Home, as a missing series (spec/12, Series page). */
export function NotFoundPage() {
  return (
    <PageFrame screen="not-found" account={SIGNED_IN}>
      <Empty title={WORDS.title}>
        <ArrowLink go={{ to: PATHS.home }}>{WORDS.home}</ArrowLink>
      </Empty>
    </PageFrame>
  );
}
