import { nameLength } from "../../../shared/names";
import { cx } from "../util/cx";
import "./TeamNameBox.css";

/** A name longer than this drops a size, so the longest still stands on its one line. */
const LONG_NAME = 14;
/** A name wider than this many small letters takes the body's narrower face on a phone. */
const WIDE_NAME = 20;
/** How many times a small letter's width a capital is, and an M or a W either way, in the display face. */
const CAPITAL = 1.2;
const BROAD = 1.5;
/** The name's letters, those typed as capitals or not, an M or a W counted as the wider letter it is. */
const spread = (name: string) => {
  const count = (letters: RegExp) => name.match(letters)?.length ?? 0;
  const capitals = count(/\p{Lu}/gu) + count(/[MW]/g) * (BROAD - 1);
  return { capitals, others: Math.max(nameLength(name) - count(/\p{Lu}/gu), 1) + count(/[mw]/g) * (BROAD - 1) };
};
/** The name's size: a step down where it is too wide for the box, so all of it shows. */
const fits = (name: string) => {
  const { capitals, others } = spread(name);
  return { fontSize: `max(var(--size-small), min(var(--size-title), calc((100cqi - 2 * var(--s-3)) / (${capitals} * var(--share-display-capital) + ${others} * var(--share-display-letter)))))` };
};

/** The team's name being typed, in a white box at a head's size (the sign-up windows), or `card`, a step smaller on a card (Settings' team). `id` is its label's. */
export function TeamNameBox({ id, value, onChange, card = false }: { id: string; value: string; onChange: (name: string) => void; card?: boolean }) {
  const { capitals, others } = spread(value);
  return (
    <span className="team-name-box">
      <input
        id={id}
        className={cx("team-name-box__name", card ? "team-name-box__name--card" : value.length > LONG_NAME && "team-name-box__name--long", capitals * CAPITAL + others > WIDE_NAME && "team-name-box__name--wide")}
        style={fits(value)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
    </span>
  );
}
