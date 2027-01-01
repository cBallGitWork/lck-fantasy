import { SIGNED_IN } from "../../fixtures/week3";
import { PRICE_WEEKS } from "./fixtures";
import { PriceWeeks } from "./PriceWeeks";
import { ServerPriceChanges } from "./ServerPriceChanges";

/** The Price changes routes, `/price-changes` and `/price-changes/$week`: the server's real moves, or the made-up
 *  weeks where there is no server, so no made-up move shows on a deployment. */
export function PriceChangesScreen() {
  if (import.meta.env.VITE_CONVEX_URL) return <ServerPriceChanges />;
  return <PriceWeeks account={SIGNED_IN} hasSquad weeks={PRICE_WEEKS} />;
}
