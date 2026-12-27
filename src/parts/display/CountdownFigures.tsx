import { countdownFiguresIn } from "../text/time";
import { cx } from "../util/cx";

/** A countdown under a day is two figures; with its days it is three. */
const HOURS_AND_MINUTES = 2;

/**
 * A countdown drawn large, one way everywhere: each figure with its unit small after it, `3d 19h 35m`, the words for a
 * reader alone. `className` is the page's own: with days in it the figures also take `<className>--long`, for the page
 * to step them down where it must. Nothing where there are no words.
 */
export function CountdownFigures({ words, className, as: Tag = "p" }: { words: string; className: string; as?: "p" | "b" }) {
  const figures = countdownFiguresIn(words);
  if (!figures.length) return null;
  return (
    <Tag className={cx(className, "num", figures.length > HOURS_AND_MINUTES && `${className}--long`)}>
      <span className="unseen">{words}</span>
      {figures.map(({ n, unit }) => (
        <span key={unit} aria-hidden="true">
          {n}
          <small>{unit}</small>
        </span>
      ))}
    </Tag>
  );
}
