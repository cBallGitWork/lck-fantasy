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
 * warning bar; `card` the square one that leads the short player card; `head` the one that leads a player's week on Points. What it is given lies over it: the Captain's C, a player's news. Unseen by a screen reader, as the
 * player's name beside it names him.
 */
export function ShirtTile({ team, size, className, children }: { team: string; size: "slot" | "row" | "card" | "head"; className?: string; children?: ReactNode }) {
  const colour = teamColour(team);
  const shirt = kitUrl(team);
  return (
    <span className={cx("shirt-tile", `shirt-tile--${size}`, takesPaleKeyline(colour) && "shirt-tile--pale", className)} style={{ background: colour }}>
      {shirt && <img className="shirt-tile__shirt" src={shirt} alt="" />}
      {children}
    </span>
  );
}
