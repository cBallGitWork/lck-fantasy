import type { ReactNode } from "react";
import { contrast } from "../../theme/contrast";
import { color } from "../../theme/tokens";
import { cx } from "../util/cx";
import { kitUrl } from "./Kit";
import "./ShirtTile.css";
import { teamColour } from "./TeamBar";

/** The least contrast with a tile at which the white line round a shirt still shows: under it, as on DK's near-white, the line is dark.
 *  The two LEC yellows are just over it, and keep the white line Craig approved on them. */
const WHITE_LINE_SHOWS = 1.15;

/** Whether a tile of this colour is too pale for the white line, so its shirt takes the dark one (plate.md, Rules 7). */
export const takesDarkLine = (tile: string) => contrast(tile, color.shirtLine) < WHITE_LINE_SHOWS;

/** The one cut every shirt is drawn on (`data/<region>/shirts/`): the body, its two sleeves, and the collar's rise over the neck. */
export const SHIRT_CUT =
  "M37 12 Q49 18 61 12 L75 16 L73.5 40 L74 91 Q49 96 25 91 L25.5 40 L23 16 Z M37 12 L23 15.5 Q12.5 20 5 39 L17 47 L25.5 38 Z M61 12 L75 15.5 Q84.5 20 90.5 37 L80.5 44.5 L73.5 37 Z M36 11.6 Q49 7.8 62 11.6 Z";

/** A shirt with the line round it: two strokes of its cut behind the picture, as a filter's shadows cost paint time on a list of fifty. */
function LinedShirt({ src }: { src: string }) {
  return (
    <span className="shirt-tile__shirt">
      <svg className="shirt-tile__cut" viewBox="0 0 100 100" aria-hidden="true">
        <path className="shirt-tile__line" d={SHIRT_CUT} />
        <path className="shirt-tile__hair" d={SHIRT_CUT} />
      </svg>
      <img className="shirt-tile__picture" src={src} alt="" />
    </span>
  );
}

/**
 * A team's shirt on a solid tile of the team's colour, at full strength (plate.md, The look), a white line round the
 * shirt cut to its own shape, dark where the tile is near white. `slot` is a starter's tile, as wide as its slot; `row` the small tile of a bench row and the
 * warning bar, `big` a step bigger for a row that leads its list (Live's players in the series); `card` the square one that leads the short player card; `head` the one that leads a player's week on Points, `face` a side's in Compare, `cell` as big as its cell (the landing page's nine), `week` a starter's in a week on the Rift, on a phone with no colour behind it (WeekRift.tsx), `wall` a team's in the playoffs pop-up's row of teams, as wide as its place in the row, `three` one of the shirts there that show the most from one team. `slat` one in the home page's strip, which leans on the seam's slant, the shirt upright in it. `nine` one of the sign-up windows' nine, `trade` a side's in the confirm window, `sum` one beside a name and its sum in Rules. What it is given lies over it: the Captain's C, a player's news. Unseen by a screen reader, as the
 * player's name beside it names him. `played` is a played week's (approved/profile/): a starter's tile is lower, and
 * from a narrow window down every tile is the phone row's, as its slots are rows there. `lowered`, a step back from the rest: one the tapped player can't swap with, or one already yours.
 */
export function ShirtTile({ team, size, big = false, played, lowered, className, children }: { team: string; size: "slot" | "row" | "card" | "head" | "face" | "cell" | "week" | "wall" | "three" | "slat" | "nine" | "trade" | "sum"; big?: boolean; played?: boolean; lowered?: boolean; className?: string; children?: ReactNode }) {
  const colour = teamColour(team);
  const shirt = kitUrl(team);
  return (
    <span className={cx("shirt-tile", `shirt-tile--${size}`, big && "shirt-tile--big", takesDarkLine(colour) && "shirt-tile--dark", played && "shirt-tile--played", lowered && "shirt-tile--lowered", className)} style={{ background: colour }}>
      {shirt && <LinedShirt src={shirt} />}
      {children}
    </span>
  );
}
