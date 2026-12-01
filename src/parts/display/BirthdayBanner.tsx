import { hasBirthday } from "../../../shared/birthday";
import { birthdayBanner } from "../words";
import "./BirthdayBanner.css";

/** A band across a card's top in its player's or coach's birthday week, under any news (spec/13, Birthday week); nothing otherwise. */
export function BirthdayBanner({ name }: { name: string }) {
  if (!hasBirthday(name)) return null;
  return (
    <p className="birthday-banner">
      <span aria-hidden="true">🎂</span> {birthdayBanner(name)}
    </p>
  );
}
