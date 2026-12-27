import { useRouter } from "@tanstack/react-router";
import { addressOf, outOfRegion, PATHS, type Go } from "../../paths";
import { stepsToOpener } from "./trail";

/** Back to the page that opened this one, whichever it was: a card's ✕ (plate.md, Modal) and a page's `‹ Back` (Craig, 26 Dec 2026).
 *  Steps taken on the page itself, such as a week of Price changes, are passed over. A card opened from a link, with no earlier
 *  Flol page, goes to the Stats list (spec/12, The player card; Craig, 8 Dec 2026). A page with a fixed page behind it (Compare over
 *  a card, Stats behind Price changes) names it as `behind`: opened from a link, it gives its place in history to that page. */
export function useBackToOpener(behind?: Go): () => void {
  const router = useRouter();
  return () => {
    const { pathname, state } = router.history.location;
    const steps = router.history.canGoBack() ? stepsToOpener(state.__TSR_index, outOfRegion(pathname)) : 0;
    if (steps > 0) router.history.go(-steps);
    else if (behind) router.history.replace(addressOf(behind));
    else router.history.push(addressOf({ to: PATHS.stats }));
  };
}
