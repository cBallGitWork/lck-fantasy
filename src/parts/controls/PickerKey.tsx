import { Menu } from "./Menu";
import "./PickerKey.css";

/** A list's picker (approved/transfers/ and approved/front-door/: Sort, Team): its name small over what is chosen, a caret at its end; pressed, its choices. */
export function PickerKey<T>({
  name,
  chosen,
  choices,
  onChoose,
  fromLeft,
}: {
  name: string;
  chosen: string;
  choices: readonly { value: T; label: string }[];
  onChoose: (value: T) => void;
  /** Its list starts at the key's left, where the key stands at the column's. */
  fromLeft?: boolean;
}) {
  return (
    <Menu
      fromLeft={fromLeft}
      className="picker-key quiet-box"
      label={
        <>
          <span className="picker-key__name">{name}</span>
          <b>{chosen}</b>
          <svg className="picker-key__caret" viewBox="0 0 10 7" aria-hidden="true">
            <path d="M0 0h10L5 7z" />
          </svg>
        </>
      }
      items={choices.map(({ value, label }) => ({ label, onChoose: () => onChoose(value) }))}
    />
  );
}
