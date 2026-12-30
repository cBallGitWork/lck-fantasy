import { PickerKey } from "../parts";
import type { WeeksAhead } from "./PlayerTable";
import { FIXTURES_WORDS } from "./words";

/** `Fixtures`: this week's opponents, or the next weeks' with how hard each is. One choice for both sides of a page: the squad and the list to pick from. A page with no weeks ahead to show draws none. */
export function FixturesKey({ week, ahead, open, onOpen }: { week: string; ahead: WeeksAhead; open: boolean; onOpen: (open: boolean) => void }) {
  const next = FIXTURES_WORDS.next(ahead.weeks.length + 1);
  return (
    <PickerKey
      name={FIXTURES_WORDS.name}
      chosen={open ? next : week}
      choices={[
        { value: false, label: week },
        { value: true, label: next },
      ]}
      onChoose={onOpen}
    />
  );
}
