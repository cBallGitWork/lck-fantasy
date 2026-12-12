import { useRouter } from "@tanstack/react-router";
import { PATHS, pathTo } from "../../paths";

/** A page drawn over the page that opened it (a card): ✕ goes back to that page, whichever it was (plate.md, Modal). A card opened
 *  from a link, with no earlier Flol page, goes to the Stats list (spec/12, The player card; Craig, 8 Dec 2026). */
export function useBackToOpener(): () => void {
  const router = useRouter();
  return () => {
    if (router.history.canGoBack()) router.history.back();
    else router.history.push(pathTo({ to: PATHS.stats }));
  };
}
