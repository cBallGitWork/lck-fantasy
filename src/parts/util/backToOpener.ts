import { useRouter } from "@tanstack/react-router";
import { addressOf, PATHS, type Go } from "../../paths";

/** A page drawn over the page that opened it (a card): ✕ goes back to that page, whichever it was (plate.md, Modal). A card opened
 *  from a link, with no earlier Flol page, goes to the Stats list (spec/12, The player card; Craig, 8 Dec 2026).
 *  A page with a fixed page behind it (Compare over a card) names it as `behind`: opened from a link, it gives its place in history to that page. */
export function useBackToOpener(behind?: Go): () => void {
  const router = useRouter();
  return () => {
    if (router.history.canGoBack()) router.history.back();
    else if (behind) router.history.replace(addressOf(behind));
    else router.history.push(addressOf({ to: PATHS.stats }));
  };
}
