import { hasBirthday } from "../../../shared/birthday";
import { WORDS } from "../words";

/** A cake after a name in his birthday's gameweek, on every screen (spec/13, Birthday week); nothing otherwise. */
export function Cake({ name }: { name: string }) {
  if (!hasBirthday(name)) return null;
  return (
    <>
      {" "}
      <span role="img" aria-label={WORDS.birthday}>
        🎂
      </span>
    </>
  );
}
