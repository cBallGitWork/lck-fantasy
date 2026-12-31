import type { ReactNode } from "react";
import { contrast } from "../../theme/contrast";
import { color } from "../../theme/tokens";
import { cx } from "../util/cx";
import { kitUrl } from "./Kit";
import "./ShirtTile.css";
import { teamColour } from "./TeamBar";

/** The least contrast with a tile at which the dark line round a shirt still shows: under it, as on G2's near-black, the line is pale. */
const KEYLINE_SHOWS = 1.4;

/** Whether a tile of this colour is too dark for the dark keyline, so its shirt takes the pale one (plate.md, Rules 7). */
export const takesPaleKeyline = (tile: string, keyline: string = color.keyline) => contrast(tile, keyline) < KEYLINE_SHOWS;

/**
 * A team's shirt on a solid tile of the team's colour, at full strength (plate.md, The look), a line round the shirt
 * cut to its own shape. `slot` is a starter's tile, as wide as its slot; `row` the small tile of a bench row and the
 * warning bar, `big` a step bigger for a row that leads its list (Live's players in the series); `card` the square one that leads the short player card; `head` the one that leads a player's week on Points, `face` a side's in Compare, `stats` a player's in Series' stats, as tall as his row, `cell` as big as its cell (the landing page's nine), `week` a starter's in a week on the Rift, on a phone with no colour behind it (WeekRift.tsx), `wall` a team's in the playoffs pop-up's row of teams, as wide as its place in the row, `three` one of the shirts there that show the most from one team. `slat` one in the home page's strip, which leans on the seam's slant, the shirt upright in it. What it is given lies over it: the Captain's C, a player's news. Unseen by a screen reader, as the
 * player's name beside it names him. `played` is a played week's (approved/profile/): a starter's tile is lower, and
 * from a narrow window down every tile is the phone row's, as its slots are rows there.
 */
export function ShirtTile({ team, size, big = false, played, className, children }: { team: string; size: "slot" | "row" | "card" | "head" | "face" | "stats" | "cell" | "week" | "wall" | "three" | "slat"; big?: boolean; played?: boolean; className?: string; children?: ReactNode }) {
  const colour = teamColour(team);
  const shirt = kitUrl(team);
  return (
    <span className={cx("shirt-tile", `shirt-tile--${size}`, big && "shirt-tile--big", takesPaleKeyline(colour) && "shirt-tile--pale", played && "shirt-tile--played", className)} style={{ background: colour }}>
      {shirt && <img className="shirt-tile__shirt" src={shirt} alt="" />}
      {children}
    </span>
  );
}
