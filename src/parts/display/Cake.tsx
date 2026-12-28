import { WORDS } from "../words";
import { useIsBirthday, type BirthdayOf } from "./birthday";

/** A cake after a name in his birthday's gameweek, on every screen (spec/13, Birthday week); nothing otherwise. */
export function Cake(who: BirthdayOf) {
  if (!useIsBirthday(who)) return null;
  return (
    <>
      {" "}
      <span role="img" aria-label={WORDS.birthday}>
        🎂
      </span>
    </>
  );
}
