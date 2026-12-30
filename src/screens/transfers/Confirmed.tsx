import { useId, type ReactNode } from "react";
import { hitPts, NONE, OutlinedKey, Panel, PlayerName, ShutPanel, sum, usePhone } from "../../parts";
import { newestFirst, ownConfirms, type Confirm, type Moved } from "./confirm";
import { confirmedCost, costFor, WORDS } from "./words";

/** What some transfers cost, with what it is for: `−6 pts · 1 extra transfer`, or `No cost` (spec/03). `hitPoints` is what one extra costs, the season's. */
export const costWords = (hit: number, hitPoints: number) => (hit > 0 ? costFor(hitPts(hit), hit / hitPoints) : WORDS.free);

/** The hit alone, `−6 pts`, or `No cost`. */
export const costLabel = (hit: number) => (hit > 0 ? hitPts(hit) : WORDS.free);

/** A side of a transfer's line, his price after his name where the line gives it. */
type Side = Pick<Moved, "id" | "team" | "name"> & { price?: string };

/** `small`: a step smaller, on the foot's one line. */
export function SideName({ side, small = false }: { side: Side; small?: boolean }) {
  const size = small ? "transfers__small-name" : undefined;
  return (
    <span className="transfers__move-side">
      <PlayerName team={side.team} id={side.id} name={side.name} className={size} classes={{ name: size }} />
      {side.price !== undefined && <b className="transfers__move-price num">{side.price}</b>}
    </span>
  );
}

/** One transfer in a line: who went out, an arrow, who came in, each team bar, code and name; until he is picked, the key to `choose` him. */
export function MoveLine({ out, into, choose = NONE, small }: { out: Side; into: Side | null; choose?: ReactNode; small?: boolean }) {
  return (
    <span className="transfers__move">
      <SideName side={out} small={small} />
      <span className="transfers__arrow" role="img" aria-label={WORDS.for}>
        →
      </span>
      {into ? <SideName side={into} small={small} /> : <span>{choose}</span>}
    </span>
  );
}

/**
 * Confirmed, under the squad and the list, the page's full width (approved/transfers/, What binds 13): on a desk shut on
 * its band, which says the week's count and cost and opens on a tap; on a phone always open. Each confirm this week,
 * newest first, one row: who went out for whom, when, and the cost with what it is for; only the newest has Undo
 * (spec/03), and not one made before Limitless while it is on (What binds 22). On a phone a confirm stacks its transfers, with when and the cost on a line under them.
 * Flol's fix at the deadline before is a row too, each move `Flol: Peyz → Envyy`, with no Undo and out of the band's count (spec/03).
 */
export function Confirmed({
  confirms,
  hitPoints,
  sending,
  open,
  onOpen,
  onUndo,
}: {
  confirms: Confirm[];
  /** What one extra transfer costs, from the season's data: a confirm's cost says how many it paid for. */
  hitPoints: number;
  /** A confirm or an Undo is on its way: Undo is off. */
  sending?: boolean;
  /** On a desk, whether its band is open. */
  open: boolean;
  onOpen: (open: boolean) => void;
  onUndo: (id: string) => void;
}) {
  const phone = usePhone();
  const bodyId = useId();
  if (confirms.length === 0) return null;
  const own = ownConfirms(confirms);
  const latest = newestFirst(own)[0];
  const rows = newestFirst(confirms).map((c) => (
    <div key={c.id} className="transfers__confirm">
      <div className="transfers__moves">
        {c.moves.map((m) => {
          const key = `${m.out.name} ${m.in.name}`;
          if (!c.flol) return <MoveLine key={key} out={m.out} into={m.in} />;
          return (
            <span key={key} className="transfers__flol-move">
              <b className="transfers__by">{WORDS.byFlol}</b>
              <MoveLine out={m.out} into={m.in} />
            </span>
          );
        })}
      </div>
      <span className="transfers__meta">
        <span className="transfers__when">{c.local}</span>
        <span className="transfers__paid">{costWords(c.hit, hitPoints)}</span>
      </span>
      {c === latest && !c.keeps && (
        <OutlinedKey quiet sends className="transfers__undo" disabledReason={sending ? "" : undefined} onClick={() => onUndo(c.id)}>
          {WORDS.undo}
        </OutlinedKey>
      )}
    </div>
  ));
  if (phone) {
    return (
      <Panel band title={WORDS.confirmedHead} className="transfers__confirms">
        {rows}
      </Panel>
    );
  }
  const week = confirmedCost(sum(own.map((c) => c.moves.length)), costLabel(sum(own.map((c) => c.hit))));
  return (
    <ShutPanel
      title={
        <>
          {WORDS.confirmedHead} <small className="section-head__note transfers__confirmed-week">{week}</small>
        </>
      }
      className="transfers__confirms"
      bodyId={bodyId}
      open={open}
      onToggle={() => onOpen(!open)}
    >
      {rows}
    </ShutPanel>
  );
}
