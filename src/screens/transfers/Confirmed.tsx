import { hitPts, NONE, PlayerName } from "../../parts";
import { newestFirst, type Confirm, type Moved } from "./confirm";
import { confirmedIn, costFor, WORDS } from "./words";

/** The hit a transfer cost, `−6 pts`, or `No cost`. */
export const costLabel = (hit: number) => (hit > 0 ? hitPts(hit) : WORDS.free);

/** A side of a transfer's line, his price after his name where the line gives it. */
type Side = Moved & { price?: string };

function SideName({ side }: { side: Side }) {
  return (
    <>
      <PlayerName team={side.team} name={side.name} />
      {side.price !== undefined && <b className="transfers__move-price num">{side.price}</b>}
    </>
  );
}

/** One transfer in a line: who went out, an arrow, who came in (`—` until he is picked), each team bar, code and name. */
export function MoveLine({ out, into }: { out: Side; into: Side | null }) {
  return (
    <span className="transfers__move">
      <SideName side={out} />
      <span className="transfers__arrow" role="img" aria-label={WORDS.for}>
        →
      </span>
      {into ? <SideName side={into} /> : <span>{NONE}</span>}
    </span>
  );
}

/**
 * Confirmed · Week 4, under Your transfers (approved/transfers/, What binds 5): each confirm this week, newest first,
 * one row: who went out for whom, when, and the cost with what it is for; only the newest has Undo (spec/03).
 * On a phone a confirm stacks its transfers, with when and the cost on a line under them.
 */
export function Confirmed({
  week,
  confirms,
  hitPoints,
  sending,
  onUndo,
}: {
  week: string;
  confirms: Confirm[];
  /** What one extra transfer costs, from the season's data: a confirm's cost says how many it paid for. */
  hitPoints: number;
  /** A confirm or an Undo is on its way: Undo is off. */
  sending?: boolean;
  onUndo: (id: string) => void;
}) {
  if (confirms.length === 0) return null;
  return (
    <section className="transfers__confirmed" aria-labelledby="transfers-confirmed">
      <h2 className="transfers__label" id="transfers-confirmed">
        {confirmedIn(week)}
      </h2>
      {newestFirst(confirms).map((c, i) => (
        <div key={c.id} className="transfers__confirm">
          <div className="transfers__moves">
            {c.moves.map((m) => (
              <MoveLine key={`${m.out.name} ${m.in.name}`} out={m.out} into={m.in} />
            ))}
          </div>
          <span className="transfers__meta">
            <span className="transfers__when">{c.local}</span>
            <span className="transfers__paid">{c.hit > 0 ? costFor(hitPts(c.hit), c.hit / hitPoints) : WORDS.free}</span>
          </span>
          {i === 0 && (
            <button type="button" className="transfers__undo key-off" disabled={sending} onClick={() => onUndo(c.id)}>
              {WORDS.undo}
            </button>
          )}
        </div>
      ))}
    </section>
  );
}
