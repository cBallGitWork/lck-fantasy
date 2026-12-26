import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { selectable } from "../util/selectable";
import { DOT, HEADS, VERSUS } from "../words";
import { Cake } from "./Cake";
import { CaptainMark } from "./CaptainMark";
import { Crest } from "./Crest";
import { Hint } from "./Hint";
import { NewsStrip, type PlayerNews } from "./NewsStrip";
import { ShirtTile } from "./ShirtTile";
import "./StarterSlot.css";
import { SwapMark } from "./SwapMark";
import { TeamBar } from "./TeamBar";

/** One of a starter's series in the week: its day and the other side's code, `Wed` `DK`. */
export interface SlotSeries {
  day: string;
  opponent: string;
}

/** Where a slot stands after a tap (approved/pick-team/, What binds 5): the tapped one, one he can swap with, or one lowered a step. */
export type SlotState = "tapped" | "swap" | "lowered";

/** Where a run-together name can break, `Show|Maker`: only a row drawn close lets it, in a slot too narrow for it. */
const NAME_BREAK = /(?<=[a-z])(?=[A-Z][a-z])/;
/** The longest name every slot holds on one line. */
const SHORT_NAME = 7;
const breakable = (name: string): ReactNode => (name.length <= SHORT_NAME ? name : name.split(NAME_BREAK).map((part, i) => (i === 0 ? part : [<wbr key={part} />, part])));

/** The small arrow that ends a row that opens (approved/points/, What binds 13): right while closed, down while open. */
const ARROW = { right: "M6 3l5 5-5 5", down: "M3 6l5 5 5-5" };

/**
 * A starter in the week's lineup (approved/home/, What binds 3 and 18). Top to bottom: his role's icon and the role;
 * his shirt on a tile of his team's colour, the gold C on the Captain's and his news across its foot; his team's bar,
 * the team's code over his name; a line for each of his series: day, `v`, the other side's crest and code. On a phone
 * it is a row: the tile, the icon, then the role, the code and name, and his series on one line, his news a tag at the
 * end of the role's line.
 *
 * Pick Team's slot is the same, `short` (approved/pick-team/, What binds 3 to 7 and 15 to 16): a lower tile
 * and `figures`, Form and price, on a line under his series. With `onSelect` it is a key;
 * after a tap its `state` frames it, frames it with the swap mark, or lowers it a step. With `benchOrder`
 * it is laid on its side, a thin row with his order first. On a phone a short slot is a short row: the role's icon,
 * the tile, three lines, and Form over price at the right. The front door's (approved/front-door/, What binds 7 and
 * 17) has his price alone and an `action`, its `×` on a quiet key, beside it; so has Transfers' (approved/transfers/,
 * What binds 2 and 20), with `marked` on one bought and not yet confirmed: an ink bar down his slot's side. Transfers'
 * is `brief` too: on a desk his week's opponents are one line, `v DK, NS`, with no crest and no day; a phone keeps the days.
 *
 * Points' slot is the short one with `total` (approved/points/, What binds 3, 6 and 13): his week's total in the
 * display face under his name, in place of his series, and at the row's right end on the bench and on a phone; `under`
 * is the line under it (`v HLE, GEN`); `note` is a line under his name (`Didn't play`). With `opens` it is a row that
 * opens on a phone: a small arrow ends it, right while closed and down while open, and there its frame is drawn only
 * while open, left open at the foot for what the page opens under it. It says it is open or closed, never pressed:
 * a desk frames the player whose week shows before any tap.
 */
export function StarterSlot({
  icon,
  role,
  team,
  name,
  captain = false,
  captainLine,
  news,
  series = [],
  short = false,
  figures,
  action,
  brief = false,
  pts,
  tag,
  benchOrder,
  state,
  onSelect,
  total,
  under,
  note,
  opens,
}: {
  /** His role's icon: the Rift's, which a part can't import. */
  icon: ReactNode;
  /** The slot's role in words: `Mid`, or a Flex's with his own, `Flex · Top`. */
  role: ReactNode;
  team: string;
  name: string;
  captain?: boolean;
  /** The C's hover line, the multiplier from the competition's data: `Scores ×1.5 this week` (spec/12, Words). */
  captainLine?: string;
  news?: PlayerNews;
  /** His series in the week; none where the slot shows his `total`. */
  series?: readonly SlotSeries[];
  /** Pick Team's slot: a lower tile; a short row on a phone. */
  short?: boolean;
  /** Form and price, as the page writes them, on a line under his series: `11.0`, `₩18.5m`; his price alone where the page has no Form. */
  figures?: { form?: string; price: string };
  /** A key of his own beside his price (the front door's `×`, which takes him out); on a phone at the row's right end. */
  action?: ReactNode;
  /** On a desk both of his series on one line, `v DK, NS`, and no crest (Transfers). */
  brief?: boolean;
  /** His season points, `31 pts` (Transfers), so he can be weighed against the list. */
  pts?: string;
  /** What is happening to him, across the foot of his tile (Transfers): `Buying`. */
  tag?: ReactNode;
  /** His place on the bench, 1 coming on first: the slot is laid on its side. */
  benchOrder?: number;
  state?: SlotState;
  /** A tap on the slot, which makes it a key. */
  onSelect?: () => void;
  /** His week's total, as the page writes it, in place of his series: `14`, or `7, v GEN`. */
  total?: ReactNode;
  /** The line under his total: his week's opponents. */
  under?: ReactNode;
  /** A line under his name: `Didn't play`. */
  note?: string;
  /** On a phone the row opens what the page puts under it: closed, or open. */
  opens?: "closed" | "open";
}) {
  const mark = short ? "short" : "tile";
  return (
    <div
      className={cx(
        "starter-slot",
        short && "starter-slot--short",
        benchOrder !== undefined && "starter-slot--bench",
        state && `starter-slot--${state}`,
        onSelect && "starter-slot--key",
        total !== undefined && "starter-slot--totalled",
        note !== undefined && "starter-slot--noted",
        action !== undefined && "starter-slot--acts",
        brief && "starter-slot--brief",
        opens && `starter-slot--${opens}`,
      )}
      {...selectable(onSelect, state === "tapped")}
      {...(onSelect && opens && { "aria-pressed": undefined, "aria-expanded": opens === "open" })}
    >
      <div className="starter-slot__role">
        <span className="starter-slot__icon">{icon}</span>
        <span className="starter-slot__role-name">
          {benchOrder !== undefined && (
            <>
              <b className="starter-slot__order">{benchOrder}</b>
              <span className="starter-slot__dot">{DOT}</span>
            </>
          )}
          {benchOrder === undefined ? role : <span className="starter-slot__role-word">{role}</span>}
        </span>
      </div>
      <ShirtTile team={team} size="slot" className="starter-slot__tile">
        {captain &&
          (captainLine === undefined ? (
            <CaptainMark size={mark} className="starter-slot__mark" />
          ) : (
            <Hint line={captainLine} className="starter-slot__mark">
              <CaptainMark size={mark} />
            </Hint>
          ))}
        {news && <NewsStrip news={news} className="starter-slot__strip" />}
        {tag !== undefined && <b className="starter-slot__going">{tag}</b>}
      </ShirtTile>
      {/* The same news for a phone, where it leaves the tile: each width hides the other, from a screen reader too. */}
      {news && <NewsStrip news={news} className="starter-slot__tag" />}
      <div className="starter-slot__who">
        <TeamBar team={team} wide />
        <div className="starter-slot__names">
          <span className="starter-slot__team">{team}</span>{" "}
          <span className="starter-slot__name">
            {breakable(name)}
            <Cake name={name} />
          </span>
        </div>
      </div>
      {note !== undefined && <p className="starter-slot__note">{note}</p>}
      {pts !== undefined && <p className="starter-slot__pts">{pts}</p>}
      {/* The desk's line and a phone's: each width hides the other, from a screen reader too. */}
      {brief && series.length > 0 && (
        <p className="starter-slot__against">
          {VERSUS} <b>{series.map((one) => one.opponent).join(", ")}</b>
        </p>
      )}
      {total === undefined && (
        <ul className="starter-slot__series">
          {series.map(({ day, opponent }) => (
            <li key={`${day} ${opponent}`}>
              <span className="starter-slot__day">{day}</span> <span className="starter-slot__versus">{VERSUS}</span> <Crest team={opponent} size="crestCell" />
              <span>{opponent}</span>
            </li>
          ))}
        </ul>
      )}
      {total !== undefined && (
        <div className="starter-slot__sum">
          <div className="starter-slot__total">{total}</div>
          {under !== undefined && <p className="starter-slot__under">{under}</p>}
          {opens && (
            <svg className="starter-slot__arrow" viewBox="0 0 16 16" aria-hidden="true">
              <path d={opens === "open" ? ARROW.down : ARROW.right} />
            </svg>
          )}
        </div>
      )}
      {figures && (
        <div className="starter-slot__figures">
          {figures.form !== undefined && (
            <>
              <span>
                {HEADS.form} <b>{figures.form}</b>
              </span>{" "}
            </>
          )}
          <b>{figures.price}</b>
          {action}
        </div>
      )}
      {state === "swap" && <SwapMark className="starter-slot__swap" />}
    </div>
  );
}
