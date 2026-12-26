import type { ReactNode } from "react";
import { CARD_WORDS, Crest, cx, firstClick, formatWon, HEADS, OutlinedKey, PlayerName, pointsOrNone, QuietKey, QuietMark, SectionHead, ShirtTile, Warning } from "../../parts";
import { BENCH_SLOTS, keyFor, LINEUP_ORDER, ROLE_NAME, type SquadSlot } from "../../rift";
import { slotId, slotWords, type SquadProps } from "./squadSlot";
import type { Fixture } from "./weekAgainst";
import { benchPlays, buyA, inFor, WORDS } from "./words";
import "./SquadList.css";

/** Where he stands: the slot's icon and its role, a bench player's order before it. */
function Place({ icon, role, benchOrder }: { icon: ReactNode; role: string; benchOrder?: number }) {
  return (
    <span className="transfers__place">
      {icon}
      <span>{benchOrder === undefined ? role : benchPlays(benchOrder, role)}</span>
    </span>
  );
}

/** The week's series, each its day, the other side's crest and code. */
const Series = ({ fixtures }: { fixtures: readonly Fixture[] }) => (
  <span className="transfers__series">
    {fixtures.map(({ day, opponent }) => (
      <span key={`${day} ${opponent}`} className="transfers__one-series">
        <span className="transfers__day">{day}</span>{" "}
        <span aria-hidden="true">
          <Crest team={opponent} size="crestCell" />
        </span>
        <b>{opponent}</b>
      </span>
    ))}
  </span>
);

type RowProps = SquadProps & { slot: SquadSlot; benchOrder?: number };

/** A sold player's row (spec/12; What binds 3): dashed, `+` where his shirt was, who is going, `Selling`, and `Put back`. */
function SoldRow({ slot, benchOrder, holders, onFill, onBack, inPlay, warned }: RowProps) {
  const { player: p } = holders[slot];
  return (
    <li id={slotId(slot)} className={cx("transfers__row transfers__row--sold", inPlay === slot && "transfers__row--shown")}>
      <Place {...slotWords(slot, p.role)} benchOrder={benchOrder} />
      <QuietKey mark="plus" className="transfers__fill" label={buyA(ROLE_NAME[p.role])} onClick={() => onFill(slot)} />
      <span className="transfers__person">
        <PlayerName team={p.team} name={p.name} />
        <b className="transfers__chip">{WORDS.selling}</b>
      </span>
      <OutlinedKey quiet className="transfers__put-back" label={keyFor(WORDS.putBack, p.name)} onClick={firstClick(() => onBack(slot))}>
        <QuietMark mark="back" /> {WORDS.putBack}
      </OutlinedKey>
      {warned?.slot === slot && <Warning className="transfers__row-warned">{warned.text}</Warning>}
    </li>
  );
}

/** One of the nine: his place, shirt, team and name, price, points and the week's series, all one key that opens his card under him; then `×`. One just bought says who he is for. */
function PlayerRow(props: RowProps) {
  const { slot, benchOrder, holders, fixtures, tapped, isNew, onShow, onSell, warned, outName, cardOf } = props;
  const holder = holders[slot];
  const p = holder.player;
  const shown = tapped === p.id;
  return (
    <li id={slotId(slot)} className={cx("transfers__row", shown && "transfers__row--shown")}>
      <button type="button" className="transfers__mine key-bare" aria-expanded={shown} onClick={() => onShow(holder)}>
        <Place {...slotWords(slot, p.role)} benchOrder={benchOrder} />
        <ShirtTile team={p.team} size="row" className="transfers__mine-shirt" />
        <span className="transfers__person">
          <PlayerName team={p.team} name={p.name} className="transfers__name transfers__mine-name" classes={{ bar: "transfers__name-bar", name: "transfers__mine-nick" }} />
          {isNew(holder) && (
            <b className="transfers__chip">
              {WORDS.buying} {inFor(outName(slot))}
            </b>
          )}
        </span>
        <b className="num">{formatWon(p.priceWon)}</b>
        <b className="num">
          {pointsOrNone(p.stats?.points)}
          <span className="transfers__unit"> {WORDS.pts}</span>
        </b>
        <Series fixtures={fixtures[p.team] ?? []} />
      </button>
      <QuietKey mark="cross" label={keyFor(WORDS.sell, p.name)} onClick={firstClick(() => onSell(slot))} />
      {warned?.slot === slot && <Warning className="transfers__row-warned">{warned.text}</Warning>}
      {shown && cardOf(holder)}
    </li>
  );
}

const Row = (props: RowProps) => (props.holders[props.slot].empty ? <SoldRow {...props} /> : <PlayerRow {...props} />);

/**
 * The squad on a desk (approved/transfers/, What binds 1 to 4; Craig, 26 Dec 2026, "Yes, build the list"): the lineup's
 * name on a band with the columns' heads, then a row a player in the player list's own order, price, points and the week,
 * so the two compare; the bench the same under its strip.
 */
export function SquadList({ title, after, ...props }: SquadProps & { title: string; after?: ReactNode }) {
  return (
    <section className="transfers__squad" aria-label={title}>
      <SectionHead band className="transfers__squad-title">
        {title}
        <span className="transfers__squad-heads" aria-hidden="true">
          <span>{WORDS.price}</span>
          <span>{WORDS.points}</span>
          <span>{CARD_WORDS.fixtures}</span>
        </span>
        {after}
      </SectionHead>
      <ul className="transfers__list">
        {LINEUP_ORDER.map((slot) => (
          <Row key={slot} {...props} slot={slot} />
        ))}
      </ul>
      <h3 className="transfers__bench">{HEADS.bench}</h3>
      <ul className="transfers__list">
        {BENCH_SLOTS.map((slot, i) => (
          <Row key={slot} {...props} slot={slot} benchOrder={i + 1} />
        ))}
      </ul>
    </section>
  );
}
