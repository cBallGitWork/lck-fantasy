import { countdownFiguresIn } from "../text/time";
import { cx } from "../util/cx";

/** A countdown under a day is two figures; with its days it is three. */
const HOURS_AND_MINUTES = 2;

/** From here an hour is two digits. */
const TWO_DIGITS = 10;

/**
 * A countdown drawn large, one way everywhere: each figure with its unit small after it, `3d 19h 35m`, the words for a
 * reader alone. `className` is the page's own: with days in it the figures also take `<className>--long`, and with a
 * two-digit hour and no days `<className>--wide`, for the page to step them down where it must; `part`, the class of the part that sets their type. Nothing where there are no words.
 */
export function CountdownFigures({ words, className, part }: { words: string; className: string; part?: string }) {
  const figures = countdownFiguresIn(words);
  if (!figures.length) return null;
  return (
    <p className={cx(part, className, "num", figures.length > HOURS_AND_MINUTES && `${className}--long`, figures.length === HOURS_AND_MINUTES && Number(figures[0]?.n) >= TWO_DIGITS && `${className}--wide`)}>
      <span className="unseen">{words}</span>
      {figures.map(({ n, unit }) => (
        <span key={unit} aria-hidden="true">
          {n}
          <small>{unit}</small>
        </span>
      ))}
    </p>
  );
}
